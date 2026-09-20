import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isWsl, lanCandidates, overrideHint, pickLanAddress } from './dev-phone.mjs';

/** Shorthand for the shape os.networkInterfaces() returns. */
const ipv4 = (address, internal = false) => [{ address, family: 'IPv4', internal }];

describe('pickLanAddress', () => {
  it('prefers home wifi over the other private ranges', () => {
    const picked = pickLanAddress({
      'Ethernet 2': ipv4('172.20.1.5'),
      'Corp VLAN': ipv4('10.0.0.8'),
      'Wi-Fi': ipv4('192.168.1.42'),
    });
    assert.deepEqual(picked, { name: 'Wi-Fi', ip: '192.168.1.42' });
  });

  it('falls back to 10.x when there is no 192.168', () => {
    const picked = pickLanAddress({ 'Wi-Fi': ipv4('10.0.0.8') });
    assert.deepEqual(picked, { name: 'Wi-Fi', ip: '10.0.0.8' });
  });

  it('skips loopback and IPv6, and reports nothing when there is nothing', () => {
    assert.equal(pickLanAddress({ lo: ipv4('127.0.0.1', true) }), null);
    assert.equal(pickLanAddress({ 'Wi-Fi': [{ address: 'fe80::1', family: 'IPv6' }] }), null);
    assert.equal(pickLanAddress({}), null);
  });

  // The headline bug: VirtualBox and VMware hand out 192.168.x, the very range searched first,
  // so before this they outranked the real wifi and the phone was told to use a VM-host-only
  // address that silently times out.
  it('does not let a VirtualBox host-only adapter outrank the real wifi', () => {
    const picked = pickLanAddress({
      'VirtualBox Host-Only Network': ipv4('192.168.56.1'),
      'Wi-Fi': ipv4('192.168.1.42'),
    });
    assert.deepEqual(picked, { name: 'Wi-Fi', ip: '192.168.1.42' });
  });

  it('rejects the virtual adapters even when they are the only thing on offer', () => {
    for (const name of [
      'VirtualBox Host-Only Network',
      'VMware Network Adapter VMnet8',
      'vEthernet (WSL)',
      'vEthernet (Default Switch)',
      'Hyper-V Virtual Ethernet Adapter',
      'Tailscale',
      'ZeroTier One [abc123]',
      'docker0',
      'br-1a2b3c',
      'utun3',
      'wg0',
    ]) {
      assert.equal(pickLanAddress({ [name]: ipv4('192.168.56.1') }), null, `${name} leaked`);
    }
  });

  // A bare /^lo/ matched this too, which knocked out a real wired adapter on Windows.
  it('treats "Local Area Connection" as a real adapter, not as loopback', () => {
    const picked = pickLanAddress({ 'Local Area Connection': ipv4('192.168.1.42') });
    assert.deepEqual(picked, { name: 'Local Area Connection', ip: '192.168.1.42' });
  });

  it('ignores addresses that are never reachable whatever carries them', () => {
    // A failed DHCP lease, and Tailscale's carrier-grade NAT range.
    assert.equal(pickLanAddress({ 'Wi-Fi': ipv4('169.254.10.1') }), null);
    assert.equal(pickLanAddress({ Ethernet: ipv4('100.101.102.103') }), null);
    // 100.128+ is ordinary public space and must survive the CGNAT filter.
    assert.deepEqual(pickLanAddress({ Ethernet: ipv4('100.128.0.1') }), {
      name: 'Ethernet',
      ip: '100.128.0.1',
    });
  });
});

describe('lanCandidates', () => {
  it('keeps the runners-up so a wrong pick can be corrected', () => {
    const candidates = lanCandidates({
      Ethernet: ipv4('10.0.0.8'),
      'Wi-Fi': ipv4('192.168.1.42'),
      'VirtualBox Host-Only Network': ipv4('192.168.56.1'),
    });
    assert.deepEqual(candidates, [
      { name: 'Wi-Fi', ip: '192.168.1.42' },
      { name: 'Ethernet', ip: '10.0.0.8' },
    ]);
  });
});

describe('isWsl', () => {
  it('spots WSL from its environment, and stays out of the way elsewhere', () => {
    assert.equal(isWsl('linux', { WSL_DISTRO_NAME: 'Ubuntu' }), true);
    assert.equal(isWsl('linux', { WSL_INTEROP: '/run/WSL/8_interop' }), true);
    assert.equal(isWsl('win32', { WSL_DISTRO_NAME: 'Ubuntu' }), false);
    assert.equal(isWsl('darwin', {}), false);
  });
});

describe('overrideHint', () => {
  it('gives Windows syntax that actually runs in PowerShell', () => {
    assert.equal(overrideHint('win32'), '$env:LAN_IP="192.168.x.x"; pnpm phone');
    assert.equal(overrideHint('darwin'), 'LAN_IP=192.168.x.x pnpm phone');
  });
});
