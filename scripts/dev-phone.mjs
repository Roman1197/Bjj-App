#!/usr/bin/env node
/**
 * Starts the whole stack plus Metro, supplying the one thing compose cannot work out for
 * itself: this machine's LAN address. Expo advertises that address to the phone, and a phone
 * cannot route to a container's IP, so it has to come from the host.
 */
import { spawn } from 'node:child_process';
import { networkInterfaces } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** Private IPv4 ranges, home-wifi first. */
const PRIVATE = [/^192\.168\./, /^10\./, /^172\.(1[6-9]|2\d|3[01])\./];

/** Interfaces a phone can never reach, however reachable they look from the host. */
const UNREACHABLE = /^(docker|br-|veth|lo|utun|tun|tap|awdl|llw|bridge)/i;

export function pickLanAddress(interfaces = networkInterfaces()) {
  const candidates = [];
  for (const [name, addresses] of Object.entries(interfaces)) {
    if (UNREACHABLE.test(name)) continue;
    for (const address of addresses ?? []) {
      if (address.family !== 'IPv4' || address.internal) continue;
      candidates.push({ name, ip: address.address });
    }
  }

  for (const pattern of PRIVATE) {
    const match = candidates.find((c) => pattern.test(c.ip));
    if (match) return match;
  }
  return candidates[0] ?? null;
}

// Importable for tests; only run when invoked directly.
if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  const override = process.env.LAN_IP;
  const found = override ? { name: 'LAN_IP', ip: override } : pickLanAddress();

  if (!found) {
    console.error(
      'Could not find a LAN address for this machine.\n' +
        'Connect to wifi, or set it yourself:  LAN_IP=192.168.x.x pnpm phone',
    );
    process.exit(1);
  }

  console.log(`\n  Serving to your phone on ${found.ip}  (interface: ${found.name})`);
  console.log(`  API    http://${found.ip}:3000/v1`);
  console.log(`  Metro  exp://${found.ip}:8081   <- scan the QR with Expo Go`);
  console.log('  Your phone must be on the same wifi as this machine.\n');

  const child = spawn(
    'docker',
    ['compose', '-f', 'infra/docker-compose.yml', '--profile', 'phone', 'up', '--build'],
    { cwd: repoRoot, stdio: 'inherit', env: { ...process.env, LAN_IP: found.ip } },
  );
  child.on('exit', (code) => process.exit(code ?? 0));
}
