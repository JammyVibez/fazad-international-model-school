import sharp from 'sharp';
import opentype from 'opentype.js';
import { writeFileSync, unlinkSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const W = 1200;
const H = 1720;
const fontExtra = opentype.parse(readFileSync(resolve('scripts/fonts/Poppins-ExtraBold.ttf')).buffer);
const fontBold = opentype.parse(readFileSync(resolve('scripts/fonts/Poppins-Bold.ttf')).buffer);

function textPath(text, cx, baseline, size, fill, { bold = false, letterSpacing = 0 } = {}) {
  const font = bold ? fontBold : fontExtra;
  const scale = size / font.unitsPerEm;
  const glyphs = font.stringToGlyphs(text);
  let width = 0;
  glyphs.forEach((g, i) => {
    width += g.advanceWidth * scale;
    if (i < glyphs.length - 1) width += letterSpacing;
  });
  let cursor = cx - width / 2;
  let d = '';
  glyphs.forEach((g, i) => {
    d += g.getPath(cursor, baseline, size).toPathData(2);
    cursor += g.advanceWidth * scale + letterSpacing;
  });
  return `<path d="${d}" fill="${fill}"/>`;
}

function leaf(x, y, angle, rx = 27, ry = 64, fill = 'url(#leafBlue)') {
  return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="#0B6FBF" stroke-width="2.5" transform="rotate(${angle.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
}

function cubic(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return {
    x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
    y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
  };
}
function tangent(p0, p1, p2, p3, t) {
  const u = 1 - t;
  const dx = 3 * u * u * (p1.x - p0.x) + 6 * u * t * (p2.x - p1.x) + 3 * t * t * (p3.x - p2.x);
  const dy = 3 * u * u * (p1.y - p0.y) + 6 * u * t * (p2.y - p1.y) + 3 * t * t * (p3.y - p2.y);
  return (Math.atan2(dy, dx) * 180) / Math.PI;
}

function branch(mirror = false) {
  const p0 = { x: 600, y: 1400 };
  const p1 = { x: 330, y: 1350 };
  const p2 = { x: 130, y: 1010 };
  const p3 = { x: 270, y: 535 };
  let out = '';
  out += `<path d="M ${p0.x} ${p0.y} C ${p1.x} ${p1.y}, ${p2.x} ${p2.y}, ${p3.x} ${p3.y}" fill="none" stroke="#1B8FD8" stroke-width="9" stroke-linecap="round"/>`;
  const count = 20;
  for (let i = 0; i < count; i++) {
    const t = 0.035 + (i / (count - 1)) * 0.92;
    const pt = cubic(p0, p1, p2, p3, t);
    const ang = tangent(p0, p1, p2, p3, t);
    const side = i % 2 === 0 ? 1 : -1;
    const offset = 40;
    const rad = ((ang + side * 54) * Math.PI) / 180;
    const lx = pt.x + Math.cos(rad) * offset;
    const ly = pt.y + Math.sin(rad) * offset;
    out += leaf(lx, ly, ang + side * 54, 26, 62);
  }
  const tip = cubic(p0, p1, p2, p3, 0.995);
  out += leaf(tip.x, tip.y - 22, -84, 25, 58);
  if (mirror) out = `<g transform="translate(${W} 0) scale(-1 1)">${out}</g>`;
  return out;
}

const baseStems = `
  <path d="M 600 1398 C 520 1438, 420 1488, 255 1512" fill="none" stroke="#1B8FD8" stroke-width="10" stroke-linecap="round"/>
  <path d="M 600 1398 C 680 1438, 780 1488, 945 1512" fill="none" stroke="#1B8FD8" stroke-width="10" stroke-linecap="round"/>
  ${leaf(320, 1492, 154, 22, 52)}
  ${leaf(880, 1492, 26, 22, 52)}
  ${leaf(255, 1512, 162, 20, 48)}
  ${leaf(945, 1512, 18, 20, 48)}
`;

const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="leafBlue" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#45B8F4"/>
      <stop offset="0.55" stop-color="#1B8FD8"/>
      <stop offset="1" stop-color="#0B6FBF"/>
    </linearGradient>
    <linearGradient id="torchBlue" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#0B6FBF"/>
      <stop offset="0.5" stop-color="#2AA7EE"/>
      <stop offset="1" stop-color="#0B6FBF"/>
    </linearGradient>
    <linearGradient id="flameOuter" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stop-color="#E31B23"/>
      <stop offset="0.45" stop-color="#F36C21"/>
      <stop offset="1" stop-color="#F9B233"/>
    </linearGradient>
    <linearGradient id="flameInner" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stop-color="#F36C21"/>
      <stop offset="1" stop-color="#FFD34E"/>
    </linearGradient>
    <linearGradient id="fazadGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#E31B23"/>
      <stop offset="0.36" stop-color="#F36C21"/>
      <stop offset="0.66" stop-color="#F9B233"/>
      <stop offset="1" stop-color="#E31B23"/>
    </linearGradient>
    <linearGradient id="monoBlue" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0B4F9C"/>
      <stop offset="1" stop-color="#1B8FD8"/>
    </linearGradient>
    <linearGradient id="monoGold" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#F9B233"/>
      <stop offset="1" stop-color="#E36A1E"/>
    </linearGradient>
  </defs>

  <!-- Torch flame -->
  <path d="M 600 38 C 646 112, 704 136, 690 238 C 680 300, 642 326, 600 336 C 558 326, 520 300, 510 238 C 496 136, 554 112, 600 38 Z" fill="url(#flameOuter)"/>
  <path d="M 600 112 C 628 164, 660 190, 650 250 C 642 292, 620 314, 600 322 C 580 314, 558 292, 550 250 C 540 190, 572 164, 600 112 Z" fill="url(#flameInner)"/>
  <path d="M 600 190 C 616 222, 630 242, 624 276 C 619 300, 608 312, 600 318 C 592 312, 581 300, 576 276 C 570 242, 584 222, 600 190 Z" fill="#FFE27A"/>

  <!-- Torch cup and handle -->
  <path d="M 492 332 C 492 318, 708 318, 708 332 L 696 410 C 690 452, 664 486, 644 500 L 644 742 C 644 778, 556 778, 556 742 L 556 500 C 536 486, 510 452, 504 410 Z" fill="url(#torchBlue)"/>
  <ellipse cx="600" cy="332" rx="108" ry="24" fill="#0B6FBF"/>
  <ellipse cx="600" cy="330" rx="92" ry="17" fill="#E31B23" opacity="0.9"/>
  <rect x="556" y="520" width="88" height="14" rx="7" fill="#0B5FA8" opacity="0.55"/>

  <!-- Laurel wreath -->
  ${branch(false)}
  ${branch(true)}
  ${baseStems}

  <!-- School name -->
  ${textPath('FAZAD', 600, 900, 134, 'url(#fazadGrad)', { letterSpacing: 6 })}
  ${textPath("INT’L MODEL", 600, 978, 62, '#1B1464', { letterSpacing: 1 })}
  ${textPath('MODEL SCHOOL', 600, 1046, 62, '#1B1464', { letterSpacing: 1 })}

  <!-- FZ monogram -->
  <g>
    <path d="M 512 1112 L 548 1112 L 548 1272 L 512 1272 Z" fill="url(#monoBlue)"/>
    <path d="M 512 1112 L 578 1112 L 578 1140 L 512 1140 Z" fill="url(#monoBlue)"/>
    <path d="M 592 1112 L 730 1112 L 730 1138 L 592 1138 Z" fill="url(#monoBlue)"/>
    <path d="M 622 1154 L 700 1154 L 700 1178 L 622 1178 Z" fill="url(#monoGold)"/>
    <path d="M 592 1194 L 730 1194 L 730 1220 L 592 1220 Z" fill="url(#monoBlue)"/>
    <path d="M 730 1112 L 730 1142 L 668 1272 L 630 1272 L 696 1142 L 696 1112 Z" fill="url(#monoGold)" opacity="0.95"/>
    <path d="M 592 1238 L 730 1238 L 730 1272 L 592 1272 Z" fill="url(#monoGold)"/>
  </g>

  <!-- Location and motto -->
  ${textPath('SANAJE,', 600, 1584, 42, '#1B1464', { letterSpacing: 1 })}
  ${textPath('NIGER STATE.', 600, 1640, 42, '#1B1464', { letterSpacing: 1 })}
  ${textPath('...your pride is our comfort.', 600, 1702, 32, '#E36A1E', { bold: true })}
</svg>
`;

const tmp = resolve('scripts/logo-source.svg');
writeFileSync(tmp, svg);
await sharp(Buffer.from(svg)).png({ compressionLevel: 9, palette: true, quality: 95, effort: 10 }).toFile(resolve('public/logo.png'));
unlinkSync(tmp);
console.log('logo generated');
