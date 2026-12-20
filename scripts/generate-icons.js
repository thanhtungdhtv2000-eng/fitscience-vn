import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ICONS_DIR = path.resolve(__dirname, '..', 'public', 'icons');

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

function distToSeg(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function makeIcon(size, filename) {
  fs.mkdirSync(ICONS_DIR, { recursive: true });
  const outPath = path.join(ICONS_DIR, filename);
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const s = size / 192;
  const pts = [
    [40, 106],
    [64, 106],
    [78, 70],
    [96, 128],
    [114, 86],
    [128, 106],
    [152, 106],
  ].map(([x, y]) => [x * s, y * s]);
  const stroke = 6.2 * s;
  const dotX = 144 * s;
  const dotY = 52 * s;
  const dotR = 11 * s;

  for (let y = 0; y < size; y++) {
    const row = y * (size * 4 + 1);
    raw[row] = 0;
    for (let x = 0; x < size; x++) {
      const g = (x + y) / (2 * size);
      let r = Math.round(22 * (1 - g) + 10 * g);
      let gr = Math.round(29 * (1 - g) + 13 * g);
      let b = Math.round(46 * (1 - g) + 20 * g);

      const pad = 12 * s;
      const onBorder =
        ((Math.abs(x - pad) < 1.8 * s || Math.abs(x - (size - pad)) < 1.8 * s) &&
          y >= pad &&
          y <= size - pad) ||
        ((Math.abs(y - pad) < 1.8 * s || Math.abs(y - (size - pad)) < 1.8 * s) &&
          x >= pad &&
          x <= size - pad);

      if (onBorder) {
        r = Math.round(r * 0.72 + 198 * 0.28);
        gr = Math.round(gr * 0.72 + 244 * 0.28);
        b = Math.round(b * 0.72 + 50 * 0.28);
      }

      let dMin = 9999;
      for (let i = 0; i < pts.length - 1; i++) {
        dMin = Math.min(dMin, distToSeg(x, y, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]));
      }
      const dDot = Math.hypot(x - dotX, y - dotY) - dotR;
      const dShape = Math.min(dMin - stroke, dDot);

      if (dShape < 1.2) {
        const alpha = Math.max(0, Math.min(1, 0.5 - dShape / 1.4));
        r = Math.round(r * (1 - alpha) + 198 * alpha);
        gr = Math.round(gr * (1 - alpha) + 244 * alpha);
        b = Math.round(b * (1 - alpha) + 50 * alpha);
      }

      const p = row + 1 + x * 4;
      raw[p] = r;
      raw[p + 1] = gr;
      raw[p + 2] = b;
      raw[p + 3] = 255;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const png = Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
  fs.writeFileSync(outPath, png);
}

makeIcon(180, 'apple-touch-icon.png');
makeIcon(192, 'icon-192.png');
makeIcon(512, 'icon-512.png');
console.log('Generated iOS & PWA PNG icons in public/icons/');
