/**
 * End-to-end smoke test against a RUNNING stack:
 *
 *   pnpm stack:up          # in another terminal
 *   pnpm smoke
 *
 * It only speaks HTTP, exactly as the app does, and it creates its own throwaway accounts —
 * so it is safe to run against a local stack as often as you like. It is not a replacement
 * for `pnpm test`: those are unit tests of the rules, this checks that the rules survive the
 * trip through Nest, Prisma, Postgres and Redis.
 *
 * A few checks need a paid entitlement, which normally arrives by RevenueCat webhook. When the
 * seeded Postgres container is reachable they are granted directly and the checks run; when it
 * is not (a remote stack, say) those checks are skipped rather than failed.
 */
import { execFileSync } from 'node:child_process';

const BASE = (process.env.SMOKE_API_URL ?? 'http://127.0.0.1:3000/v1').replace(/\/$/, '');
const PG = process.env.SMOKE_PG_CONTAINER ?? 'bjj-postgres';
const REDIS = process.env.SMOKE_REDIS_CONTAINER ?? 'bjj-redis';

let passed = 0;
let failed = 0;
let skipped = 0;

function check(label, ok, detail = '') {
  if (ok) passed++;
  else failed++;
  console.log(`${ok ? '  ok  ' : ' FAIL '} ${label}${detail ? `   ${detail}` : ''}`);
}
function skip(label, why) {
  skipped++;
  console.log(` skip  ${label}   ${why}`);
}
function section(name) {
  console.log(`\n${name}`);
}

/**
 * Every page of a list endpoint. One page used to be the whole catalog; with the curriculum
 * imported it is 50 of several hundred, so checks about "the catalog" must read all of it.
 */
async function listAll(path, { token } = {}) {
  const items = [];
  let cursor = null;
  let status = 200;
  do {
    const page = `${path}${path.includes('?') ? '&' : '?'}limit=50${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`;
    const res = await call('GET', page, { token });
    status = res.status;
    if (status !== 200) break;
    items.push(...res.data.items);
    cursor = res.data.nextCursor;
  } while (cursor);
  return { status, data: { items } };
}

