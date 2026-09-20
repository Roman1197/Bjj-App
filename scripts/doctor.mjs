/**
 * Works out why the stack is not running, and says what to do about it:
 *
 *   pnpm doctor          (or: node scripts/doctor.mjs — it needs nothing installed)
 *
 * Only Node builtins, so it runs on a fresh clone with no `pnpm install`, on macOS, Linux and
 * Windows alike. It changes nothing: every check is a read, and the fixes are printed for you
 * to run. `--verbose` adds the raw command output.
 */
import { spawnSync } from 'node:child_process';
import { createConnection } from 'node:net';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const REPO = dirname(dirname(fileURLToPath(import.meta.url)));
const COMPOSE = ['compose', '-f', join(REPO, 'infra', 'docker-compose.yml')];
const VERBOSE = process.argv.includes('--verbose');
const SERVICES = ['bjj-postgres', 'bjj-redis', 'bjj-api'];

/**
 * Problems carry a rank, because a stack in trouble reports the same trouble several times: a
 * port conflict stops Postgres, which crash-loops the API, which fails the health check. ROOT
 * is what to fix; the rest is what that looks like from further away.
 */
const ROOT = 0;
const BROKEN = 1;
const SYMPTOM = 2;
const problems = [];
const notes = [];
function problem(rank, what, fix) {
  problems.push({ rank, what, fix });
}

/**
 * spawnSync rather than execFileSync: `docker logs` writes a container's stderr to its own
 * stderr, and the line that names the failure (Prisma's P1001, say) is usually in there. Both
 * streams always come back.
 */
function run(cmd, args, { cwd = REPO } = {}) {
  const result = spawnSync(cmd, args, { cwd, encoding: 'utf8' });
  const out = String(result.stdout ?? '').trim();
  const err = String(result.stderr ?? result.error?.message ?? '').trim();
  return { ok: result.error === undefined && result.status === 0, out, err };
}

function row(label, value, verdict = '') {
  console.log(`  ${label.padEnd(22)} ${String(value).padEnd(34)} ${verdict}`);
}

/** Something listening on a port at all — ours or not. */
function portInUse(port) {
  return new Promise((resolve) => {
    const socket = createConnection({ host: '127.0.0.1', port });
    const done = (answer) => {
      socket.destroy();
      resolve(answer);
    };
    socket.setTimeout(1200);
    socket.once('connect', () => done(true));
    socket.once('timeout', () => done(false));
    socket.once('error', () => done(false));
  });
}

async function get(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    return { status: res.status, body: await res.text() };
  } catch (error) {
    return { status: 0, body: String(error) };
  }
}

/** The line in a container's log that actually says what went wrong. */
function explainLogs(name, logs) {
  const text = logs.toLowerCase();
  if (text.includes('p1001') || text.includes("can't reach database server")) {
    return {
      rank: SYMPTOM,
      what: `${name} cannot reach Postgres (Prisma P1001)`,
      fix: 'Usually because bjj-postgres is not up. Bring the whole stack up together: pnpm stack:up',
    };
  }
  if (text.includes('eaddrinuse')) {
    return {
      rank: ROOT,
      what: `${name} found its port already taken (EADDRINUSE)`,
      fix: 'Something else on your machine is on that port. Stop it, or change the host side of the port mapping in infra/docker-compose.yml',
    };
  }
  if (text.includes('no space left on device')) {
    return {
      rank: ROOT,
      what: `${name} ran out of disk`,
      fix: 'Reclaim Docker space: docker system prune -a --volumes  (this deletes unused images and volumes — it will drop the seeded database too)',
    };
  }
  if (text.includes('jwt_secret')) {
    return {
      rank: ROOT,
      what: `${name} is missing JWT_SECRET`,
      fix: 'compose sets a local default, so this means it was started outside compose. Use: pnpm stack:up',
    };
  }
  if (text.includes('exec format error') || text.includes('cannot execute binary file')) {
    return {
      rank: ROOT,
      what: `${name} has binaries built for the wrong platform`,
      fix: 'Host node_modules leaked into the image. Rebuild from a clean context: docker compose -f infra/docker-compose.yml build --no-cache api',
    };
  }
  if (text.includes('migration') && text.includes('failed')) {
    return {
      rank: ROOT,
      what: 'A migration failed, so the API never started',
      fix: 'Read it with: docker logs bjj-migrate. If the database is half-migrated, reset it: pnpm stack:reset && pnpm stack:up',
    };
  }
  return null;
}

