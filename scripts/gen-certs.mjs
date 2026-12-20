#!/usr/bin/env node
/**
 * Generate a browser-trusted HTTPS certificate for local development of the
 * Huduma Centre Bilingual 3D NLP Kiosk using `mkcert`.
 *
 * Why mkcert?
 *   A self-signed certificate (openssl `x509 -signkey key.pem`) makes Chrome /
 *   Edge show "Your connection is not private" because the certificate is its
 *   own issuer and no browser trusts it. mkcert instead creates a local root
 *   CA, installs it in the operating system's trust store, and signs a leaf
 *   certificate for localhost with that CA. Browsers then treat
 *   https://localhost:3000 as a genuine, trusted HTTPS connection, so the
 *   microphone and Web Speech API work without any warning or flag.
 *
 * Usage:
 *   npm run certs
 *
 * Environment variables:
 *   MKCERT_PATH  - full path to mkcert.exe (if it is not on PATH)
 *   CERT_HOSTS   - extra comma-separated hostnames / IPs to add to the
 *                  certificate, e.g. "192.168.1.20,huduma.local"
 *   HTTPS_CERT   - output certificate path (default: certs/cert.pem)
 *   HTTPS_KEY    - output private key path   (default: certs/key.pem)
 *
 * The generated files live in ./certs, which is git-ignored. Never commit
 * certificates or private keys.
 */

import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const outDir = path.dirname(path.resolve(rootDir, process.env.HTTPS_CERT || 'certs/cert.pem'));
const certPath = path.resolve(rootDir, process.env.HTTPS_CERT || 'certs/cert.pem');
const keyPath = path.resolve(rootDir, process.env.HTTPS_KEY || 'certs/key.pem');

/**
 * The hosts the certificate is valid for.
 *
 * `localhost` and `127.0.0.1` are what the kiosk is opened with by default.
 * `::1` covers IPv6 localhost, `*.localhost` covers sub-domains that resolve
 * to loopback per RFC 6761, and the machine's LAN address is included so a
 * kiosk tablet on the same network can also use a trusted HTTPS origin.
 */
function buildHosts() {
  const hosts = [
    'localhost',
    '127.0.0.1',
    '::1',
    '*.localhost',
    os.hostname(),
    `${os.hostname()}.local`,
  ];

  // Advertise the LAN IPv4 address (if any) so mobile / kiosk devices on the
  // same network can reach the dev server over trusted HTTPS.
  for (const addresses of Object.values(os.networkInterfaces())) {
    for (const addr of addresses || []) {
      if (addr.family === 'IPv4' && !addr.internal) {
        hosts.push(addr.address);
      }
    }
  }

  const extra = (process.env.CERT_HOSTS || '')
    .split(',')
    .map((h) => h.trim())
    .filter(Boolean);

  return [...new Set([...hosts, ...extra])];
}

function findMkcert() {
  const candidates = [];
  if (process.env.MKCERT_PATH) {
    candidates.push(process.env.MKCERT_PATH);
  }
  // Allow `MKCERT_PATH` to point either at the executable or its directory.
  if (process.env.MKCERT_PATH && fs.existsSync(process.env.MKCERT_PATH) && fs.statSync(process.env.MKCERT_PATH).isDirectory()) {
    candidates.push(path.join(process.env.MKCERT_PATH, process.platform === 'win32' ? 'mkcert.exe' : 'mkcert'));
  }
  candidates.push(process.platform === 'win32' ? 'mkcert.exe' : 'mkcert', 'mkcert');

  for (const candidate of candidates) {
    const result = spawnSync(candidate, ['-version'], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']});
    if (result.status === 0) {
      return candidate;
    }
    // The PATH-based names may throw ENOENT; only surface a useful error when
    // nothing else worked.
    if (result.error && result.error.code === 'ENOENT') {
      continue;
    }
  }
  return null;
}

function printInstallHelp() {
  console.error('');
  console.error('mkcert was not found. Install it, then re-run `npm run certs`.');
  console.error('');
  console.error('Windows (recommended):');
  console.error('  winget install --id FiloSottile.mkcert --exact --accept-source-agreements --accept-package-agreements');
  console.error('  # then open a new terminal so PATH is refreshed');
  console.error('');
  console.error('macOS:');
  console.error('  brew install mkcert');
  console.error('');
  console.error('Linux:');
  console.error('  sudo apt install mkcert    # or use your distribution package manager');
  console.error('');
  console.error('If mkcert is installed somewhere not on PATH, set MKCERT_PATH to the executable:');
  console.error('  $env:MKCERT_PATH = "C:\\path\\to\\mkcert.exe"');
  console.error('');
}

function runMkcert(mkcert, args, {allowFailure = false} = {}) {
  const result = spawnSync(mkcert, args, {
    cwd: rootDir,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  if (result.status !== 0 && !allowFailure) {
    const detail = [result.stdout, result.stderr].filter(Boolean).join('\n').trim();
    throw new Error(`mkcert ${args.join(' ')} failed${detail ? `:\n${detail}` : ''}`);
  }
  return result;
}

function main() {
  const mkcert = findMkcert();
  if (!mkcert) {
    printInstallHelp();
    process.exit(1);
  }

  console.log(`Using mkcert: ${mkcert}`);

  // 1. Create the local root CA (if it doesn't exist) and install it into the
  //    operating system's trust store. This is the step that removes the
  //    "Your connection is not private" warning. It does NOT modify any
  //    browser security settings or disable certificate verification.
  console.log('Ensuring the mkcert local CA is trusted by the operating system...');
  runMkcert(mkcert, ['-install']);

  const caroot = runMkcert(mkcert, ['-CAROOT']).stdout.trim();
  console.log(`mkcert CA directory: ${caroot}`);

  // 2. Make sure the previously generated self-signed certificate/key are not
  //    reused. mkcert writes certificate first, then key.
  fs.mkdirSync(outDir, {recursive: true});
  for (const stale of [keyPath, certPath]) {
    if (fs.existsSync(stale)) {
      fs.rmSync(stale, {force: true});
    }
  }

  // 3. Issue a leaf certificate signed by the trusted local CA.
  const hosts = buildHosts();
  console.log(`Issuing certificate for: ${hosts.join(', ')}`);
  runMkcert(mkcert, ['-cert-file', certPath, '-key-file', keyPath, ...hosts]);

  // 4. Lock down the private key permissions.
  if (process.platform === 'win32') {
    // Best-effort: restrict the key to the current Windows user.
    const user = process.env.USERNAME;
    if (user) {
      spawnSync('icacls', [keyPath, '/inheritance:r', '/grant:r', `${user}:F`], {
        stdio: 'ignore',
      });
    }
  } else {
    try {
      fs.chmodSync(keyPath, 0o600);
    } catch {
      // ignore
    }
  }

  console.log('');
  console.log('Trusted local HTTPS certificate generated:');
  console.log(`  certificate: ${path.relative(rootDir, certPath)}`);
  console.log(`  private key: ${path.relative(rootDir, keyPath)} (git-ignored — never commit)`);
  console.log('');
  console.log('Start the dev server with: npm run dev');
  console.log('Then open: https://localhost:3000');
}

main();
