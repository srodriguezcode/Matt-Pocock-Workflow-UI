import { spawn, type ChildProcess } from 'node:child_process';

const fePort = process.env['UAW_FE_PORT'] ?? '4200';
const bePort = process.env['UAW_BE_PORT'] ?? '8000';
const env = { ...process.env, UAW_FE_PORT: fePort, UAW_BE_PORT: bePort };

const children = new Map<string, ChildProcess>([
  [
    'server',
    spawn('node', ['--watch', 'server/main.ts'], {
      stdio: 'inherit',
      env: { ...env, PORT: bePort, DEV: '1' },
    }),
  ],
  ['ng', spawn('node_modules/.bin/ng', ['serve', '--port', fePort], { stdio: 'inherit', env })],
]);

let stopping = false;

const stop = (): void => {
  if (stopping) return;
  stopping = true;
  for (const child of children.values()) child.kill('SIGTERM');
};

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    console.error(`dev: got ${signal}, stopping children`);
    stop();
  });
}

for (const [name, child] of children) {
  child.on('exit', (code, signal) => {
    const cause = stopping ? ' after stop()' : '';
    console.error(`dev: ${name} exited${cause} (code ${code}, signal ${signal})`);
    stop();
  });
}
