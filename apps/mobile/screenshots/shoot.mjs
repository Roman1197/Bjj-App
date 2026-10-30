/**
 * Renders every screen at phone size and reports layout problems.
 *
 * IMPORTANT: this is react-native-web, not the real iOS/Android renderer. It catches layout,
 * sizing, wrapping, tap-target and data-shape problems — which is most of what goes wrong —
 * but it does NOT prove a screen looks right on a device. Fonts, shadows, native components
 * and gesture handling all differ. Treat a clean run as a floor, not a pass.
 *
 *   API_URL=http://127.0.0.1:3000/v1 EMAIL=coach@example.com PASSWORD=... node screenshots/shoot.mjs
 */
import { chromium } from 'playwright-core';
import { readFileSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const API = process.env.API_URL ?? 'http://127.0.0.1:3000/v1';
const EMAIL = process.env.EMAIL ?? 'coach2@example.com';
const PASSWORD = process.env.PASSWORD ?? 'drill1000reps';
const PORT = Number(process.env.PORT ?? 4100);
const OUT = resolve(here, process.env.OUT ?? 'shots');
const WIDTH = Number(process.env.WIDTH ?? 390);
const CHROME = process.env.CHROME_PATH ?? '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';

/** 44pt is Apple's minimum; Material asks 48dp. Anything smaller is a miss with a thumb. */
const MIN_TAP = 44;

async function call(path, options = {}) {
  const res = await fetch(`${API}${path}`, options);
  if (!res.ok) throw new Error(`${path} → ${res.status}`);
  return res.json();
}

/** Everything the screens need comes from the API, so there is no database fixture to keep. */
async function fixtures() {
  const tokens = await call('/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  });
  const auth = { authorization: `Bearer ${tokens.accessToken}` };
  const me = await call('/me', { headers: auth });
  const academyId = me.academies[0]?.id ?? null;

  const [roster, classes, program] = await Promise.all([
    academyId ? call(`/academies/${academyId}/roster`, { headers: auth }) : [],
    academyId ? call(`/academies/${academyId}/classes`, { headers: auth }) : [],
    call('/programs/closed-guard-fundamentals', { headers: auth }).catch(() => null),
  ]);

  return {
    token: tokens.accessToken,
    refresh: tokens.refreshToken,
    academyId,
    athleteId: roster.find((r) => r.role === 'ATHLETE')?.userId ?? null,
    classId: classes[0]?.id ?? null,
    programSlug: program?.slug ?? null,
    lessonId: program?.modules?.[0]?.lessons?.[0]?.id ?? null,
  };
}

function screensFor(f) {
  return [
    ['library', {}],
    ['train', {}],
    ['coach', {}],
    ['profile', {}],
    ['sign-in', {}],
    ['paywall', {}],
    ['technique', { slug: 'knee-cut-pass' }],
    ...(f.programSlug ? [['program', { slug: f.programSlug }]] : []),
    ...(f.programSlug && f.lessonId
      ? [['lesson', { slug: f.programSlug, lessonId: f.lessonId }]]
      : []),
    ...(f.academyId
      ? [
          ['roster', { academyId: f.academyId }],
          ['coach-assignments', { academyId: f.academyId }],
          ['assign', { academyId: f.academyId }],
          ['classes', { academyId: f.academyId }],
          ['timetable', { academyId: f.academyId }],
        ]
      : []),
    ...(f.academyId && f.athleteId
      ? [['athlete', { academyId: f.academyId, athleteId: f.athleteId }]]
      : []),
    ...(f.academyId && f.classId
      ? [['register', { academyId: f.academyId, classId: f.classId }]]
      : []),
    ['create-academy', {}],
  ];
}

/** Runs in the page: the checks a screenshot alone would not make obvious. */
function auditPage(minTap) {
  const out = {
    overflowX: document.documentElement.scrollWidth > window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    smallTargets: [],
    clipped: [],
  };

  for (const el of document.querySelectorAll('*')) {
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) continue;

    const role = el.getAttribute('role');
    const tappable = role === 'button' || role === 'checkbox' || el.tagName === 'BUTTON';
    if (tappable && (rect.height < minTap || rect.width < minTap)) {
      out.smallTargets.push({
        text: (el.textContent ?? '').trim().slice(0, 30),
        w: Math.round(rect.width),
        h: Math.round(rect.height),
      });
    }

    // A chip rail running past the fold is correct, so only flag overflow outside scrollers.
    let inScroller = false;
    for (let n = el.parentElement; n; n = n.parentElement) {
      const overflow = getComputedStyle(n).overflowX;
      if (overflow === 'auto' || overflow === 'scroll') {
        inScroller = true;
        break;
      }
    }
    if (!inScroller && rect.right > window.innerWidth + 1) {
      out.clipped.push({
        text: (el.textContent ?? '').trim().slice(0, 30),
        right: Math.round(rect.right),
      });
    }
  }
  return out;
}

const f = await fixtures();
mkdirSync(OUT, { recursive: true });

/**
 * Same-origin proxy to the API. The page is served from this origin, so a direct fetch to the
 * API's port is cross-origin — and the API sends no CORS headers (by design: a native app has
 * no origin and needs none). Without this every request fails, each screen renders its empty
 * state, and the audit calls it clean because an empty state has nothing to flag.
 */
async function proxyApi(req, res) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const headers = {};
  if (req.headers.authorization) headers.authorization = req.headers.authorization;
  if (req.headers['content-type']) headers['content-type'] = req.headers['content-type'];

  const upstream = await fetch(API.replace(/\/v1$/, '') + req.url, {
    method: req.method,
    headers,
    body: req.method === 'GET' || req.method === 'HEAD' ? undefined : Buffer.concat(chunks),
  });
  const body = Buffer.from(await upstream.arrayBuffer());
  res.statusCode = upstream.status;
  res.setHeader('content-type', upstream.headers.get('content-type') ?? 'application/json');
  res.end(body);
}

