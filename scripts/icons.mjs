// Writes the app icons (public/icons/*.png): the yellow top face of a cube on a dark
// background, kept inside the central 60% so the same images work as maskable icons.
// No dependencies: a tiny supersampling rasteriser and PNG encoder. Run: node scripts/icons.mjs
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

const BG = [0x14, 0x16, 0x1a];
const YELLOW = [0xff, 0xd5, 0x00];
const SAMPLES = 3;

// Colour at (x, y) in the unit square.
function colourAt(x, y) {
  const cell = 0.17, gap = 0.025, radius = 0.03;
  const start = (1 - (3 * cell + 2 * gap)) / 2;
  for (const i of [0, 1, 2]) for (const j of [0, 1, 2]) {
    const x0 = start + i * (cell + gap), y0 = start + j * (cell + gap);
    // distance from the point to the rectangle shrunk by `radius`, rounded back out
    const dx = Math.max(x0 + radius - x, 0, x - (x0 + cell - radius));
    const dy = Math.max(y0 + radius - y, 0, y - (y0 + cell - radius));
    if (dx * dx + dy * dy <= radius * radius) return YELLOW;
  }
  return BG;
}

function png(size) {
  const rows = [];
  for (let py = 0; py < size; py++) {
    const row = Buffer.alloc(1 + size * 3); // filter byte 0, then RGB
    for (let px = 0; px < size; px++) {
      const sum = [0, 0, 0];
      for (let sy = 0; sy < SAMPLES; sy++) for (let sx = 0; sx < SAMPLES; sx++) {
        const c = colourAt((px + (sx + 0.5) / SAMPLES) / size, (py + (sy + 0.5) / SAMPLES) / size);
        for (let k = 0; k < 3; k++) sum[k] += c[k];
      }
      for (let k = 0; k < 3; k++) row[1 + px * 3 + k] = Math.round(sum[k] / SAMPLES ** 2);
    }
    rows.push(row);
  }
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const head = Buffer.alloc(4);
    head.writeUInt32BE(data.length);
    const tail = Buffer.alloc(4);
    tail.writeUInt32BE(crc32(body));
    return Buffer.concat([head, body, tail]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr.set([8, 2, 0, 0, 0], 8); // 8 bit, RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(Buffer.concat(rows))), chunk('IEND', Buffer.alloc(0)),
  ]);
}

const dir = new URL('../public/icons/', import.meta.url);
mkdirSync(dir, { recursive: true });
for (const size of [180, 192, 512]) writeFileSync(new URL(`icon-${size}.png`, dir), png(size));
