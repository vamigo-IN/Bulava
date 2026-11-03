#!/usr/bin/env node
/* Starts already-built API and web services for fast, production-like local use. */
const { spawn } = require('node:child_process');
const path = require('node:path');

const root = path.resolve(__dirname, '..', '..');
const pnpm = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm';
const commands = [
  { name: 'api', args: ['--filter', '@bulava/api', 'start'] },
  // The local API deliberately uses its development-safe configuration
  // (local cookies and passwordless Redis), while Next needs production mode
  // to serve its optimized build.
  { name: 'web', args: ['--filter', '@bulava/web', 'start'], env: { NODE_ENV: 'production' } },
];

let stopping = false;
const children = commands.map(({ name, args, env }) => {
  const command = process.platform === 'win32' ? process.env.ComSpec || 'cmd.exe' : pnpm;
  const commandArgs = process.platform === 'win32' ? ['/d', '/s', '/c', pnpm, ...args] : args;
  const child = spawn(command, commandArgs, { cwd: root, stdio: 'inherit', env: { ...process.env, ...env } });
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
  for (const child of children) if (!child.killed) child.kill('SIGTERM');
  setTimeout(() => process.exit(exitCode), 250).unref();
}

process.on('SIGINT', stop);
process.on('SIGTERM', stop);
console.log('Starting fast local Bulava: API at http://localhost:4000 and web at http://localhost:3000.');
