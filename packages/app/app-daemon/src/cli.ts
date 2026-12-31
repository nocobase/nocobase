#!/usr/bin/env node
import { open } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import {
  daemonHome,
  initialize,
  loadIdentity,
  loadSettings,
  prepareInstallation,
} from './config.js';
import { register } from './main-client.js';
import {
  control,
  runBackground,
  runForeground,
  withHomeLock,
} from './process.js';
import { update } from './update.js';

const help = `Usage: nocobase-daemon <command>
  init
  setup --server <url> [--api-prefix <path>] --token-stdin [--allow-untrusted] [--name <name>]
    [--listen <host>] [--port <number|auto>] [--internal-address <url>] [--public-address <url>]
  register --token-stdin
  start [--foreground]
  stop
  status [--json]
  update [--check]
  logs`;

async function main(): Promise<void> {
  const [command, ...args] = process.argv.slice(2);
  const home = daemonHome();
  switch (command) {
    case undefined:
    case '--help':
    case '-h':
      console.info(help);
      return;
    case 'init':
      parseArgs({ args });
      await initialize(home);
      console.info(
        `Configure Main and Host in ${path.join(home, 'config.yml')}.`,
      );
      return;
    case 'register': {
      const { values } = parseArgs({
        args,
        options: { 'token-stdin': { type: 'boolean' } },
      });
      if (!values['token-stdin'])
        throw new Error(
          'Pass the registration token through standard input with --token-stdin.',
        );
      const token = await readToken();
      const identity = await withHomeLock(home, async () =>
        register(await loadSettings(home), token),
      );
      console.info(`Registered node ${identity.nodeId}.`);
      return;
    }
    case 'setup': {
      const { values } = parseArgs({
        args,
        options: {
          server: { type: 'string' },
          'api-prefix': { type: 'string' },
          'token-stdin': { type: 'boolean' },
          'allow-untrusted': { type: 'boolean' },
          name: { type: 'string' },
          listen: { type: 'string' },
          port: { type: 'string' },
          'internal-address': { type: 'string' },
          'public-address': { type: 'string' },
        },
      });
      if (!values.server || !values['token-stdin'])
        throw new Error(
          'Specify --server and pass the registration token with --token-stdin.',
        );
      const token = await readToken();
      const installation = await prepareInstallation(home, {
        server: values.server,
        apiPrefix: values['api-prefix'],
        allowUntrusted: values['allow-untrusted'] ?? false,
        name: values.name,
        listen: values.listen,
        port: values.port,
        internal: values['internal-address'],
        public: values['public-address'],
      });
      const previous = await control(home, 'status');
      if (previous.running) await control(home, 'stop');
      try {
        await withHomeLock(
          home,
          async () => {
            const identity = await register(installation.settings, token);
            await installation.save();
            console.info(`Registered node ${identity.nodeId}.`);
          },
          undefined,
          previous.running ? 2000 : 0,
        );
      } catch (error) {
        if (previous.running) await runBackground(home, import.meta.url);
        throw error;
      }
      await startBackground(home);
      return;
    }
    case 'start': {
      const { values } = parseArgs({
        args,
        options: { foreground: { type: 'boolean' } },
      });
      await loadSettings(home);
      if (values.foreground) await runForeground(home);
      else await startBackground(home);
      return;
    }
    case 'stop':
      parseArgs({ args });
      await control(home, 'stop');
      console.info('Daemon stopped.');
      return;
    case 'status': {
      const { values } = parseArgs({
        args,
        options: { json: { type: 'boolean' } },
      });
      const status = await control(home, 'status');
      console.info(
        values.json
          ? JSON.stringify({
              running: status.running,
              hostReady: status.hostReady,
              port: status.port,
              hostErrorCode: status.hostErrorCode,
            })
          : status.running
            ? `Daemon running. App Host ${status.hostReady ? `ready on port ${status.port}` : (status.hostErrorCode ?? 'unavailable')}.`
            : 'Daemon stopped.',
      );
      if (!values.json && status.update) {
        const { mode, cron, timeZone, utcOffset, nextAttemptAt } =
          status.update.autoUpdate;
        const next = nextAttemptAt
          ? new Date(nextAttemptAt).toLocaleString('sv-SE', { timeZone })
          : 'none';
        console.info(
          `Automatic updates: ${mode}${cron ? ' ' + cron : ''} · ${timeZone} (UTC${utcOffset}) · Next: ${next}`,
        );
      }
      return;
    }
    case 'update': {
      const { values } = parseArgs({
        args,
        options: {
          check: { type: 'boolean' },
          auto: { type: 'boolean' },
          manual: { type: 'boolean' },
        },
      });
      const settings = await loadSettings(home);
      await update(
        settings,
        await loadIdentity(settings),
        import.meta.url,
        values.check ?? false,
        values.auto ? 'auto' : values.manual ? 'manual' : 'cli',
      );
      return;
    }
    case 'logs': {
      parseArgs({ args });
      const file = await open(path.join(home, 'logs', 'daemon.log'), 'r');
      try {
        const { size } = await file.stat();
        const length = Math.min(size, 64 * 1024);
        const { buffer, bytesRead } = await file.read(
          Buffer.alloc(length),
          0,
          length,
          size - length,
        );
        process.stdout.write(buffer.subarray(0, bytesRead));
      } finally {
        await file.close();
      }
      return;
    }
    default:
      throw new Error(help);
  }
}

async function readToken(): Promise<string> {
  let token = '';
  process.stdin.setEncoding('utf8');
  for await (const chunk of process.stdin) {
    token += String(chunk);
    if (token.length > 256) throw new Error('Invalid registration token.');
  }
  token = token.trim();
  if (!/^[\w-]{43}$/u.test(token))
    throw new Error('Invalid registration token.');
  return token;
}

async function startBackground(home: string): Promise<void> {
  await runBackground(home, import.meta.url);
  const status = await control(home, 'status');
  if (status.hostErrorCode)
    console.warn(`Daemon running. App Host failed: ${status.hostErrorCode}.`);
  else console.info('Daemon started.');
}

await main().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : 'Daemon command failed.',
  );
  process.exitCode = 1;
});
