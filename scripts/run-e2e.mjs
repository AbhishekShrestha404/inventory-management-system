import { spawn } from 'node:child_process';
import { once } from 'node:events';
import pg from 'pg';

const rawUrl = process.env.E2E_DATABASE_URL;
if (!rawUrl) throw new Error('Set E2E_DATABASE_URL to a local PostgreSQL URL. Playwright tests never use DATABASE_URL from .env.');
const baseUrl = new URL(rawUrl);
if (baseUrl.protocol !== 'postgres:' && baseUrl.protocol !== 'postgresql:') throw new Error('E2E_DATABASE_URL must be a PostgreSQL URL.');
if (!['127.0.0.1', 'localhost', '[::1]'].includes(baseUrl.hostname)) throw new Error('E2E_DATABASE_URL must point to local PostgreSQL.');

const dbName = `mavya_e2e_${process.pid}_${Date.now()}`;
const adminUrl = new URL(baseUrl);
adminUrl.pathname = '/postgres';
const testUrl = new URL(baseUrl);
testUrl.pathname = `/${dbName}`;
const admin = new pg.Pool({ connectionString: adminUrl.toString(), connectionTimeoutMillis: 5000 });
const env = {
  ...process.env,
  DATABASE_URL: testUrl.toString(),
  OWNER_EMAIL: 'e2e-owner@example.com',
  OWNER_PASSWORD: 'e2e-owner-password-123',
  JWT_SECRET: 'e2e-only-secret-with-at-least-32-characters',
  PORT: String(41000 + Math.floor(Math.random() * 20000)),
};
env.E2E_PORT = env.PORT;

async function run(command, args) {
  const child = spawn(command, args, { env, stdio: 'inherit' });
  const [code, signal] = await once(child, 'exit');
  if (code !== 0) throw new Error(`${command} ${args.join(' ')} failed (${signal ?? code})`);
}

let created = false;
try {
  await run('npm', ['run', 'build']);
  await admin.query(`CREATE DATABASE "${dbName}"`);
  created = true;
  await run(process.execPath, ['server/dist/setup.js']);
  await run(process.execPath, ['node_modules/@playwright/test/cli.js', 'test']);
} finally {
  if (created) await admin.query(`DROP DATABASE "${dbName}" WITH (FORCE)`);
  await admin.end();
}
