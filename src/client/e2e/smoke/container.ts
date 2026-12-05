import { execFileSync, spawnSync } from 'node:child_process';
import { generateKeyPairSync, randomUUID } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';

import { SMOKE_PORT, SMOKE_URL } from './address';

const IMAGE = process.env['SMOKE_IMAGE'] ?? 'masch0212/minigolf-friday:latest';
const NAME = 'minigolf-friday-smoke';
const LOG_DIR = 'smoke-logs';

/** Throwaway keys: the server does not start without them. */
function vapidKeys() {
  const jwk = generateKeyPairSync('ec', { namedCurve: 'prime256v1' }).privateKey.export({
    format: 'jwk',
  });
  const point = [jwk.x, jwk.y].map(x => Buffer.from(x ?? '', 'base64url'));
  return {
    publicKey: Buffer.concat([Buffer.from([4]), ...point]).toString('base64url'),
    privateKey: jwk.d ?? '',
  };
}

function docker(...args: string[]) {
  return execFileSync('docker', args, { encoding: 'utf8' });
}

function removeContainer() {
  spawnSync('docker', ['rm', '--force', '--volumes', NAME]);
}

/** The server's output, kept for the report of a failed run. */
function saveLogs() {
  const logs = spawnSync('docker', ['logs', NAME], { encoding: 'utf8', maxBuffer: 64 * 1024 ** 2 });
  mkdirSync(LOG_DIR, { recursive: true });
  writeFileSync(`${LOG_DIR}/container.log`, `${logs.stdout}${logs.stderr}`);
}

async function waitUntilHealthy() {
  const end = Date.now() + 60_000;
  while (Date.now() < end) {
    try {
      if ((await fetch(`${SMOKE_URL}/healthz`)).ok) return;
    } catch {
      // Not listening yet.
    }
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  throw new Error(`The container did not get healthy, see ${LOG_DIR}/container.log.`);
}

/** Starts the image with an empty database; what it returns is run after the tests. */
export default async function startContainer() {
  const keys = vapidKeys();
  const env = {
    AUTHENTICATION__JWT__SECRET: randomUUID(),
    IDS__SEED: 'smoke',
    WEBPUSH__SUBJECT: 'mailto:smoke@example.com',
    WEBPUSH__PUBLICKEY: keys.publicKey,
    WEBPUSH__PRIVATEKEY: keys.privateKey,
  };

  removeContainer();
  docker(
    'run',
    '--detach',
    `--name=${NAME}`,
    `--publish=127.0.0.1:${SMOKE_PORT}:80`,
    ...Object.entries(env).map(([key, value]) => `--env=${key}=${value}`),
    IMAGE
  );
  const stop = () => {
    saveLogs();
    removeContainer();
  };

  try {
    await waitUntilHealthy();
  } catch (error) {
    stop();
    throw error;
  }
  return stop;
}
