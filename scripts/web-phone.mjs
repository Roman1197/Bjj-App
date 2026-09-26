#!/usr/bin/env node
/**
 * Serves the browser build to a phone on the same wifi.
 *
 * `pnpm phone` loads the app into Expo Go over Metro; this serves the same screens to the
 * phone's browser instead. Two things differ, and both are silent failures if missed:
 *
 *   - The phone's browser sends an Origin of http://<lan-ip>:8081 — not localhost — and the
 *     API refuses any origin it was not given. CORS_ORIGINS is read into the api container's
 *     environment at creation, so the container is recreated rather than restarted.
 *   - On the phone, `localhost` is the phone. The API address is therefore pinned to the LAN
 *     IP explicitly instead of being inferred, so there is nothing left to guess wrong.
 */
import { spawn, spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pickLanAddress } from './dev-phone.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const WEB_PORT = 8081;
const API_PORT = 3000;

const override = process.env.LAN_IP;
const found = override ? { name: 'LAN_IP', ip: override } : pickLanAddress();

if (!found) {
  console.error(
    'Could not find a LAN address for this machine.\n' +
      'Connect to wifi, or set it yourself:  LAN_IP=192.168.x.x pnpm web:phone',
  );
  process.exit(1);
}

// localhost stays allowed so the same API container still serves the browser on this machine.
const origins = [
  `http://localhost:${WEB_PORT}`,
  `http://127.0.0.1:${WEB_PORT}`,
  `http://${found.ip}:${WEB_PORT}`,
].join(',');

console.log(`\n  Serving the web app on ${found.ip}  (interface: ${found.name})`);
console.log(`  Phone  http://${found.ip}:${WEB_PORT}   <- open this in the phone's browser`);
console.log(`  API    http://${found.ip}:${API_PORT}/v1`);
console.log('  Your phone must be on the same wifi as this machine.\n');

// `up` and not `restart`: a restart reuses the container's existing environment, so a changed
// CORS_ORIGINS would be silently ignored and every request from the phone would still fail.
const up = spawnSync(
  'docker',
  ['compose', '-f', 'infra/docker-compose.yml', 'up', '-d', '--build', 'api'],
  { cwd: repoRoot, stdio: 'inherit', env: { ...process.env, CORS_ORIGINS: origins } },
);

if (up.status !== 0) {
  console.error('\nCould not start the API. Is Docker running?');
  process.exit(up.status ?? 1);
}

// --clear costs a slower first start and buys the one thing this script exists for. The API
// address is inlined into the bundle at build time and Metro caches that transform, so after a
// change of wifi a warm cache serves the phone the previous network's IP — which fails as an
// empty screen, not an error.
const child = spawn(
  'pnpm',
  ['--filter', '@bjj/mobile', 'exec', 'expo', 'start', '--web', '--clear'],
  {
    cwd: repoRoot,
    stdio: 'inherit',
    env: {
      ...process.env,
      // Wins over hostUri in resolveBaseUrl, so the phone never falls back to its own localhost.
      EXPO_PUBLIC_API_URL: `http://${found.ip}:${API_PORT}/v1`,
    },
  },
);

child.on('exit', (code) => process.exit(code ?? 0));