console.log('\nBJJ stack doctor\n');

// ── the toolchain ────────────────────────────────────────────────────────────────────────────
const node = process.versions.node;
const nodeMajor = Number(node.split('.')[0]);
row('Node', `v${node}`, nodeMajor >= 22 ? 'ok' : 'too old — needs 22+');
if (nodeMajor < 22)
  problem(
    ROOT,
    'Node is older than 22',
    'Install Node 22 or newer (nodejs.org, or nvm install 22)',
  );

const docker = run('docker', ['--version']);
row(
  'Docker CLI',
  docker.ok ? docker.out.replace('Docker version ', '') : 'not found',
  docker.ok ? 'ok' : 'MISSING',
);
if (!docker.ok) {
  problem(
    ROOT,
    'The docker command is not on your PATH',
    'Install Docker Desktop from docker.com/products/docker-desktop, then reopen your terminal',
  );
}

let daemonUp = false;
if (docker.ok) {
  const info = run('docker', ['info', '--format', '{{.ServerVersion}}']);
  daemonUp = info.ok;
  row('Docker engine', daemonUp ? info.out : 'not reachable', daemonUp ? 'ok' : 'NOT RUNNING');
  if (!daemonUp) {
    problem(
      ROOT,
      'Docker Desktop is installed but not running',
      'Start Docker Desktop and wait for the whale icon to stop animating, then run pnpm doctor again',
    );
    if (VERBOSE) console.log(`\n${info.err}\n`);
  }
}

// ── the checkout ─────────────────────────────────────────────────────────────────────────────
const head = run('git', ['rev-parse', '--short', 'HEAD']);
const branch = run('git', ['rev-parse', '--abbrev-ref', 'HEAD']);
row('Checkout', head.ok ? `${head.out} on ${branch.out}` : 'unknown — is git on your PATH?');

const behind = run('git', ['rev-list', '--count', 'HEAD..@{upstream}']);
if (behind.ok && Number(behind.out) > 0) {
  row('Up to date', `${behind.out} commit(s) behind`, 'BEHIND');
  problem(
    BROKEN,
    `Your checkout is ${behind.out} commit(s) behind the branch`,
    'git pull && pnpm stack:up — several fixes to the Docker setup only exist upstream',
  );
} else if (behind.ok) {
  row('Up to date', 'yes', 'ok');
} else {
  notes.push('Could not compare against the remote — run `git fetch` if you expect to be behind.');
}

const composeFile = join(REPO, 'infra', 'docker-compose.yml');
row(
  'Compose file',
  existsSync(composeFile) ? 'found' : 'missing',
  existsSync(composeFile) ? 'ok' : 'MISSING',
);
if (!existsSync(composeFile)) {
  problem(
    ROOT,
    'infra/docker-compose.yml is missing',
    'Run pnpm doctor from inside the repository, on the project branch',
  );
}

