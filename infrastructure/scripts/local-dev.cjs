#!/usr/bin/env node
/*
 * Starts the lightweight local stack in one terminal. It intentionally leaves
 * Docker-managed infrastructure alone: PostgreSQL, Redis and object storage
 * are started once with `pnpm infra:up` and keep their own lifecycle.
 *
 * Usage:
 *   pnpm dev:local          # API + web app
 *   pnpm dev:full           # API + web app + background workers
 */
const { spawn } = require('node:child_process');
const path = require('node:path');

const root = path.resolve(__dirname, '..', '..');
const pnpm = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm';
const withWorkers = process.argv.includes('--workers');
const commands = [
  { name: 'api', args: ['--filter', '@bulava/api', 'dev'] },
  { name: 'web', args: ['--filter', '@bulava/web', 'dev'] },
  ...(withWorkers ? [{ name: 'workers', args: ['dev:workers'] }] : []),
];

let stopping = false;
const children = commands.map(({ name, args }) => {
  // A .cmd file cannot be spawned directly by Node on Windows. Invoke cmd.exe
  // explicitly instead of spawn({ shell: true }), which emits a warning and
  // can concatenate arguments unsafely.
  const command = process.platform === 'win32' ? process.env.ComSpec || 'cmd.exe' : pnpm;
  const commandArgs = process.platform === 'win32' ? ['/d', '/s', '/c', pnpm, ...args] : args;
  const child = spawn(command, commandArgs, {
    cwd: root,
    stdio: 'inherit',
  });
  child.on('error', (error) => console.error(`[${name}] could not start: ${error.message}`));
  child.on('exit', (code, signal) => {
    if (!stopping && code && code !== 0) {
      console.error(`[${name}] exited unexpectedly (${signal || `code ${code}`}). Stopping the local stack.`);
      stop(code);
    }
  });
  return child;
});

function stop(exitCode = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (!child.killed) child.kill('SIGTERM');
  }
  // Give Windows a moment to forward Ctrl+C to pnpm and its child process.
  setTimeout(() => process.exit(exitCode), 250).unref();
}

process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));
console.log(`Starting local Bulava: API at http://localhost:4000 and web at http://localhost:3000${withWorkers ? ', with workers' : ''}.`);
