import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import type { ReadMessage } from './reader.ts';

export type TarBackend =
  `${'gnu-tar' | 'bsdtar'}+${'pigz' | 'gzip'}` | 'node-tar';

const messages = {
  UNSAFE_ENTRY: 'Archive contains an unsafe or reserved entry',
  DUPLICATE_ENTRY: 'Archive contains conflicting entries',
  ENTRY_TOO_LARGE: 'Archive exceeds the selected file limits',
  ARCHIVE_FAILED: 'Archive operation failed',
  ARCHIVE_CANCELLED: 'Archive operation cancelled',
  ARCHIVE_TIMEOUT: 'Archive operation timed out',
};

export class TarError extends Error {
  readonly code: keyof typeof messages;
  constructor(code: keyof typeof messages, message?: string) {
    super(message ?? messages[code]);
    this.name = 'TarError';
    this.code = code;
  }
}

export interface TarOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
  gzip?: boolean;
}

export async function operation<T>(
  options: TarOptions,
  work: (signal: AbortSignal) => Promise<T>,
): Promise<T> {
  const timeout =
    options.timeoutMs === undefined
      ? undefined
      : AbortSignal.timeout(options.timeoutMs);
  const signal = AbortSignal.any([
    ...(options.signal ? [options.signal] : []),
    ...(timeout ? [timeout] : []),
  ]);
  try {
    signal.throwIfAborted();
    const result = await work(signal);
    signal.throwIfAborted();
    return result;
  } catch (error) {
    if (signal.aborted)
      throw new TarError(
        timeout?.aborted && signal.reason === timeout.reason
          ? 'ARCHIVE_TIMEOUT'
          : 'ARCHIVE_CANCELLED',
      );
    throw error instanceof TarError ? error : new TarError('ARCHIVE_FAILED');
  }
}

const env = (create: boolean) => ({
  PATH: process.env.PATH,
  LC_TIME: 'C',
  LC_CTYPE: /(?:^|\.)utf-?8(?:@[\w-]+)?$/i.test(process.env.LC_CTYPE ?? '')
    ? process.env.LC_CTYPE
    : process.platform === 'darwin'
      ? 'UTF-8'
      : 'C.UTF-8',
  ...(create ? { COPYFILE_DISABLE: '1' } : {}),
});

export interface NativeProcessOptions {
  /** Only for a dedicated worker whose supervisor terminates the entire process group. */
  inheritProcessGroup?: boolean;
}

type Phase = 'reading' | 'probe' | 'listing' | 'extraction' | 'creation';

// Only a version probe may fail over. Never include archive-controlled stderr
// or paths in the error returned to a deployment.
export function run(
  phase: Phase,
  args: string[],
  signal: AbortSignal,
  {
    line,
    message,
    command = 'tar',
    output,
    inheritProcessGroup = false,
  }: NativeProcessOptions & {
    line?: (text: string) => void;
    message?: (value: ReadMessage) => number[] | undefined;
    command?: string;
    output?: number;
  } = {},
): Promise<void> {
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      detached: !inheritProcessGroup,
      env: env(phase === 'creation'),
      serialization: 'advanced',
      stdio: message
        ? ['ignore', 'ignore', 'ignore', 'ipc']
        : ['ignore', output ?? 'pipe', phase === 'probe' ? 'pipe' : 'ignore'],
    });
    let failure: Error | undefined;
    let escalation: NodeJS.Timeout | undefined;
    function stop(name: NodeJS.Signals) {
      if (!child.pid) return;
      try {
        if (inheritProcessGroup || process.platform === 'win32')
          child.kill(name);
        else process.kill(-child.pid, name);
      } catch {
        /* Already exited. */
      }
    }
    function cancel() {
      if (escalation) return;
      stop('SIGTERM');
      escalation = setTimeout(() => stop('SIGKILL'), 1000);
    }
    signal.addEventListener('abort', cancel, { once: true });
    if (message) {
      child.on('message', (value: ReadMessage) => {
        if (failure || signal.aborted) return;
        try {
          const reply = message(value);
          if (reply && !signal.aborted) child.send(reply);
        } catch (error) {
          failure =
            error instanceof TarError ? error : new TarError('ARCHIVE_FAILED');
          cancel();
        }
      });
    }
    for (const input of [child.stdout, child.stderr]) {
      if (!input) continue;
      if (!line) {
        input.resume();
        continue;
      }
      createInterface({ input, crlfDelay: Infinity }).on(
        'line',
        (text: string) => {
          if (failure) return;
          try {
            line(text);
          } catch (error) {
            failure =
              error instanceof TarError
                ? error
                : new TarError('ARCHIVE_FAILED');
            cancel();
          }
        },
      );
    }
    child.on('error', () => {
      failure ??= new TarError('ARCHIVE_FAILED');
    });
    child.once('close', (code, exitSignal) => {
      signal.removeEventListener('abort', cancel);
      clearTimeout(escalation);
      // A compressor can outlive its parent even after closing its pipes.
      if (escalation) stop('SIGKILL');
      if (failure) reject(failure);
      else if (code !== 0 || signal.aborted)
        reject(
          new TarError(
            'ARCHIVE_FAILED',
            `tar failed (${exitSignal ?? code}) during ${phase}`,
          ),
        );
      else resolve();
    });
  });
}

async function version(
  command: string,
  signal: AbortSignal,
  inheritProcessGroup: boolean,
): Promise<string> {
  let output = '';
  try {
    await run('probe', ['--version'], signal, {
      command,
      inheritProcessGroup,
      line(text) {
        output += text;
      },
    });
    return output;
  } catch {
    signal.throwIfAborted();
    return '';
  }
}

let cached: TarBackend | undefined;

export function resetTarBackendForTests(): void {
  cached = undefined;
}

export async function backend(
  signal: AbortSignal,
  inheritProcessGroup = false,
): Promise<TarBackend> {
  if (cached) return cached;
  if (process.platform === 'win32') return 'node-tar';
  const tar = await version('tar', signal, inheritProcessGroup);
  const kind = tar.includes('GNU tar')
    ? 'gnu-tar'
    : tar.includes('bsdtar')
      ? 'bsdtar'
      : undefined;
  if (!kind) return (cached = 'node-tar');
  const pigz = await version('pigz', signal, inheritProcessGroup);
  cached = `${kind}+${pigz ? 'pigz' : 'gzip'}`;
  return cached;
}

export function detectTarBackend(
  options: TarOptions = {},
): Promise<TarBackend> {
  return operation(options, backend);
}

export function readerBackend(
  kind: TarBackend,
  gzip = true,
): 'plain' | 'node-tar' | 'zlib' | 'pigz' | 'gzip' {
  if (!gzip) return 'plain';
  if (kind === 'node-tar') return kind;
  // Node's bundled zlib inflates directly in the reader without a second
  // process and pipe. Keep the native tools on system-zlib builds.
  if (process.config.variables.node_shared_zlib === false) return 'zlib';
  return kind.endsWith('+pigz') ? 'pigz' : 'gzip';
}

export function compression(
  kind: TarBackend,
  gzip = true,
  create = false,
): string[] {
  if (!gzip) return [];
  if (kind.endsWith('+gzip')) return ['-z'];
  return kind === 'bsdtar+pigz'
    ? [
        create
          ? '--use-compress-program=pigz'
          : '--use-compress-program=pigz -d',
      ]
    : ['-I', 'pigz'];
}
