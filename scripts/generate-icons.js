import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MASTER_PATH = path.join(__dirname, 'icons', 'master-288.b64');
const ICONS_DIR = path.resolve(__dirname, '..', 'public', 'icons');
const SRC_SIZE = 288;

function loadMasterRgb() {
  const b64 = fs.readFileSync(MASTER_PATH, 'utf8').replace(/\s+/g, '');
  const delta = zlib.inflateSync(Buffer.from(b64, 'base64'));
  const rgb = Buffer.alloc(delta.length);
  for (let i = 0; i < delta.length; i++) {
    const prev = i >= 3 ? rgb[i - 3] : 0;
    rgb[i] = (delta[i] + prev) & 0xff;
  }
  return rgb;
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

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function writePng(rgb, size, filename) {
  fs.mkdirSync(ICONS_DIR, { recursive: true });
  const stride = size * 3;
  const filtered = Buffer.alloc((stride + 1) * size);

  for (let y = 0; y < size; y++) {
    const fRow = y * (stride + 1);
    filtered[fRow] = 4; // Paeth filter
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
  ihdr[9] = 2; // 8-bit Truecolor RGB

  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const png = Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(filtered, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);

  fs.writeFileSync(path.join(ICONS_DIR, filename), png);
}

const masterRgb = loadMasterRgb();
writePng(resizeBilinear(masterRgb, SRC_SIZE, 32), 32, 'favicon-32.png');
writePng(resizeBilinear(masterRgb, SRC_SIZE, 180), 180, 'apple-touch-icon.png');
writePng(resizeBilinear(masterRgb, SRC_SIZE, 192), 192, 'icon-192.png');
writePng(resizeBilinear(masterRgb, SRC_SIZE, 512), 512, 'icon-512.png');
console.log('Generated FitScience VN 3D PNG icons (32, 180, 192, 512) in public/icons/');
