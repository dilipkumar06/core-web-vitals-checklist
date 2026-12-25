// Draws the social preview image and extension icons without any dependency.
import { deflateSync, crc32 } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';

function png(width, height, pixel) {
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) raw.set(pixel(x / width, y / height), y * (width * 3 + 1) + 1 + x * 3);
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const head = Buffer.alloc(13); head.writeUInt32BE(width, 0); head.writeUInt32BE(height, 4); head.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const bars = [[0.19, 0.3125, 0.45], [0.42, 0.5725, 0.25], [0.655, 0.8125, 0.57]];
const draw = (colours) => (x, y) => {
  const i = bars.findIndex(([a, b, top]) => x >= a && x < b && y >= top && y < 0.75);
  return i < 0 ? [22, 24, 29] : colours[i];
};
mkdirSync('extension/icons', { recursive: true });
writeFileSync('assets/images/social.png', png(1200, 630, draw([[111, 211, 155], [242, 189, 92], [255, 157, 148]])));
for (const size of [16, 48, 128]) writeFileSync(`extension/icons/${size}.png`, png(size, size, draw([[255, 255, 255], [255, 255, 255], [255, 255, 255]])));
