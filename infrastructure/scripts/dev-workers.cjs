#!/usr/bin/env node
const { spawn } = require('node:child_process');
const { existsSync } = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..', '..');
const envFile = path.join(root, '.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

const workers = [
  { name: 'worker', directory: 'worker' },
  { name: 'media-worker', directory: 'media-worker' },
  { name: 'video-worker', directory: 'video-worker' },
];

const children = [];
let stopping = false;

function stopAll(code) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const child of children) {
    if (child.exitCode === null && child.signalCode === null) child.kill();
  }
}

for (const worker of workers) {
  const directory = path.join(root, 'apps', worker.directory);
  const cli = path.join(directory, 'node_modules', 'tsx', 'dist', 'cli.mjs');
  if (!existsSync(cli)) {
    console.error(`Cannot start ${worker.name}: missing ${cli}. Run pnpm install.`);
    stopAll(1);
    break;
  }

  console.log(`Starting ${worker.name}...`);
  const child = spawn(process.execPath, [cli, 'watch', 'src/main.ts'], {
    cwd: directory,
    env: process.env,
    stdio: 'inherit',
  });
  children.push(child);
  child.on('error', (error) => {
    console.error(`${worker.name} failed to start: ${error.message}`);
    stopAll(1);
  });
  child.on('exit', (code, signal) => {
    if (!stopping) {
      console.error(`${worker.name} stopped${signal ? ` after ${signal}` : ` with exit code ${code}`}.`);
      stopAll(code ?? 1);
    }
  });
}

process.on('SIGINT', () => stopAll(0));
process.on('SIGTERM', () => stopAll(0));
