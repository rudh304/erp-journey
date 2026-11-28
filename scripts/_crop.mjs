import sharp from 'sharp';
const [src, out, top, h, left = '0', w] = process.argv.slice(2);
const img = sharp(src); const m = await img.metadata();
await img.extract({ left: +left, top: +top, width: w ? +w : m.width - +left, height: Math.min(+h, m.height - +top) }).toFile(out);
