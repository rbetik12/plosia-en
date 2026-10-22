#!/usr/bin/env node
// Prepares .env for a workshop participant: asks for the Sentry token and checks that it works.
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const envFile = path.join(root, '.env');
const exampleFile = path.join(root, '.env.example');

if (!fs.existsSync(envFile)) {
  fs.copyFileSync(exampleFile, envFile);
  console.log('Created .env from .env.example');
}
process.loadEnvFile(envFile);

const current = process.env.SENTRY_ACCESS_TOKEN?.trim();
const hasToken = current && !current.includes('PASTE');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const prompt = hasToken
  ? 'The Sentry token is already in .env. Press Enter to keep it, or paste a new one: '
  : 'Paste the Sentry token from the host (it starts with sntryu_): ';
const answer = (await rl.question(prompt)).trim();
rl.close();

const token = answer || current;
if (!token || token.includes('PASTE')) {
  console.error('No token provided. Ask the host for one and run `npm run setup` again.');
  process.exit(1);
}

if (answer) {
  const text = fs.readFileSync(envFile, 'utf8');
  const line = `SENTRY_ACCESS_TOKEN=${token}`;
  const next = /^SENTRY_ACCESS_TOKEN=.*$/m.test(text)
    ? text.replace(/^SENTRY_ACCESS_TOKEN=.*$/m, line)
    : `${text.trimEnd()}\n${line}\n`;
  fs.writeFileSync(envFile, next);
  console.log('Saved the token to .env (the file is in .gitignore, so it will not end up in git).');
}

const org = process.env.SENTRY_ORG;
const project = process.env.SENTRY_PROJECT;
const host = process.env.SENTRY_HOST || 'sentry.io';
try {
  const res = await fetch(`https://${host}/api/0/organizations/${org}/projects/`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`Sentry responded ${res.status}`);
  const projects = await res.json();
  if (!projects.some((p) => p.slug === project)) {
    throw new Error(`organization ${org} has no project ${project}`);
  }
  console.log(`\nDone: the token works, project ${org}/${project} is accessible.`);
  console.log('In Task 2 you will use this token to connect Sentry MCP to your agent.');
} catch (err) {
  console.error(`\nThe token is saved, but access could not be verified: ${err.message}`);
  console.error('Check the token and your internet connection, then run `npm run doctor`.');
  process.exit(1);
}