if (!daemonUp) {
  report();
} else {
  // ── the ports ──────────────────────────────────────────────────────────────────────────────
  // Checked before the containers: a port held by something else is the REASON a container is
  // down, and saying that beats telling you to go and read its logs.
  console.log('\nPorts');
  const blocked = new Set();
  for (const [port, owner] of [
    [3000, 'bjj-api'],
    [5432, 'bjj-postgres'],
    [6379, 'bjj-redis'],
  ]) {
    const inUse = await portInUse(port);
    const published = run('docker', [
      'ps',
      '--filter',
      `publish=${port}`,
      '--format',
      '{{.Names}}',
    ]);
    if (inUse && published.out.includes(owner)) {
      row(String(port), `${owner} has it`, 'ok');
    } else if (inUse) {
      row(String(port), 'in use by something else', 'CONFLICT');
      blocked.add(owner);
      problem(
        ROOT,
        `Port ${port} is held by another program, so ${owner} cannot start`,
        port === 5432
          ? 'A Postgres installed directly on your machine is the usual culprit — stop that service. Or map it elsewhere: change 5432:5432 to 5433:5432 in infra/docker-compose.yml'
          : `Stop whatever is on ${port}, or change the host side of that mapping in infra/docker-compose.yml`,
      );
    } else {
      row(String(port), 'nothing listening');
    }
  }

  // ── the containers ─────────────────────────────────────────────────────────────────────────
  console.log('\nContainers');
  const ps = run('docker', [
    ...COMPOSE,
    'ps',
    '-a',
    '--format',
    '{{.Name}}\t{{.State}}\t{{.Status}}',
  ]);
  const states = new Map();
  for (const line of ps.out.split('\n').filter(Boolean)) {
    const [name, state, status] = line.split('\t');
    states.set(name, { state, status });
  }

  if (states.size === 0) {
    row('(none)', 'the stack has never been started', 'NOT STARTED');
    problem(ROOT, 'No containers exist for this project', 'Start it: pnpm stack:up');
  }

  for (const name of SERVICES) {
    const found = states.get(name);
    if (!found) {
      row(name, 'does not exist', 'MISSING');
      continue;
    }
    const healthy = /healthy/.test(found.status);
    const running = found.state === 'running';
    row(
      name,
      found.status,
      running ? (healthy || name === 'bjj-api' ? 'ok' : 'starting') : 'NOT RUNNING',
    );

    if (!running || /Restarting/.test(found.status)) {
      const logs = run('docker', ['logs', '--tail', '40', name]);
      const explained = explainLogs(name, `${logs.out}\n${logs.err}`);
      if (blocked.has(name)) {
        // The port conflict above already says why, and says it better.
      } else if (explained) {
        problem(explained.rank, explained.what, explained.fix);
      } else if (/Exited \(0\)/.test(found.status)) {
        // A clean exit means it was stopped, not that it broke.
        problem(ROOT, `${name} is stopped`, 'Bring the stack back up: pnpm stack:up');
      } else {
        problem(
          BROKEN,
          `${name} is not running (${found.status})`,
          `Read why: docker logs --tail 50 ${name}`,
        );
      }
      if (VERBOSE) console.log(`\n--- ${name} logs ---\n${logs.out}\n${logs.err}\n`);
    }
  }

  const migrate = states.get('bjj-migrate');
  if (migrate && /Exited \((?!0\))/.test(migrate.status)) {
    problem(
      ROOT,
      'The migration job failed, so the API was never allowed to start',
      'Read it: docker logs bjj-migrate',
    );
  }

  // ── the API itself ─────────────────────────────────────────────────────────────────────────
  console.log('\nAPI');
  const health = await get('http://localhost:3000/v1/health');
  row(
    '/v1/health',
    health.status === 200 ? health.body : `unreachable`,
    health.status === 200 ? 'ok' : 'FAIL',
  );
  if (health.status === 200) {
    const ready = await get('http://localhost:3000/v1/health/ready');
    row(
      '/v1/health/ready',
      ready.body,
      /"database":true.*"redis":true/.test(ready.body) ? 'ok' : 'DEGRADED',
    );
    if (!/"database":true/.test(ready.body))
      problem(
        SYMPTOM,
        'The API is up but cannot reach Postgres',
        'pnpm stack:up, and check docker logs bjj-postgres',
      );
    if (!/"redis":true/.test(ready.body))
      problem(
        SYMPTOM,
        'The API is up but cannot reach Redis',
        'pnpm stack:up, and check docker logs bjj-redis',
      );
  } else if (problems.length === 0) {
    problem(
      ROOT,
      'Nothing answers on http://localhost:3000, yet every container looks fine',
      'Check the port mapping: docker port bjj-api. On Windows, also confirm Docker Desktop is using the WSL2 backend',
    );
  }

  report();
}

function report() {
  console.log('');
  if (problems.length === 0) {
    console.log('Everything checks out. The stack is up — try: pnpm smoke\n');
    process.exit(0);
  }

  console.log(
    `${problems.length} thing${problems.length > 1 ? 's' : ''} to fix, most important first:\n`,
  );
  problems.sort((a, b) => a.rank - b.rank);
  problems.forEach(({ what, fix }, i) => {
    console.log(`  ${i + 1}. ${what}`);
    console.log(`     → ${fix}\n`);
  });
  for (const note of notes) console.log(`  note: ${note}`);
  console.log('Still stuck? Run `pnpm doctor --verbose` and send the output.\n');
  process.exit(1);
}
