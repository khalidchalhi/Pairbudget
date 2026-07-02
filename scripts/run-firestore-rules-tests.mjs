import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import net from 'node:net';

const config = JSON.parse(readFileSync(new URL('../firebase.json', import.meta.url), 'utf8'));
const host = config.emulators?.firestore?.host || '127.0.0.1';
const port = Number(config.emulators?.firestore?.port || 8080);
const emulatorHost = `${host}:${port}`;

const isListening = () =>
  new Promise((resolve) => {
    const socket = net.createConnection({ host, port });
    let settled = false;

    const finish = (result) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(result);
    };

    socket.setTimeout(750);
    socket.once('connect', () => finish(true));
    socket.once('timeout', () => finish(false));
    socket.once('error', () => finish(false));
  });

const run = (command, extraEnv = {}) =>
  new Promise((resolve) => {
    const child = spawn(command, {
      env: { ...process.env, ...extraEnv },
      shell: true,
      stdio: 'inherit',
    });

    child.on('close', (code) => resolve(code ?? 1));
    child.on('error', (error) => {
      console.error(error);
      resolve(1);
    });
  });

const vitestCommand = 'vitest run --config vitest.rules.config.ts';

if (await isListening()) {
  console.log(`Reusing Firestore emulator at ${emulatorHost}`);
  process.exit(await run(vitestCommand, { FIRESTORE_EMULATOR_HOST: emulatorHost }));
}

process.exit(
  await run(`firebase emulators:exec --only firestore --project demo-pairbudget "${vitestCommand}"`)
);
