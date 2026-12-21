// A stand-in for an application's `dist/cli/index.js`: the `backup` commands with their `--json` documents,
// backing up `data.txt` of the App's storage. It records each command in `$BACKUP_CLI_LOG` with the first line of
// its configuration file, writes its process ID to `$BACKUP_CLI_PID` and, with `$BACKUP_CLI_HOLD`, waits until that
// file disappears before it writes anything. `$BACKUP_CLI_FAIL_RESTORE` makes `restore` fail after it checked the
// archive.
import { createHash } from 'node:crypto';
import {
  appendFileSync,
  existsSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';

export async function backupCommand(args, env) {
  const [topic, command, ...rest] = args;
  const name = `${topic} ${command}`;
  const filesOnly = rest.includes('--files-only');
  const storage = env.APP_STORAGE_DIR;
  const flag = (key) => {
    const index = rest.indexOf(key);
    return index >= 0 ? rest[index + 1] : undefined;
  };
  let output;
  const print = (document) => {
    output =
      JSON.stringify({
        schemaVersion: 1,
        command: name,
        warnings: [],
        ...document,
      }) + '\n';
  };
  const succeed = (result) => print({ ok: true, status: 'success', result });
  const fail = (code, message, details) => {
    print({
      ok: false,
      status: 'failure',
      error: { code, message, suggestions: [], details },
    });
    throw new CommandFailure();
  };
  class CommandFailure extends Error {}
  try {
    const sha256 = (file) =>
      createHash('sha256').update(readFileSync(file)).digest('hex');

    if (env.BACKUP_CLI_PID)
      writeFileSync(env.BACKUP_CLI_PID, String(process.pid));
    if (env.BACKUP_CLI_LOG)
      appendFileSync(
        env.BACKUP_CLI_LOG,
        `${name}${filesOnly ? ' --files-only' : ''} ${env.APP_CONFIG_FILE ? readFileSync(env.APP_CONFIG_FILE, 'utf8').split('\n')[0] : 'no-config'}\n`,
      );
    // `$BACKUP_CLI_HOLD_COMMAND` (such as `restore`) holds only that command.
    const hold =
      !env.BACKUP_CLI_HOLD_COMMAND || env.BACKUP_CLI_HOLD_COMMAND === command
        ? env.BACKUP_CLI_HOLD
        : undefined;
    while (hold && existsSync(hold))
      await new Promise((resolve) => setTimeout(resolve, 20));

    if (topic !== 'backup')
      fail('INVALID_USAGE', `command ${topic}:${command} not found`);
    const manifest = {
      app: { name: 'demo', version: '0.0.1' },
      connections: [
        {
          name: 'main',
          mode: 'dump',
          snapshot: { time: '2026-11-22T00:00:00.000Z' },
        },
      ],
      disks: [{ name: 'local', mode: 'files', count: 1, size: 1 }],
      limitations: [],
      ...(filesOnly ? { connections: [] } : {}),
      ...JSON.parse(env.BACKUP_CLI_MANIFEST ?? '{}'),
    };
    switch (command) {
      case 'capabilities': {
        if (!rest.includes('--json')) fail('INVALID_USAGE', 'Expected --json');
        const file = env.BACKUP_CLI_CAPABILITIES;
        const mode = file ? readFileSync(file, 'utf8') : 'supported';
        if (mode === 'missing')
          fail('INVALID_USAGE', 'command backup:capabilities not found');
        if (mode === 'failed')
          fail('COMMAND_FAILED', 'Private command diagnostic');
        succeed({
          ...(mode === 'postgres-only'
            ? {}
            : {
                kingbase: {
                  schemaBackup: mode !== 'kb-no-backup',
                  schemaRestore: mode !== 'kb-no-restore',
                },
              }),
          postgres: {
            schemaBackup: mode !== 'no-backup',
            schemaRestore: mode === 'invalid' ? 'true' : mode !== 'no-restore',
          },
        });
        break;
      }
      case 'create': {
        const output = flag('--output');
        if (existsSync(output))
          fail('BACKUP_OUTPUT_EXISTS', `${output} already exists`);
        writeFileSync(
          output,
          JSON.stringify({
            data: readFileSync(path.join(storage, 'data.txt'), 'utf8'),
            manifest,
          }),
        );
        succeed({
          file: output,
          size: statSync(output).size,
          sha256: sha256(output),
          manifest,
        });
        break;
      }
      case 'verify': {
        const file = rest[0];
        if (!existsSync(file))
          fail('BACKUP_ARCHIVE_NOT_FOUND', `${file} does not exist.`);
        if (flag('--sha256') !== sha256(file))
          fail(
            'BACKUP_DIGEST_MISMATCH',
            'The archive checksum does not match.',
          );
        succeed({ ok: true, sha256: sha256(file), manifest });
        break;
      }
      case 'inspect':
        succeed(JSON.parse(readFileSync(rest[0], 'utf8')).manifest);
        break;
      case 'restore': {
        const file = rest[0];
        if (flag('--sha256') !== sha256(file))
          fail(
            'BACKUP_DIGEST_MISMATCH',
            'The archive checksum does not match.',
            {
              connections: [{ name: 'main', status: 'not-started' }],
            },
          );
        if (env.BACKUP_CLI_FAIL_RESTORE)
          fail('RESTORE_IMPORT_FAILED', 'The database import failed.', {
            connections: [{ name: 'main', status: 'rolled-back' }],
          });
        const archive = JSON.parse(readFileSync(file, 'utf8'));
        writeFileSync(path.join(storage, 'data.txt'), archive.data);
        // Like `@nocobase/backup`, `--files-only` leaves each database in the archive untouched and reports it skipped.
        succeed({
          connections: filesOnly
            ? archive.manifest.connections.map(({ name }) => ({
                name,
                status: 'skipped',
              }))
            : [{ name: 'main', status: 'restored' }],
          disks: [{ name: 'local', status: 'restored' }],
          missingFiles: [],
        });
        break;
      }
      default:
        fail('INVALID_USAGE', `command backup:${command} not found`);
    }

    return { stdout: output, stderr: '', exitCode: 0 };
  } catch (error) {
    if (!(error instanceof CommandFailure)) throw error;
    return { stdout: output, stderr: '', exitCode: 1 };
  }
}