async function call(method, path, { token, body } = {}) {
  // Content-type only when there is a body: Fastify rejects an empty body that claims to be
  // JSON, and several endpoints (enroll, logout) take no body at all. The app does the same.
  const res = await fetch(BASE + path, {
    method,
    headers: {
      ...(body ? { 'content-type': 'application/json' } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* 204, or an empty error body */
  }
  return { status: res.status, data };
}

/** Postgres/Redis access, for the handful of checks HTTP alone cannot set up or verify. */
let dbAvailable = false;
function psql(sql) {
  return execFileSync('docker', ['exec', PG, 'psql', '-U', 'bjj', '-d', 'bjj', '-tAc', sql], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }).trim();
}
function redis(...args) {
  execFileSync('docker', ['exec', REDIS, 'redis-cli', ...args], { stdio: 'ignore' });
}
try {
  psql('select 1');
  dbAvailable = true;
} catch {
  dbAvailable = false;
}

/** What a RevenueCat webhook does, minus RevenueCat: grant a tier and drop the cached summary. */
function grantTier(email, tier) {
  const userId = psql(`select id from "User" where email = '${email}'`);
  psql(
    `insert into "Entitlement" (id, "userId", tier, source, "startsAt")
     values (gen_random_uuid()::text, '${userId}', '${tier}', 'STAFF_GRANT', now())`,
  );
  redis('del', `ent:v1:${userId}`);
  return userId;
}

const stamp = Date.now();
const coachEmail = `smoke.coach.${stamp}@example.com`;
const athleteEmail = `smoke.athlete.${stamp}@example.com`;
const password = 'SmokeTest0-pass';

section('health');
let r = await call('GET', '/health');
check('API answers', r.status === 200 && r.data.status === 'ok', `status ${r.status}`);
if (r.status !== 200) {
  console.error(`\nNothing is listening on ${BASE}. Start the stack with: pnpm stack:up`);
  process.exit(1);
}
r = await call('GET', '/health/ready');
check('Postgres reachable from the API', r.data?.database === true);
check('Redis reachable from the API', r.data?.redis === true);

section('auth');
r = await call('POST', '/auth/register', {
  body: { email: coachEmail, password, displayName: 'Smoke Coach', belt: 'BLACK' },
});
check('register', r.status === 201, `status ${r.status} ${JSON.stringify(r.data).slice(0, 120)}`);
const coach = r.data;
if (!coach?.accessToken) {
  console.error('\nRegistration failed, so nothing below can run.');
  process.exit(1);
}
const CT = coach.accessToken;

r = await call('POST', '/auth/register', {
  body: { email: athleteEmail, password, displayName: 'Smoke Athlete' },
});
const athlete = r.data;
const AT = athlete?.accessToken;
check('register a second account', !!AT, `status ${r.status}`);

r = await call('POST', '/auth/register', {
  body: { email: `smoke.weak.${stamp}@example.com`, password: 'short1', displayName: 'Weak' },
});
check('a weak password is refused', r.status === 400, `status ${r.status}`);

r = await call('POST', '/auth/login', { body: { email: coachEmail, password: 'WrongPassw0rd' } });
check('a wrong password is refused', r.status === 401, `status ${r.status}`);

r = await call('GET', '/me');
check('no token means 401', r.status === 401, `status ${r.status}`);

r = await call('GET', '/me', { token: CT });
check('GET /me', r.status === 200 && r.data.email === coachEmail);
check(
  'a new account is FREE',
  r.data?.entitlement?.tier === 'FREE',
  JSON.stringify(r.data?.entitlement),
);

r = await call('POST', '/auth/refresh', { body: { refreshToken: coach.refreshToken } });
const rotated = r.data;
check(
  'refresh rotates the refresh token',
  r.status === 200 && rotated.refreshToken !== coach.refreshToken,
);
r = await call('GET', '/me', { token: rotated?.accessToken });
check('the new access token works', r.status === 200);
r = await call('POST', '/auth/refresh', { body: { refreshToken: coach.refreshToken } });
check('replaying the old refresh token is refused', r.status === 401, `status ${r.status}`);

section('academy');
r = await call('POST', '/academies', {
  token: CT,
  body: { name: 'Smoke Academy', slug: `smoke-academy-${stamp}`, city: 'Rio' },
});
check('a coach can create an academy', r.status === 201, `status ${r.status}`);
const academy = r.data;
const AID = academy?.id;

r = await call('POST', '/academies/join', { token: AT, body: { inviteCode: academy.inviteCode } });
check('an athlete joins with the invite code', r.status === 200, `status ${r.status}`);
r = await call('POST', '/academies/join', { token: AT, body: { inviteCode: 'NOTACODE' } });
check('a wrong invite code is refused', r.status === 404, `status ${r.status}`);

r = await call('GET', `/academies/${AID}`, { token: CT });
check('the coach sees the invite code', r.status === 200 && !!r.data.inviteCode);
r = await call('GET', `/academies/${AID}`, { token: AT });
check(
  'an athlete cannot read the academy (it carries the invite code)',
  r.status === 403,
  `status ${r.status}`,
);

r = await call('GET', `/academies/${AID}/roster`, { token: CT });
const roster = r.data;
check(
  'the roster holds both members',
  r.status === 200 && roster.length === 2,
  `n=${roster?.length}`,
);
const athleteId = roster?.find((m) => m.displayName === 'Smoke Athlete')?.userId;
check('the athlete is on it', !!athleteId);
r = await call('GET', `/academies/${AID}/roster`, { token: AT });
check('an athlete cannot read the roster', r.status === 403, `status ${r.status}`);

section('catalog and release rules');
r = await listAll('/techniques', { token: AT });
const techniques = r.data.items;
check(
  'techniques are listed',
  r.status === 200 && techniques.length > 0,
  `n=${techniques?.length}`,
);
const locked = techniques.find((t) => t.accessTier !== 'FREE');
check('paid technique is visible to a FREE account', !!locked, 'nothing to upsell otherwise');
check('...but not playable', locked?.isPlayable === false);
check(
  'free technique is playable',
  techniques.some((t) => t.accessTier === 'FREE' && t.isPlayable),
);

r = await listAll('/techniques?playableOnly=true', { token: AT });
const playable = r.data.items;
check(
  'playableOnly=true narrows the list',
  playable.length < techniques.length,
  `${playable.length}/${techniques.length}`,
);
check(
  'playableOnly=true returns only playable rows',
  playable.every((t) => t.isPlayable),
);
r = await listAll('/techniques?playableOnly=false', { token: AT });
check('playableOnly=false is not read as true', r.data.items.length === techniques.length);

r = await listAll('/techniques?q=armbar', { token: AT });
check('search works', r.status === 200 && r.data.items.length > 0, `n=${r.data.items?.length}`);
check(
  'search cannot widen what is visible',
  r.data.items.every((t) => techniques.some((v) => v.id === t.id)),
);

r = await call('GET', `/techniques/${locked.slug}`, { token: AT });
check(
  'a locked technique still has a detail page',
  r.status === 200 && r.data.isPlayable === false,
);

section('programs and the paywall');
r = await call('GET', '/programs', { token: AT });
const programs = r.data.items;
check('programs are listed', r.status === 200 && programs.length > 0, `n=${programs?.length}`);
const paid = programs.find((p) => p.accessTier !== 'FREE');
if (paid) {
  r = await call('POST', `/programs/${paid.id}/enroll`, { token: AT });
  check('a FREE account cannot enrol in a paid program', r.status === 403, `status ${r.status}`);
  check(
    'the refusal names the tier to sell',
    r.data?.code === 'UPGRADE_REQUIRED' && r.data?.requiredTier === paid.accessTier,
    JSON.stringify(r.data),
  );
  check(
    'a FREE account gets a paywall, not a countdown',
    r.data?.unlocksAt === undefined,
    JSON.stringify(r.data),
  );
} else {
  skip('paywall checks', 'no paid program in the catalog');
}

let entitledProgram = null;
if (dbAvailable && paid) {
  grantTier(athleteEmail, paid.accessTier);
  r = await call('GET', '/me', { token: AT });
  check(
    `the grant takes effect (${paid.accessTier})`,
    r.data?.entitlement?.tier === paid.accessTier,
    JSON.stringify(r.data?.entitlement),
  );

  const asMember = (await call('GET', '/programs', { token: AT })).data.items;
  entitledProgram = asMember.find((p) => p.accessTier !== 'FREE' && p.unlocksAt === null) ?? null;
  const early = asMember.find((p) => p.unlocksAt !== null) ?? null;

  if (entitledProgram) {
    r = await call('POST', `/programs/${entitledProgram.id}/enroll`, { token: AT });
    check('enrolment succeeds once entitled', r.status === 201, `status ${r.status}`);
    r = await call('GET', `/programs/${entitledProgram.slug}`, { token: AT });
    const lessons = (r.data.modules ?? []).flatMap((m) => m.lessons);
    check(
      'its lessons unlock',
      lessons.some((l) => l.isUnlocked),
      `${lessons.filter((l) => l.isUnlocked).length}/${lessons.length}`,
    );
  } else {
    skip('enrolment checks', 'every paid program is inside an early-access window');
  }

  if (early) {
    r = await call('POST', `/programs/${early.id}/enroll`, { token: AT });
    check(
      'an early-access program is still refused, with a countdown',
      r.status === 403 && r.data?.code === 'EARLY_ACCESS_ONLY' && !!r.data?.unlocksAt,
      JSON.stringify(r.data),
    );
  } else {
    skip('early-access countdown', 'no program is inside an early-access window');
  }
} else {
  skip(
    'entitled-account checks',
    dbAvailable ? 'no paid program' : `cannot reach the ${PG} container`,
  );
}

section('lesson progress');
const lessonHost = entitledProgram ?? programs[0];
const detail = (await call('GET', `/programs/${lessonHost.slug}`, { token: AT })).data;
const lesson = (detail.modules ?? []).flatMap((m) => m.lessons)[0];
if (lesson) {
  r = await call('PUT', `/lessons/${lesson.id}/progress`, {
    token: AT,
    body: { secondsWatched: 120, completed: false },
  });
  check('progress is accepted', r.status === 200, `status ${r.status}`);
  await call('PUT', `/lessons/${lesson.id}/progress`, {
    token: AT,
    body: { secondsWatched: 5, completed: false },
  });
  if (dbAvailable) {
    const athleteUserId = psql(`select id from "User" where email = '${athleteEmail}'`);
    const stored = Number(
      psql(
        `select "secondsWatched" from "LessonProgress" where "lessonId" = '${lesson.id}' and "userId" = '${athleteUserId}'`,
      ),
    );
    check('rewinding does not erase progress', stored >= 120, `stored=${stored}`);
  } else {
    skip('rewind check', `cannot reach the ${PG} container`);
  }
  await call('PUT', `/lessons/${lesson.id}/progress`, {
    token: AT,
    body: { secondsWatched: 600, completed: true },
  });
  r = await call('PUT', `/lessons/${lesson.id}/progress`, {
    token: AT,
    body: { secondsWatched: 10, completed: false },
  });
  check('completion is sticky', r.data?.completed === true, JSON.stringify(r.data));
} else {
  skip('lesson progress', 'the catalog has no lessons');
}

section('training log');
r = await call('POST', '/training/sessions', {
  token: AT,
  body: { date: new Date().toISOString(), minutes: 90, ruleset: 'GI', rounds: 5, intensity: 4 },
});
check('a session can be logged', r.status === 201, `status ${r.status}`);
r = await call('GET', '/training/stats', { token: AT });
check(
  'stats count it',
  r.status === 200 && r.data.totalSessions === 1 && r.data.totalMinutes === 90,
  JSON.stringify(r.data).slice(0, 140),
);

section('assignments');
r = await call('POST', '/assignments', {
  token: CT,
  body: {
    athleteId,
    techniqueId: techniques[0].id,
    message: 'Drill this',
    dueAt: new Date(Date.now() + 864e5).toISOString(),
  },
});
check('a coach can assign to one athlete', r.status === 201, `status ${r.status}`);
r = await call('POST', '/assignments', {
  token: CT,
  body: { academyId: AID, techniqueId: techniques[0].id, message: 'Everyone' },
});
check('a coach can assign to the whole gym', r.status === 201, `status ${r.status}`);
const gymWide = r.data;
r = await call('POST', '/assignments', {
  token: AT,
  body: { athleteId, techniqueId: techniques[0].id },
});
check('an athlete cannot assign', r.status === 403, `status ${r.status}`);
r = await call('POST', '/assignments', {
  token: CT,
  body: { athleteId, academyId: AID, techniqueId: techniques[0].id },
});
check('one target only', r.status === 400, `status ${r.status}`);

r = await call('GET', '/assignments', { token: AT });
const mine = r.data.items ?? r.data;
check('the athlete sees both', mine.length === 2, `n=${mine.length}`);
check(
  'one of them is gym-wide',
  mine.some((a) => a.scope === 'academy'),
);

r = await call('PATCH', `/assignments/${gymWide.id}`, { token: AT, body: { status: 'COMPLETED' } });
check('the athlete can complete the gym-wide one', r.status === 200, `status ${r.status}`);
r = await call('GET', `/academies/${AID}/roster`, { token: CT });
const after = r.data;
check(
  'completing it does not complete it for everyone else',
  after.find((m) => m.userId !== athleteId)?.openAssignments >= 1,
  JSON.stringify(after.map((m) => [m.displayName, m.openAssignments])),
);
check(
  'and the athlete has one left',
  after.find((m) => m.userId === athleteId)?.openAssignments === 1,
);

section('attendance');
r = await call('POST', `/academies/${AID}/classes`, {
  token: CT,
  body: { durationMinutes: 60, ruleset: 'GI' },
});
check(
  'a class can be created with no arguments but a length',
  r.status === 201,
  `status ${r.status}`,
);
const klass = r.data;
check('it gets a title from the time of day', !!klass.title, `title=${klass.title}`);

r = await call('GET', `/academies/${AID}/classes/${klass.id}`, { token: CT });
check('the attendance screen loads', r.status === 200, `status ${r.status}`);
check(
  'coaches are not on the list to mark',
  r.data.rows.every((x) => x.userId !== undefined) && r.data.rows.length === 1,
  `rows=${r.data.rows?.length}`,
);
check(
  'nobody is marked yet',
  r.data.rows.every((x) => x.status === null),
);
check(
  'and they count as unmarked, not absent',
  r.data.session.unmarked === 1 && r.data.session.absent === 0,
  JSON.stringify(r.data.session),
);

r = await call('PUT', `/academies/${AID}/classes/${klass.id}/attendance`, {
  token: CT,
  body: { entries: [{ userId: athleteId, status: 'PRESENT' }] },
});
check('a coach can mark someone in', r.status === 200, `status ${r.status}`);
r = await call('GET', `/academies/${AID}/classes/${klass.id}`, { token: CT });
check('it sticks', r.data.rows.find((x) => x.userId === athleteId)?.status === 'PRESENT');
check(
  'the tally follows',
  r.data.session.attended === 1 && r.data.session.unmarked === 0,
  JSON.stringify(r.data.session),
);

await call('PUT', `/academies/${AID}/classes/${klass.id}/attendance`, {
  token: CT,
  body: { entries: [{ userId: athleteId, status: null }] },
});
r = await call('GET', `/academies/${AID}/classes/${klass.id}`, { token: CT });
check(
  'null clears the mark rather than setting absent',
  r.data.rows.find((x) => x.userId === athleteId)?.status === null,
);

r = await call('PUT', `/academies/${AID}/classes/${klass.id}/attendance`, {
  token: AT,
  body: { entries: [{ userId: athleteId, status: 'PRESENT' }] },
});
check('an athlete cannot take attendance', r.status === 403, `status ${r.status}`);

await call('PUT', `/academies/${AID}/classes/${klass.id}/attendance`, {
  token: CT,
  body: { entries: [{ userId: athleteId, status: 'PRESENT' }] },
});
r = await call('GET', `/academies/${AID}/athletes/${athleteId}`, { token: CT });
check('the athlete profile loads for the coach', r.status === 200, `status ${r.status}`);
check(
  'with their attendance',
  r.data?.attendance?.attended === 1 && Number.isFinite(r.data?.attendance?.rate),
  JSON.stringify(r.data?.attendance),
);
check('and their training', r.data?.stats?.totalSessions === 1, JSON.stringify(r.data?.stats));

r = await call('GET', `/academies/${AID}/classes`, { token: CT });
check('the class list shows it', r.status === 200 && (r.data.items ?? r.data).length === 1);
r = await call('DELETE', `/academies/${AID}/classes/${klass.id}`, { token: AT });
check('an athlete cannot delete a class', r.status === 403, `status ${r.status}`);
r = await call('DELETE', `/academies/${AID}/classes/${klass.id}`, { token: CT });
check('the coach can', r.status === 204, `status ${r.status}`);

section('timetable');
const TT = `/academies/${AID}/timetable`;
r = await call('GET', TT, { token: CT });
check(
  'a new academy has an empty timetable and no zone',
  r.status === 200 && r.data.timezone === null && r.data.slots.length === 0,
);
r = await call('POST', TT, { token: CT, body: { weekday: 1, startMinute: 1110 } });
check('no slot can be added before the zone is set', r.status === 409, `status ${r.status}`);
r = await call('PUT', `${TT}/timezone`, { token: CT, body: { timezone: 'Mars/Olympus' } });
check('a made-up zone is refused', r.status === 400, `status ${r.status}`);

const ZONE = 'America/Sao_Paulo';
r = await call('PUT', `${TT}/timezone`, { token: CT, body: { timezone: ZONE } });
check('the zone can be set', r.status === 200, `status ${r.status}`);

// Today's date and ISO weekday on the gym's clock, which is what the timetable runs on.
const gymToday = new Intl.DateTimeFormat('en-CA', { timeZone: ZONE }).format(new Date());
const gymWeekday = new Date(`${gymToday}T12:00:00Z`).getUTCDay() || 7;
const tomorrowWeekday = (gymWeekday % 7) + 1;

r = await call('POST', TT, {
  token: CT,
  body: { weekday: gymWeekday, startMinute: 19 * 60, ruleset: 'NOGI' },
});
check('a slot can be added', r.status === 201, `status ${r.status}`);
const slot = r.data;
check(
  'it titles itself from its time and ruleset',
  slot?.title === 'Evening no-gi class',
  slot?.title,
);
r = await call('POST', TT, { token: CT, body: { weekday: tomorrowWeekday, startMinute: 7 * 60 } });
const otherSlot = r.data;
r = await call('POST', TT, { token: AT, body: { weekday: 1, startMinute: 600 } });
check('an athlete cannot edit the timetable', r.status === 403, `status ${r.status}`);

r = await call('GET', `${TT}/day`, { token: CT });
check("the day view defaults to the gym's today", r.data?.date === gymToday, r.data?.date);
const todays = r.data?.classes ?? [];
check("today's slot is on it, not yet opened", todays.length === 1 && todays[0].classId === null);
check(
  "and starts at 19:00 on the gym's clock",
  todays[0]?.startsAt === new Date(`${gymToday}T19:00:00-03:00`).toISOString(),
  todays[0]?.startsAt,
);

r = await call('POST', `${TT}/${slot.id}/open`, { token: CT, body: {} });
check('opening a slot creates its class', r.status === 200 && r.data.created === true);
const opened = r.data?.id;
const racers = await Promise.all(
  Array.from({ length: 5 }, () => call('POST', `${TT}/${slot.id}/open`, { token: CT, body: {} })),
);
check(
  'opening it again, five times at once, returns the same class',
  racers.every((x) => x.status === 200 && x.data.id === opened && x.data.created === false),
);
r = await call('POST', `${TT}/${otherSlot.id}/open`, { token: CT, body: { date: gymToday } });
check("a slot cannot be opened on a day it isn't on", r.status === 400, `status ${r.status}`);

await call('PUT', `/academies/${AID}/classes/${opened}/attendance`, {
  token: CT,
  body: { entries: [{ userId: athleteId, status: 'PRESENT' }] },
});
r = await call('GET', `${TT}/day`, { token: CT });
check(
  'the day view shows the opened class and its headcount',
  r.data?.classes?.[0]?.classId === opened && r.data.classes[0].attended === 1,
);

r = await call('DELETE', `${TT}/${slot.id}`, { token: CT });
check('a slot can be removed', r.status === 204, `status ${r.status}`);
r = await call('GET', `/academies/${AID}/classes/${opened}`, { token: CT });
check('the class and register it opened survive', r.status === 200, `status ${r.status}`);
await call('DELETE', `/academies/${AID}/classes/${opened}`, { token: CT });

section('session builder');
// The coach account never gets a tier in this script, so it sees exactly what FREE sees.
r = await call('GET', '/training-drills?category=WARMUP');
check(
  'warm-ups are listed to anyone',
  r.status === 200 && Array.isArray(r.data),
  `status ${r.status}`,
);
if ((r.data?.length ?? 0) === 0)
  skip('warm-up content', 'run pnpm stack:curriculum to import the exercises');
r = await call('POST', '/plans/session/generate', {
  token: CT,
  body: { goal: 'GENERAL', minutes: 45, mode: 'PARTNER', seed: 1 },
});
const session = r.data?.sessions?.[0];
check(
  'a FREE account can generate a session',
  r.status === 200 && session?.blocks?.length > 0,
  `status ${r.status}`,
);
const total = (session?.blocks ?? []).reduce((n, b) => n + b.seconds, 0);
check('the session fills its 45 minutes', Math.abs(total - 45 * 60) <= 120, `${total}s`);
check(
  'it opens with a warm-up',
  session?.blocks?.[0]?.phase === 'WARMUP',
  session?.blocks?.map((b) => b.phase).join(' '),
);
r = await call('POST', '/plans/session/generate', {
  token: CT,
  body: { goal: 'GENERAL', minutes: 45, mode: 'PARTNER', seed: 1 },
});
check(
  'the same seed gives the same session',
  JSON.stringify(r.data?.sessions) === JSON.stringify([session]),
);
r = await call('POST', '/plans/cycle/generate', { token: CT, body: { goal: 'GENERAL', weeks: 4 } });
check(
  'a multi-week cycle is Pro',
  r.status === 403 && r.data?.code === 'UPGRADE_REQUIRED' && r.data?.requiredTier === 'PRO',
  `status ${r.status}`,
);
r = await call('POST', '/plans', {
  token: CT,
  body: {
    title: 'Mine',
    kind: 'SESSION',
    goal: 'GENERAL',
    minutes: 45,
    mode: 'PARTNER',
    ruleset: 'BOTH',
    sessions: [{ title: 'S', minutes: 45, blocks: session?.blocks ?? [] }],
  },
});
check(
  'saving a plan is Pro',
  r.status === 403 && r.data?.code === 'UPGRADE_REQUIRED',
  `status ${r.status}`,
);
r = await call('GET', '/plans', { token: CT });
check(
  'the plan list still opens on FREE',
  r.status === 200 && Array.isArray(r.data),
  `status ${r.status}`,
);

if (dbAvailable && session) {
  grantTier(coachEmail, 'PRO');
  r = await call('POST', '/plans', {
    token: CT,
    body: {
      title: 'Smoke plan',
      kind: 'SESSION',
      goal: 'GENERAL',
      minutes: 45,
      mode: 'PARTNER',
      ruleset: 'BOTH',
      seed: 1,
      sessions: [{ title: session.title, minutes: session.minutes, blocks: session.blocks }],
    },
  });
  const saved = r.data;
  check(
    'PRO saves the plan',
    r.status === 201 && saved?.id,
    `status ${r.status} ${JSON.stringify(r.data).slice(0, 200)}`,
  );
  const sessionId = saved?.sessions?.[0]?.id;
  r = await call('POST', `/plans/sessions/${sessionId}/complete`, {
    token: CT,
    body: { intensity: 3 },
  });
  check(
    'completing a session logs it',
    r.status === 201 && r.data?.trainingSessionId,
    `status ${r.status}`,
  );
  r = await call('POST', `/plans/sessions/${sessionId}/complete`, { token: CT, body: {} });
  check('a session completes once', r.status === 409, `status ${r.status}`);
  r = await call('POST', '/plans/cycle/generate', {
    token: CT,
    body: { goal: 'COMPETITION_PREP', weeks: 3, sessionsPerWeek: 2, minutes: 60 },
  });
  check(
    'PRO generates a cycle',
    r.status === 200 && r.data?.sessions?.length === 6,
    `status ${r.status}`,
  );
  r = await call('DELETE', `/plans/${saved?.id}`, { token: CT });
  check('a plan can be deleted', r.status === 204, `status ${r.status}`);
} else {
  skip('PRO plan checks', 'needs docker access to grant a tier');
}

section('admin');
// The local stack seeds this account (infra/docker-compose.yml). Elsewhere, set the variables.
const adminEmail = process.env.SMOKE_ADMIN_EMAIL ?? 'admin@bjj.local';
const adminPassword = process.env.SMOKE_ADMIN_PASSWORD ?? 'admin-local-1';
r = await call('POST', '/auth/login', { body: { email: adminEmail, password: adminPassword } });
if (r.status !== 200) {
  skip('admin checks', `no admin account to sign in with (status ${r.status})`);
} else {
  const ADM = r.data.accessToken;
  r = await call('GET', '/me', { token: ADM });
  check('the admin is an admin', r.data?.role === 'ADMIN', r.data?.role);
  check(
    'with every plan unlocked',
    r.data?.entitlement?.tier === 'ELITE',
    r.data?.entitlement?.tier,
  );

  r = await call('GET', '/academies', { token: ADM });
  check(
    'an admin can list every academy',
    r.status === 200 && r.data.some((a) => a.id === AID),
    `status ${r.status}`,
  );
  r = await call('GET', '/academies', { token: CT });
  check('a coach cannot', r.status === 403, `status ${r.status}`);

  r = await call('GET', `/academies/${AID}`, { token: ADM });
  check(
    "an admin opens a gym they don't belong to, as its owner",
    r.status === 200 && r.data.myRole === 'OWNER',
    `status ${r.status} role=${r.data?.myRole}`,
  );
  r = await call('GET', `/academies/${AID}/roster`, { token: ADM });
  check('and reads its roster', r.status === 200, `status ${r.status}`);

  r = await call('POST', `/academies/${AID}/classes`, {
    token: ADM,
    body: { durationMinutes: 60, ruleset: 'NOGI' },
  });
  check('and can start a class there', r.status === 201, `status ${r.status}`);
  const adminClass = r.data?.id;
  if (dbAvailable) {
    const logged = psql(
      `select count(*) from "AuditLog" where action = 'admin.academy_write' and subject = 'academy:${AID}'`,
    );
    check('which the audit log records', Number(logged) >= 1, `rows=${logged}`);
  } else {
    skip('which the audit log records', 'no database access from here');
  }
  if (adminClass) await call('DELETE', `/academies/${AID}/classes/${adminClass}`, { token: ADM });

  r = await call('POST', '/assignments', {
    token: ADM,
    body: { academyId: AID, techniqueId: techniques[0].id, message: 'From the admin' },
  });
  check('and set an assignment for the whole gym', r.status === 201, `status ${r.status}`);

  section('admin site API');
  r = await call('GET', '/admin/stats', { token: ADM });
  check(
    'the overview loads',
    r.status === 200 && r.data.techniques.PUBLISHED >= 1 && r.data.drills >= 1,
    `status ${r.status} drills=${r.data?.drills}`,
  );
  r = await call('GET', '/admin/stats', { token: CT });
  check('a coach cannot reach the admin API', r.status === 403, `status ${r.status}`);
  r = await call('GET', '/admin/stats');
  check('nor can anyone signed out', r.status === 401, `status ${r.status}`);

  // A technique, from draft to published.
  const tslug = `smoke-technique-${stamp}`;
  const tbody = {
    name: `Smoke Technique ${stamp}`,
    slug: tslug,
    type: 'SWEEP',
    summary: 'Made by the smoke test.',
    keyDetails: ['First detail', '  ', 'Second detail'],
    status: 'DRAFT',
  };
  r = await call('POST', '/admin/techniques', { token: ADM, body: tbody });
  check(
    'create a technique as a draft',
    r.status === 201 && r.data.status === 'DRAFT',
    `status ${r.status}`,
  );
  const tid = r.data?.id;
  check(
    'blank key details are dropped',
    r.data?.keyDetails?.length === 2,
    JSON.stringify(r.data?.keyDetails),
  );
  r = await call('POST', '/admin/techniques', { token: ADM, body: tbody });
  check('a second technique with the same slug is refused', r.status === 409, `status ${r.status}`);
  r = await call('POST', '/admin/techniques', {
    token: ADM,
    body: { ...tbody, slug: 'Not A Slug' },
  });
  check(
    'a bad slug is refused with the reason',
    r.status === 400 && r.data?.errors?.[0]?.path === 'slug',
    `status ${r.status}`,
  );
  r = await call('GET', `/techniques/${tslug}`);
  check('a draft is not in the app', r.status === 404, `status ${r.status}`);
  r = await call('PUT', `/admin/techniques/${tid}`, {
    token: ADM,
    body: { ...tbody, status: 'PUBLISHED' },
  });
  check('publish it', r.status === 200 && r.data.publishedAt !== null, `status ${r.status}`);
  r = await call('GET', `/techniques/${tslug}`);
  check(
    'and the app shows it',
    r.status === 200 && r.data.name === tbody.name,
    `status ${r.status}`,
  );
  r = await call('POST', `/admin/techniques/${tid}/relations`, {
    token: ADM,
    body: { toId: techniques[0].id, kind: 'SETUP_FOR' },
  });
  check(
    'link it to another technique',
    r.status === 201 && r.data.relations.length === 1,
    `status ${r.status}`,
  );
  if (r.data?.relations?.[0]) {
    r = await call('DELETE', `/admin/techniques/${tid}/relations/${r.data.relations[0].id}`, {
      token: ADM,
    });
    check('and unlink it', r.status === 200 && r.data.relations.length === 0, `status ${r.status}`);
  }
  r = await call('GET', `/admin/techniques?q=${encodeURIComponent(tslug)}`, { token: ADM });
  check(
    'find it in the admin list',
    r.status === 200 && r.data.total === 1,
    `total=${r.data?.total}`,
  );

  // Positions.
  r = await call('POST', '/admin/positions', {
    token: ADM,
    body: { slug: `smoke-position-${stamp}`, name: 'Smoke Position', family: 'guard' },
  });
  check('create a position', r.status === 201, `status ${r.status}`);
  const pid = r.data?.id;
  r = await call('PUT', `/admin/positions/${pid}`, {
    token: ADM,
    body: { slug: `smoke-position-${stamp}`, name: 'Smoke Position, renamed', family: 'top' },
  });
  check(
    'rename it',
    r.status === 200 && r.data.name === 'Smoke Position, renamed',
    `status ${r.status}`,
  );
  r = await call('DELETE', `/admin/positions/${pid}`, { token: ADM });
  check('delete it', r.status === 204, `status ${r.status}`);

  // A program with a module and two lessons.
  const pslug = `smoke-program-${stamp}`;
  const pbody = { slug: pslug, title: 'Smoke Program', accessTier: 'FREE', status: 'DRAFT' };
  r = await call('POST', '/admin/programs', { token: ADM, body: pbody });
  check('create a program', r.status === 201, `status ${r.status}`);
  const progId = r.data?.id;
  r = await call('POST', `/admin/programs/${progId}/modules`, {
    token: ADM,
    body: { title: 'Week one' },
  });
  const modId = r.data?.modules?.[0]?.id;
  check('add a module', r.status === 201 && !!modId, `status ${r.status}`);
  for (const title of ['First lesson', 'Second lesson']) {
    r = await call('POST', `/admin/programs/${progId}/modules/${modId}/lessons`, {
      token: ADM,
      body: { title, techniqueId: tid, drillReps: 10 },
    });
  }
  const lessons = r.data?.modules?.[0]?.lessons ?? [];
  check('add two lessons', lessons.length === 2, `lessons=${lessons.length}`);
  r = await call('PUT', `/admin/programs/${progId}/modules/${modId}/lessons/order`, {
    token: ADM,
    body: { ids: lessons.map((l) => l.id).reverse() },
  });
  check(
    'reorder them',
    r.data?.modules?.[0]?.lessons?.[0]?.title === 'Second lesson',
    `status ${r.status}`,
  );
  r = await call('PUT', `/admin/programs/${progId}/modules/${modId}/lessons/order`, {
    token: ADM,
    body: { ids: [lessons[0].id] },
  });
  check('a reorder that leaves one out is refused', r.status === 400, `status ${r.status}`);
  r = await call('PUT', `/admin/programs/${progId}`, {
    token: ADM,
    body: { ...pbody, status: 'PUBLISHED' },
  });
  check(
    'publish the program',
    r.status === 200 && r.data.publishedAt !== null,
    `status ${r.status}`,
  );
  r = await call('GET', `/programs/${pslug}`, { token: AT });
  check(
    'and the app shows it, lessons in the new order',
    r.data?.modules?.[0]?.lessons?.[0]?.title === 'Second lesson',
    `status ${r.status}`,
  );

  // A drill for the new technique, drawn from a base pose.
  r = await call('GET', '/admin/drills/poses', { token: ADM });
  const basePose = Object.keys(r.data ?? {})[0];
  check('the base poses load', r.status === 200 && !!basePose, `status ${r.status}`);
  const dbody = {
    slug: tslug,
    kind: 'technique',
    title: tbody.name,
    steps: [
      { from: basePose, caption: 'Start here.' },
      { from: basePose, caption: 'Then this.', a: { torso: 190 } },
    ],
  };
  r = await call('POST', '/admin/drills', {
    token: ADM,
    body: { ...dbody, steps: [{ from: 'noSuchPose', caption: 'x' }] },
  });
  check(
    'a drill that cannot be drawn is refused',
    r.status === 400 && /noSuchPose/.test(JSON.stringify(r.data)),
    `status ${r.status}`,
  );
  r = await call('POST', '/admin/drills', { token: ADM, body: dbody });
  check('create a drill', r.status === 201, `status ${r.status}`);
  const drillId = r.data?.id;
  r = await call('GET', '/drills');
  check(
    'the app downloads it with the base poses',
    r.status === 200 && r.data.drills.some((d) => d.id === tslug) && !!r.data.poses[basePose],
    `status ${r.status}`,
  );
  r = await call('GET', `/admin/techniques/${tid}`, { token: ADM });
  check('the technique now shows it has a drill', r.data?.hasDrill === true);

  // Translations: the new texts appear as missing until translated.
  r = await call('GET', `/admin/translations?missing=pt&q=${encodeURIComponent(tbody.name)}`, {
    token: ADM,
  });
  check(
    'a new technique is listed as untranslated',
    r.status === 200 && r.data.total >= 1,
    `total=${r.data?.total}`,
  );
  r = await call('PUT', '/admin/translations', {
    token: ADM,
    body: { locale: 'pt', source: tbody.name, text: `Técnica de teste ${stamp}` },
  });
  check('translate it', r.status === 204, `status ${r.status}`);
  r = await call('GET', '/translations/pt');
  check('the app downloads the translation', r.data?.[tbody.name] === `Técnica de teste ${stamp}`);
  check(
    'along with the built-in ones',
    r.data?.['Rear Naked Choke'] === 'Mata-leão',
    r.data?.['Rear Naked Choke'],
  );
  r = await call('PUT', '/admin/translations', {
    token: ADM,
    body: { locale: 'pt', source: tbody.name, text: '' },
  });
  r = await call('GET', '/translations/pt');
  check('an empty translation removes it', r.data?.[tbody.name] === undefined);
  r = await call('GET', '/translations/xx');
  check('an unknown language is refused', r.status === 400, `status ${r.status}`);

  // Users: plans, roles, suspension. On a throwaway account, so the rest of the run is unaffected.
  const subjectEmail = `smoke.subject.${stamp}@example.com`;
  r = await call('POST', '/auth/register', {
    body: { email: subjectEmail, password, displayName: 'Smoke Subject' },
  });
  const subjectRefresh = r.data?.refreshToken;
  r = await call('GET', `/admin/users?q=${encodeURIComponent(subjectEmail)}`, { token: ADM });
  const subjectId = r.data?.items?.[0]?.id;
  check(
    'find a user',
    r.status === 200 && r.data.total === 1 && !!subjectId,
    `total=${r.data?.total}`,
  );
  r = await call('POST', `/admin/users/${subjectId}/entitlements`, {
    token: ADM,
    body: { tier: 'PRO', expiresAt: null },
  });
  const grantId = r.data?.entitlements?.[0]?.id;
  check(
    'give them PRO',
    r.status === 201 && r.data.tier === 'PRO',
    `status ${r.status} tier=${r.data?.tier}`,
  );
  r = await call('DELETE', `/admin/users/${subjectId}/entitlements/${grantId}`, { token: ADM });
  check('and take it back', r.status === 200 && r.data.tier === 'FREE', `tier=${r.data?.tier}`);
  r = await call('PUT', `/admin/users/${subjectId}/role`, {
    token: ADM,
    body: { role: 'CREATOR' },
  });
  check('make them a creator', r.status === 200 && r.data.role === 'CREATOR', `status ${r.status}`);
  r = await call('POST', '/auth/refresh', { body: { refreshToken: subjectRefresh } });
  check(
    'which signs them out, so their next session carries the role',
    r.status === 401,
    `status ${r.status}`,
  );
  r = await call('PUT', `/admin/users/${subjectId}/active`, {
    token: ADM,
    body: { isActive: false },
  });
  check('suspend them', r.status === 200 && r.data.isActive === false, `status ${r.status}`);
  r = await call('POST', '/auth/login', { body: { email: subjectEmail, password } });
  check('and they cannot sign in', r.status === 401, `status ${r.status}`);
  r = await call('PUT', `/admin/users/${subjectId}/active`, {
    token: ADM,
    body: { isActive: true },
  });
  r = await call('POST', '/auth/login', { body: { email: subjectEmail, password } });
  check('until reactivated', r.status === 200, `status ${r.status}`);
  r = await call('GET', '/me', { token: ADM });
  r = await call('PUT', `/admin/users/${r.data.id}/role`, { token: ADM, body: { role: 'USER' } });
  check('an admin cannot remove their own admin role', r.status === 400, `status ${r.status}`);

  r = await call('GET', '/admin/academies', { token: ADM });
  check(
    'every academy is listed',
    r.status === 200 && r.data.some((a) => a.id === AID),
    `status ${r.status}`,
  );
  r = await call('GET', '/admin/audit?action=technique', { token: ADM });
  check(
    'the audit log shows what was done',
    r.status === 200 &&
      r.data.items.some((e) => e.action === 'technique.create' && e.subject === `technique:${tid}`),
    `status ${r.status}`,
  );

  // Clean up what the app would otherwise show.
  await call('DELETE', `/admin/drills/${drillId}`, { token: ADM });
  r = await call('DELETE', `/admin/programs/${progId}`, { token: ADM });
  check('delete the program', r.status === 204, `status ${r.status}`);
  r = await call('DELETE', `/admin/techniques/${tid}`, { token: ADM });
  check('delete the technique', r.status === 204, `status ${r.status}`);
  r = await call('GET', `/techniques/${tslug}`);
  check('and the app no longer shows it', r.status === 404, `status ${r.status}`);
}

section('password reset');
{
  // The local stack's API sends email to Mailpit; its API is how this run reads the code.
  const MAILPIT = (process.env.SMOKE_MAILPIT_URL ?? 'http://127.0.0.1:8025').replace(/\/$/, '');
  const inbox = await fetch(`${MAILPIT}/api/v1/messages`).catch(() => null);
  const resetEmail = `smoke.reset.${stamp}@example.com`;
  r = await call('POST', '/auth/password/forgot', {
    body: { email: `nobody.${stamp}@example.com` },
  });
  check(
    'asking for an unknown address looks the same as a known one',
    r.status === 204,
    `status ${r.status}`,
  );
  if (!inbox?.ok) {
    skip('the reset flow', `no Mailpit at ${MAILPIT} to read the emailed code from`);
  } else {
    r = await call('POST', '/auth/register', {
      body: { email: resetEmail, password, displayName: 'Smoke Reset' },
    });
    const oldRefresh = r.data?.refreshToken;
    r = await call('POST', '/auth/password/forgot', { body: { email: resetEmail, locale: 'pt' } });
    check('ask for a reset code', r.status === 204, `status ${r.status}`);
    let message = null;
    for (let i = 0; i < 20 && !message; i++) {
      const list = await (
        await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${resetEmail}`)}`)
      ).json();
      message = list.messages?.[0] ?? null;
      if (!message) await new Promise((done) => setTimeout(done, 250));
    }
    const code = message?.Subject?.match(/\d{6}/)?.[0];
    check(
      'the code arrives by email, in the language asked for',
      !!code && /código/.test(message.Subject),
      message?.Subject,
    );
    const newPassword = 'Smoke-reset-2';
    r = await call('POST', '/auth/password/reset', {
      body: {
        email: resetEmail,
        code: code === '000000' ? '111111' : '000000',
        password: newPassword,
      },
    });
    check('a wrong code is refused', r.status === 400, `status ${r.status}`);
    r = await call('POST', '/auth/password/reset', {
      body: { email: resetEmail, code, password: 'short' },
    });
    check('a weak new password is refused', r.status === 400, `status ${r.status}`);
    r = await call('POST', '/auth/password/reset', {
      body: { email: resetEmail, code, password: newPassword },
    });
    check(
      'the right code sets the new password and signs in',
      r.status === 200 && !!r.data?.accessToken,
      `status ${r.status}`,
    );
    r = await call('POST', '/auth/password/reset', {
      body: { email: resetEmail, code, password: newPassword },
    });
    check('the code works only once', r.status === 400, `status ${r.status}`);
    r = await call('POST', '/auth/login', { body: { email: resetEmail, password } });
    check('the old password no longer works', r.status === 401, `status ${r.status}`);
    // (The reset itself signed in with the new password; a sixth sign-in here would hit the
    // per-address limit of five every fifteen minutes.)
    r = await call('POST', '/auth/refresh', { body: { refreshToken: oldRefresh } });
    check('and the sessions from before are ended', r.status === 401, `status ${r.status}`);
  }
}

section('billing and privacy');
r = await call('GET', '/billing/offerings', { token: AT });
check('offerings load', r.status === 200, `status ${r.status}`);
r = await call('POST', '/billing/webhooks/revenuecat', { body: { event: { type: 'TEST' } } });
check('an unsigned webhook is refused', r.status === 401 || r.status === 403, `status ${r.status}`);
r = await call('GET', '/me/export', { token: AT });
check('an account can export its data', r.status === 200, `status ${r.status}`);

console.log(
  `\n${failed === 0 ? 'PASS' : 'FAIL'}  ${passed} passed, ${failed} failed${skipped ? `, ${skipped} skipped` : ''}`,
);
process.exit(failed === 0 ? 0 : 1);