const server = createServer((req, res) => {
  if (req.url.startsWith('/v1/')) {
    proxyApi(req, res).catch((error) => {
      res.statusCode = 502;
      res.end(String(error));
    });
    return;
  }

  const file = req.url === '/' ? 'index.html' : req.url.slice(1).split('?')[0];
  try {
    const body = readFileSync(join(here, file));
    res.setHeader('content-type', extname(file) === '.js' ? 'text/javascript' : 'text/html');
    res.end(body);
  } catch {
    res.statusCode = 404;
    res.end('not found');
  }
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

const browser = await chromium.launch({ executablePath: CHROME });
let failures = 0;

for (const [name, params] of screensFor(f)) {
  const ctx = await browser.newContext({
    viewport: { width: WIDTH, height: 844 },
    deviceScaleFactor: 2,
  });
  const page = await ctx.newPage();
  const problems = [];
  page.on('pageerror', (e) => problems.push(`pageerror: ${String(e).slice(0, 160)}`));

  await page.addInitScript(
    (init) => {
      Object.assign(globalThis, {
        __SCREEN: init.screen,
        __SCREEN_PARAMS: init.params,
        __API_URL: init.api,
        __TOKENS: { 'bjj.accessToken': init.token, 'bjj.refreshToken': init.refresh },
      });
    },
    // Same-origin, via the proxy above — not API directly, which the browser blocks.
    {
      screen: name,
      params,
      api: `http://127.0.0.1:${PORT}/v1`,
      token: f.token,
      refresh: f.refresh,
    },
  );

  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);

  const audit = await page.evaluate(auditPage, MIN_TAP);
  await page.screenshot({ path: join(OUT, `${name}.png`) });
  await ctx.close();

  const flags = [];
  if (audit.overflowX) flags.push(`H-SCROLL ${audit.scrollWidth}px`);
  if (audit.smallTargets.length)
    flags.push(`${audit.smallTargets.length} tap targets < ${MIN_TAP}px`);
  if (audit.clipped.length) flags.push(`${audit.clipped.length} clipped`);
  if (problems.length) flags.push(`${problems.length} errors`);
  if (flags.length) failures += 1;

  console.log(`${name.padEnd(20)} ${flags.length ? flags.join(' · ') : 'clean'}`);
  for (const p of problems.slice(0, 3)) console.log(`    ${p}`);
  for (const t of audit.smallTargets.slice(0, 5)) console.log(`    tap ${t.w}x${t.h} "${t.text}"`);
  for (const c of audit.clipped.slice(0, 5)) console.log(`    clipped to ${c.right}px "${c.text}"`);
}

await browser.close();
server.close();

console.log(
  `\n${OUT} · ${WIDTH}px · ${failures === 0 ? 'all clean' : `${failures} screens flagged`}`,
);
process.exit(failures === 0 ? 0 : 1);
