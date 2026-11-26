// Renders every step of every drill in drills.json to one PNG, to check poses by eye before
// they reach the app. Uses the Chromium that Playwright already has.
//
//   node apps/kmp/drills/preview.mjs [out.png] [drill-id ...]
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BONES, frameFor, joints, resolveStep, validatePose } from './pose.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(readFileSync(resolve(here, 'drills.json'), 'utf8'));
const [out = '/tmp/drills-preview.png', ...only] = process.argv.slice(2);

// Same palette as the app: you in a blue gi, your partner in white.
const STYLE = {
  a: { gi: '#2F6FDB', edge: '#123A7A', far: '#1F4E9E', skin: '#E8B48F' },
  b: { gi: '#ECECF2', edge: '#6E6E7E', far: '#B9B9C6', skin: '#C98E6A' },
};

function limb(points, color, width) {
  const d = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  return `<path d="${d}" stroke="${color}" stroke-width="${width}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
}

function figure(pose, who, part) {
  const j = joints(pose);
  const s = STYLE[who];
  switch (part) {
    case 'far':
      return limb(j.legF, s.edge, 8.5) + limb(j.legF, s.far, 6.5) + limb(j.armF, s.edge, 7) + limb(j.armF, s.far, 5);
    case 'body':
      return (
        limb([j.hip, j.neck], s.edge, 13) +
        limb([j.hip, j.neck], s.gi, 11) +
        `<circle cx="${j.head[0]}" cy="${j.head[1]}" r="${BONES.head + 1}" fill="${s.edge}"/>` +
        `<circle cx="${j.head[0]}" cy="${j.head[1]}" r="${BONES.head}" fill="${s.skin}"/>` +
        `<circle cx="${j.hip[0]}" cy="${j.hip[1]}" r="5" fill="#111"/>`
      );
    case 'nearLeg':
      return limb(j.legN, s.edge, 9) + limb(j.legN, s.gi, 7);
    case 'nearArm':
      return limb(j.armN, s.edge, 7.5) + limb(j.armN, s.gi, 5.5);
  }
  return '';
}

// Draw order (back to front): both far sides, both bodies, then near legs and arms. A leg
// wrapped around a partner then shows in front of them, and their hands on your chest show too.
function frame(pose, arrows, box) {
  const [back, front] = pose.front === 'b' ? ['a', 'b'] : ['b', 'a'];
  const order = [
    [back, 'far'], [front, 'far'], [back, 'body'], [front, 'body'],
    [back, 'nearLeg'], [back, 'nearArm'], [front, 'nearLeg'], [front, 'nearArm'],
  ];
  const body = order.map(([who, part]) => figure(pose[who], who, part)).join('');
  const arrowSvg = (arrows ?? [])
    .map(([x1, y1, x2, y2]) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#D7263D" stroke-width="2.5" marker-end="url(#head)"/>`)
    .join('');
  const [x, y, w, h] = box;
  return `<svg viewBox="${x} ${y} ${w} ${h}" width="400" height="240" xmlns="http://www.w3.org/2000/svg">
    <defs><marker id="head" markerWidth="6" markerHeight="6" refX="4" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 z" fill="#D7263D"/></marker></defs>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#15151C"/>
    <rect x="${x}" y="105" width="${w}" height="${h}" fill="#1E1E28"/>
    <line x1="${x}" y1="105" x2="${x + w}" y2="105" stroke="#2A2A36"/>
    ${body}${arrowSvg}</svg>`;
}

const problems = [];
const cards = [];
for (const drill of data.drills) {
  if (only.length && !only.includes(drill.id)) continue;
  const poses = drill.steps.map((step) => resolveStep(data.poses, step));
  poses.forEach((pose, i) => {
    problems.push(...validatePose(pose.a, `${drill.id} step ${i + 1} a`), ...validatePose(pose.b, `${drill.id} step ${i + 1} b`));
  });
  if (problems.length) continue;
  const box = frameFor(poses);
  const steps = drill.steps.map(
    (step, i) => `<figure>${frame(poses[i], step.arrows, box)}<figcaption><b>${i + 1}.</b> ${step.caption}</figcaption></figure>`,
  );
  cards.push(`<section><h2>${drill.title} <small>${drill.id}</small></h2><div class="row">${steps.join('')}</div></section>`);
}
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}

const html = `<!doctype html><meta charset="utf-8"><style>
  body{margin:0;padding:16px;background:#0B0B0F;color:#F4F4F6;font:13px system-ui}
  h2{font-size:16px;margin:16px 0 8px} small{color:#9A9AA8;font-weight:400}
  .row{display:flex;gap:10px;flex-wrap:wrap} figure{margin:0;width:400px}
  figcaption{color:#C9C9D2;margin-top:4px}</style>${cards.join('')}`;
const page = resolve(dirname(out), 'drills-preview.html');
writeFileSync(page, html);

const require = createRequire(resolve(here, '../../mobile/package.json'));
const { chromium } = require('playwright-core');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome' });
const tab = await browser.newPage({ viewport: { width: 1700, height: 900 } });
await tab.goto(`file://${page}`);
await tab.screenshot({ path: out, fullPage: true });
await browser.close();
console.log(`preview: ${out}`);
