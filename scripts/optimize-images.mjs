import sharp from 'sharp';
import { readdirSync, statSync, unlinkSync } from 'node:fs';
import { join, parse } from 'node:path';

const dir = 'public/images';
const files = readdirSync(dir).filter((f) => /\.(jpg|jpeg|png)$/i.test(f));
for (const file of files) {
  const input = join(dir, file);
  const { name } = parse(file);
  const out = join(dir, `${name}.webp`);
  const meta = await sharp(input).metadata();
  const width = name === 'hero-students' ? 1600 : name === 'campus' ? 1400 : name === 'management' ? 900 : 1200;
  await sharp(input)
    .rotate()
    .resize({ width: Math.min(width, meta.width || width), withoutEnlargement: true })
    .webp({ quality: 82, effort: 5 })
    .toFile(out);
  console.log(`${file} -> ${out} (${(statSync(out).size / 1024).toFixed(0)} KB)`);
  unlinkSync(input);
}
