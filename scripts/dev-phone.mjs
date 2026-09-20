#!/usr/bin/env node
/**
 * Starts the whole stack plus Metro, supplying the one thing compose cannot work out for
 * itself: this machine's LAN address. Expo advertises that address to the phone, and a phone
 * cannot route to a container's IP, so it has to come from the host.
 */
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** Private IPv4 ranges, home-wifi first. */
const PRIVATE = [/^192\.168\./, /^10\./, /^172\.(1[6-9]|2\d|3[01])\./];

/**
 * Interface names a phone can never reach, however reachable they look from the host.
 *
 * Anchored, and deliberately so: a bare /^lo/ also swallows Windows' "Local Area Connection",
 * which is a real wired adapter. Loopback is `lo`, `lo0`, `lo1` — nothing else.
 */
const UNREACHABLE_NAME = [
  /^lo\d*$/i,
  /^docker/i,
  /^br-/i,
  /^veth/i,
  /^bridge\d*$/i,
  /^(utun|tun|tap)\d*$/i,
  /^awdl\d*$/i,
  /^llw\d*$/i,
  /^anpi\d*$/i,
  /^wg\d*$/i,
  /^zt/i,
  /^ppp\d*$/i,
  /^ipsec\d*$/i,
  /^vboxnet\d*$/i,
];

/**
 * Windows names its adapters in prose — "VirtualBox Host-Only Network", "VMware Network
 * Adapter VMnet8", "vEthernet (WSL)" — so the anchors above miss them. They matter more than
 * they look: VirtualBox and VMware hand out 192.168.x addresses, and 192.168 is the FIRST
 * range we search, so a virtual adapter outranks the real wifi and the phone gets sent to an
 * address that exists only inside a VM host.
 */
const UNREACHABLE_SUBSTRING =
  /(virtual|host-only|vmnet|hyper-v|wsl|loopback|tailscale|zerotier|vpn|tunnel|bluetooth|default switch)/i;

/**
 * Addresses that are never a LAN address, whatever interface carries them: 169.254 is what a
 * failed DHCP lease leaves behind, and 100.64/10 is carrier-grade NAT, which is what an
 * overlay VPN such as Tailscale hands out.
 */
const NOT_A_LAN_ADDRESS = [/^169\.254\./, /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./];

function isReachableName(name) {
  if (UNREACHABLE_SUBSTRING.test(name)) return false;
  return !UNREACHABLE_NAME.some((pattern) => pattern.test(name));
}

/**
 * Every address the phone stands a chance of reaching, best first. `pickLanAddress` takes the
 * head of this; `pnpm phone` prints the tail, so a wrong pick is something you can see and
 * correct rather than a mystery to debug on the phone.
 */
export function lanCandidates(interfaces = networkInterfaces()) {
  const candidates = [];
  for (const [name, addresses] of Object.entries(interfaces)) {
    if (!isReachableName(name)) continue;
    for (const address of addresses ?? []) {
      if (address.family !== 'IPv4' || address.internal) continue;
      if (NOT_A_LAN_ADDRESS.some((pattern) => pattern.test(address.address))) continue;
      candidates.push({ name, ip: address.address });
    }
  }

  // Ranking the whole list beats find()-in-a-loop: it keeps the same "home wifi first" order
  // and leaves us the runners-up to offer.
  return candidates
    .map((candidate) => {
      const rank = PRIVATE.findIndex((pattern) => pattern.test(candidate.ip));
      return { candidate, rank: rank === -1 ? PRIVATE.length : rank };
    })
    .sort((a, b) => a.rank - b.rank)
    .map(({ candidate }) => candidate);
}

export function pickLanAddress(interfaces = networkInterfaces()) {
  return lanCandidates(interfaces)[0] ?? null;
}

/**
 * WSL2 puts the distro behind its own NAT, so the address found in here is one only Windows
 * can reach. Windows 11's mirrored networking mode lifts that, which is why this warns rather
 * than refusing.
 */
export function isWsl(platform = process.platform, env = process.env) {
  if (platform !== 'linux') return false;
  if (env.WSL_DISTRO_NAME || env.WSL_INTEROP) return true;
  try {
    return /microsoft|wsl/i.test(readFileSync('/proc/version', 'utf8'));
  } catch {
    return false;
  }
}

/** `LAN_IP=1.2.3.4 pnpm phone` is not a thing in PowerShell, and Windows is where this bites. */
export function overrideHint(platform = process.platform) {
  return platform === 'win32'
    ? '$env:LAN_IP="192.168.x.x"; pnpm phone'
    : 'LAN_IP=192.168.x.x pnpm phone';
}

// Importable for tests; only run when invoked directly.
if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  const override = process.env.LAN_IP;
  const candidates = override ? [] : lanCandidates();
  const found = override ? { name: 'LAN_IP', ip: override } : (candidates[0] ?? null);

  if (!found) {
    console.error(
      'Could not find a LAN address for this machine.\n' +
        `Connect to wifi, or set it yourself:  ${overrideHint()}`,
    );
    process.exit(1);
  }

  if (!override && isWsl()) {
    console.warn(
      '\n  WARNING: this is WSL, which sits behind its own NAT.\n' +
        `  Unless you are on Windows 11 mirrored networking, your phone cannot reach ${found.ip}.\n` +
        '  Run "pnpm phone" from PowerShell instead — Docker Desktop publishes the ports to Windows.',
    );
  }

  console.log(`\n  Serving to your phone on ${found.ip}  (interface: ${found.name})`);
  console.log(`  API    http://${found.ip}:3000/v1`);
  console.log(`  Metro  exp://${found.ip}:8081   <- scan the QR with Expo Go`);
  console.log('  Your phone must be on the same wifi as this machine.');
  console.log(`  Test it from the phone's browser first:  http://${found.ip}:3000/v1/health\n`);

  if (candidates.length > 1) {
    const others = candidates
      .slice(1)
      .map((c) => `${c.ip} (${c.name})`)
      .join(', ');
    console.log(`  Wrong address? Also found: ${others}`);
    console.log(`  Choose one with:  ${overrideHint()}\n`);
  }

  const child = spawn(
    'docker',
    ['compose', '-f', 'infra/docker-compose.yml', '--profile', 'phone', 'up', '--build'],
    { cwd: repoRoot, stdio: 'inherit', env: { ...process.env, LAN_IP: found.ip } },
  );
  child.on('exit', (code) => process.exit(code ?? 0));
}
