import { readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseEnv } from 'node:util';
import { defineConfig } from '@playwright/test';

// API tests (`npm run test:api`). By default this starts the API itself against a throwaway
// `_test` database. Set E2E_BASE_URL to test an API that is already running on this machine.

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

/** The tests must never reach the live site or a real database. */
function assertLocal(name: string, value: string) {
  const url = new URL(value);
  if (!LOCAL_HOSTS.has(url.hostname)) {
    throw new Error(`${name} must point at this machine, not "${url.hostname}".`);
  }
  return url;
}

/** TEST_DATABASE_URL, or the local server from the root .env with its own database name. */
function testDatabaseUrl() {
  if (process.env.TEST_DATABASE_URL) return process.env.TEST_DATABASE_URL;
  let dotenv: Record<string, string | undefined> = {};
  try {
    dotenv = parseEnv(readFileSync(path.join(import.meta.dirname, '../../.env'), 'utf8'));
  } catch {
    // No .env file — use the docker-compose default.
  }
  const url = new URL(
    dotenv.DATABASE_URL ?? 'postgres://painting:painting@localhost:5432/painting',
  );
  url.pathname = '/painting_e2e_test';
  return url.toString();
}

/** Starts the API on its own port, so a running dev server (and its database) is never used. */
function startApi() {
  const port = process.env.E2E_PORT ?? '3100';
  const databaseUrl = testDatabaseUrl();
  assertLocal('TEST_DATABASE_URL', databaseUrl);
  const url = `http://localhost:${port}`;
  return {
    url,
    server: {
      command: 'tsx e2e/prepare-db.ts && tsx src/index.ts',
      url: `${url}/api/health`,
      reuseExistingServer: false,
      // These win over the root .env. Blank values keep email, push and Turnstile off.
      env: {
        NODE_ENV: 'test',
        API_PORT: port,
        SITE_URL: url,
        DATABASE_URL: databaseUrl,
        UPLOAD_DIR: path.join(os.tmpdir(), 'painting-e2e-uploads'),
        SESSION_SECRET: '',
        TURNSTILE_SECRET_KEY: '',
        TURNSTILE_SITE_KEY: '',
        RESEND_API_KEY: '',
        VAPID_PUBLIC_KEY: '',
        VAPID_PRIVATE_KEY: '',
        RETENTION_DAYS: '365',
      },
    },
  };
}

const external = process.env.E2E_BASE_URL;
const local = external ? null : startApi();

export default defineConfig({
  testDir: './e2e',
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: { baseURL: external ? assertLocal('E2E_BASE_URL', external).origin : local!.url },
  webServer: local?.server,
});
