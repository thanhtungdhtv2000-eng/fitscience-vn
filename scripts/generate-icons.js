import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PARTS_DIR = path.join(__dirname, 'icons');
const ICONS_DIR = path.resolve(__dirname, '..', 'public', 'icons');
const SRC_SIZE = 192;

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function loadMasterPngAndDecodeRgb() {
  const partFiles = fs
    .readdirSync(PARTS_DIR)
    .filter((f) => /^part-\d+\.b64$/.test(f))
    .sort();
  if (partFiles.length === 0) {
    throw new Error('Missing scripts/icons/part-*.b64 files');
  }
  const b64 = partFiles
    .map((f) => fs.readFileSync(path.join(PARTS_DIR, f), 'utf8').replace(/\s+/g, ''))
    .join('');
  const pngBuf = Buffer.from(b64, 'base64');

  // Extract IDAT chunks from 192x192 8-bit Truecolor RGB PNG
  const idatChunks = [];
  let offset = 8; // skip 8-byte PNG signature
  while (offset < pngBuf.length) {
    const len = pngBuf.readUInt32BE(offset);
    const type = pngBuf.toString('ascii', offset + 4, offset + 8);
    if (type === 'IDAT') {
      idatChunks.push(pngBuf.subarray(offset + 8, offset + 8 + len));
    }
    offset += 12 + len;
  }

  const filtered = zlib.inflateSync(Buffer.concat(idatChunks));
  const stride = SRC_SIZE * 3;
  const rgb = Buffer.alloc(stride * SRC_SIZE);

  for (let y = 0; y < SRC_SIZE; y++) {
    const filterType = filtered[y * (stride + 1)];
    const rowStart = y * (stride + 1) + 1;
    const outRow = y * stride;

    for (let i = 0; i < stride; i++) {
      const raw = filtered[rowStart + i];
      const a = i >= 3 ? rgb[outRow + i - 3] : 0;
      const b = y > 0 ? rgb[outRow - stride + i] : 0;
      const c = y > 0 && i >= 3 ? rgb[outRow - stride + i - 3] : 0;

      let recon = raw;
      if (filterType === 1) recon = (raw + a) & 0xff;
      else if (filterType === 2) recon = (raw + b) & 0xff;
      else if (filterType === 3) recon = (raw + ((a + b) >> 1)) & 0xff;
      else if (filterType === 4) recon = (raw + paeth(a, b, c)) & 0xff;
      rgb[outRow + i] = recon;
    }
  }

  return { pngBuf, rgb };
}

function resizeBilinear(srcRgb, srcSize, dstSize) {
  const dst = Buffer.alloc(dstSize * dstSize * 3);
  const scale = (srcSize - 1) / Math.max(1, dstSize - 1);

  for (let y = 0; y < dstSize; y++) {
    const sy = y * scale;
    const y0 = Math.floor(sy);
    const y1 = Math.min(srcSize - 1, y0 + 1);
    const wy = sy - y0;

    for (let x = 0; x < dstSize; x++) {
      const sx = x * scale;
      const x0 = Math.floor(sx);
      const x1 = Math.min(srcSize - 1, x0 + 1);
      const wx = sx - x0;

      const p00 = (y0 * srcSize + x0) * 3;
      const p10 = (y0 * srcSize + x1) * 3;
      const p01 = (y1 * srcSize + x0) * 3;
      const p11 = (y1 * srcSize + x1) * 3;
      const outIdx = (y * dstSize + x) * 3;

      for (let c = 0; c < 3; c++) {
        const top = srcRgb[p00 + c] * (1 - wx) + srcRgb[p10 + c] * wx;
        const bot = srcRgb[p01 + c] * (1 - wx) + srcRgb[p11 + c] * wx;
        dst[outIdx + c] = Math.round(top * (1 - wy) + bot * wy);
      }
    }
  }
  return dst;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}

function writePng(rgb, size, filename) {
  fs.mkdirSync(ICONS_DIR, { recursive: true });
  const stride = size * 3;
  const filtered = Buffer.alloc((stride + 1) * size);

  for (let y = 0; y < size; y++) {
    const fRow = y * (stride + 1);
    filtered[fRow] = 4;
    for (let i = 0; i < stride; i++) {
      const xByte = rgb[y * stride + i];
      const a = i >= 3 ? rgb[y * stride + i - 3] : 0;
      const b = y > 0 ? rgb[(y - 1) * stride + i] : 0;
      const c = y > 0 && i >= 3 ? rgb[(y - 1) * stride + i - 3] : 0;
      filtered[fRow + 1 + i] = (xByte - paeth(a, b, c)) & 0xff;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;

  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const png = Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(filtered, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);

  fs.writeFileSync(path.join(ICONS_DIR, filename), png);
}

const { pngBuf, rgb } = loadMasterPngAndDecodeRgb();
fs.mkdirSync(ICONS_DIR, { recursive: true });
fs.writeFileSync(path.join(ICONS_DIR, 'icon-192.png'), pngBuf);
writePng(resizeBilinear(rgb, SRC_SIZE, 32), 32, 'favicon-32.png');
writePng(resizeBilinear(rgb, SRC_SIZE, 180), 180, 'apple-touch-icon.png');
writePng(resizeBilinear(rgb, SRC_SIZE, 512), 512, 'icon-512.png');
console.log('Generated FitScience VN 3D PNG icons (32, 180, 192, 512) in public/icons/');
