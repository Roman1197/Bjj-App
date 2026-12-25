// Renders every step of every drill in drills.json to one PNG, to check poses by eye before
// they reach the app. Uses the Chromium that Playwright already has.
//
//   node apps/kmp/drills/preview.mjs [out.png] [drill-id ...]
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MAT, frameFor, resolveStep, validatePose } from './pose.mjs';
import { SCENE, sceneShapes, svgShapes } from './figure.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(readFileSync(resolve(here, 'drills.json'), 'utf8'));
const [out = '/tmp/drills-preview.png', ...only] = process.argv.slice(2);

// Draws the same shapes as the app (figure.mjs): you in a blue gi, your partner in white.
function frame(pose, arrows, box) {
  const arrowSvg = (arrows ?? [])
    .map(([x1, y1, x2, y2]) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${SCENE.arrow}" stroke-width="2.5" marker-end="url(#head)"/>`)
    .join('');
  const [x, y, w, h] = box;
  return `<svg viewBox="${x} ${y} ${w} ${h}" width="400" height="240" xmlns="http://www.w3.org/2000/svg">
    <defs><marker id="head" markerWidth="6" markerHeight="6" refX="4" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 z" fill="${SCENE.arrow}"/></marker></defs>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${SCENE.wall}"/>
    <rect x="${x}" y="${MAT}" width="${w}" height="${h}" fill="${SCENE.mat}"/>
    <line x1="${x}" y1="${MAT}" x2="${x + w}" y2="${MAT}" stroke="${SCENE.matTop}" stroke-width="1.2"/>
    ${svgShapes(sceneShapes(pose))}${arrowSvg}</svg>`;
}

const problems = [];
const cards = [];
for (const drill of data.drills) {
  if (only.length && !only.includes(drill.id)) continue;
  const poses = drill.steps.map((step) => resolveStep(data.poses, step));
  poses.forEach((pose, i) => {
    problems.push(...validatePose(pose.a, `${drill.id} step ${i + 1} a`), ...(pose.b ? validatePose(pose.b, `${drill.id} step ${i + 1} b`) : []));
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
  body{margin:0;padding:16px;background:#F3F7FC;color:#1B2433;font:13px system-ui}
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
