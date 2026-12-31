import { createHash, randomUUID } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { mkdir, rename, rm, stat } from 'node:fs/promises';
import { request as requestHttp, type IncomingMessage } from 'node:http';
import { request as requestHttps } from 'node:https';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { z } from 'zod';
import {
  artifactPath,
  artifactTransferSchema,
  nodeIdentitySchema,
  protocolVersion,
  registrationPath,
  type ArtifactTransfer,
  type NodeIdentity,
} from '@nocobase/app-daemon-protocol';
import { apiPath, saveIdentity, type Settings } from './config.js';

export async function mainRequest(
  settings: Settings,
  url: URL,
  headers: Record<string, string>,
  body?: string | ReturnType<typeof createReadStream>,
  options?: { head?: boolean; signal: AbortSignal },
): Promise<IncomingMessage> {
  if (url.origin !== settings.main.origin || url.username || url.password)
    throw new Error('Unexpected Main request URL.');
  const secure = url.protocol === 'https:';
  const request = secure ? requestHttps : requestHttp;
  return new Promise((resolve, reject) => {
    const outgoing = request(
      url,
      {
        method: options?.head
          ? 'HEAD'
          : body === undefined
            ? 'GET'
            : typeof body === 'string'
              ? 'POST'
              : 'PUT',
        headers,
        ...(secure ? { rejectUnauthorized: !settings.allowUntrusted } : {}),
        // Archive requests have explicit deadlines. Disable the HTTP agent's socket timeout.
        timeout: options ? 0 : 30_000,
        ...(options ? { signal: options.signal } : {}),
      },
      resolve,
    );
    if (!options)
      outgoing.on('timeout', () =>
        outgoing.destroy(new Error('The Main request timed out.')),
      );
    outgoing.on('error', reject);
    if (body && typeof body !== 'string') {
      void pipeline(body, outgoing).catch(reject);
    } else outgoing.end(body);
  });
}

export async function writeDownload(
  response: IncomingMessage,
  temporary: string,
  signal: AbortSignal,
  inspect: (chunk: Buffer) => void,
): Promise<void> {
  const file = createWriteStream(temporary, { flags: 'wx', mode: 0o600 });
  // An early validation error can reject the pipeline before the asynchronous
  // open completes. Wait for close so cleanup cannot race with file creation.
  const closed = new Promise<void>((resolve) => file.once('close', resolve));
  try {
    await pipeline(
      response,
      async function* (chunks: AsyncIterable<Buffer>) {
        for await (const chunk of chunks) {
          inspect(chunk);
          yield chunk;
        }
      },
      file,
      { signal },
    );
  } finally {
    await closed;
  }
}

export async function register(
  settings: Settings,
  token: string,
): Promise<NodeIdentity> {
  if (!/^[\w-]{43}$/.test(token))
    throw new Error('Invalid registration token.');
  const url = new URL(
    apiPath(settings, registrationPath).slice(1),
    settings.main,
  );
  const response = await mainRequest(
    settings,
    url,
    {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    JSON.stringify({ protocolVersion, name: settings.report.name }),
  );
  if (response.statusCode !== 201) {
    response.destroy();
    throw new Error(
      `Main rejected registration (HTTP ${response.statusCode}).`,
    );
  }
  let body = '';
  response.setEncoding('utf8');
  for await (const chunk of response) {
    body += String(chunk);
    if (body.length > 8192) throw new Error('Invalid registration response.');
  }
  const result = z
    .object({ data: nodeIdentitySchema })
    .safeParse(JSON.parse(body));
  if (!result.success) throw new Error('Invalid registration response.');
  await saveIdentity(settings, result.data.data);
  return result.data.data;
}

export async function validCache(
  file: string,
  transfer: Pick<ArtifactTransfer, 'size' | 'digest'>,
  signal: AbortSignal,
): Promise<boolean> {
  try {
    const metadata = await stat(file);
    if (!metadata.isFile() || metadata.size !== transfer.size) return false;
    const hash = createHash('sha256');
    for await (const chunk of createReadStream(file, { signal }))
      hash.update(chunk as Buffer);
    return hash.digest('hex') === transfer.digest;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false;
    throw error;
  }
}

type ArtifactProgress = 'downloading' | 'reused' | 'cached';
const maxActiveDownloads = 4;
const failureRetentionMs = 60_000;
const maxRememberedFailures = 128;
const transientNetworkCodes = new Set([
  'EAI_AGAIN',
  'ECONNABORTED',
  'ECONNREFUSED',
  'ECONNRESET',
  'EHOSTUNREACH',
  'ENETDOWN',
  'ENETRESET',
  'ENETUNREACH',
  'ENOTFOUND',
  'EPIPE',
  'ETIMEDOUT',
]);

interface ArchivePreparation {
  work: Promise<string>;
  deferred: boolean;
}

function artifactError(code: string, cause?: unknown): Error {
  return Object.assign(new Error(code, { cause }), { code });
}

/** One coordinator per Daemon, bound to its Main identity and artifact root. */
export class ArtifactDownloads {
  private readonly active = new Map<string, ArchivePreparation>();
  private readonly failures = new Map<
    string,
    { error: unknown; expiresAt: number }
  >();
  private readonly shutdown = new AbortController();

  constructor(
    private readonly settings: Settings,
    private readonly identity: NodeIdentity,
    private readonly timeouts: { overall: number; idle: number } = {
      overall: 30 * 60_000,
      idle: 30_000,
    },
  ) {}

  async stop(): Promise<void> {
    this.shutdown.abort(artifactError('DAEMON_ARTIFACT_DOWNLOAD_FAILED'));
    await Promise.allSettled([...this.active.values()].map(({ work }) => work));
  }

  async prepare(
    input: ArtifactTransfer,
    onProgress?: (state: ArtifactProgress) => void,
    replyWithinMs?: number,
  ): Promise<string> {
    const transfer = artifactTransferSchema.parse(input);
    const url = new URL(
      apiPath(this.settings, artifactPath).slice(1) + transfer.digest,
      this.settings.main,
    );
    // Main can advertise a public origin. Always send credentials to the configured Main.
    const offered = new URL(transfer.url);
    if (
      offered.pathname !== url.pathname ||
      offered.username ||
      offered.password ||
      offered.href.includes('?') ||
      offered.href.includes('#')
    )
      throw new Error('Unexpected Main artifact URL.');

    const headers = {
      Authorization: `Bearer ${this.identity.credential}`,
      'X-Deployment-Artifact-Token': transfer.grant,
    };
    // Validate this caller's credential, grant and size even on cache hits and joins.
    const response = await this.request(url, headers, {
      head: true,
      signal: AbortSignal.any([
        this.shutdown.signal,
        AbortSignal.timeout(15_000),
      ]),
    });
    response.resume();
    this.shutdown.signal.throwIfAborted();
    if (response.headers['content-length'] !== String(transfer.size))
      throw artifactError('DAEMON_ARTIFACT_INVALID');

    const previousFailure = this.failures.get(transfer.digest);
    this.failures.delete(transfer.digest);
    if (previousFailure && previousFailure.expiresAt > Date.now())
      throw previousFailure.error;

    const existing = this.active.get(transfer.digest);
    if (existing) {
      onProgress?.('reused');
      if (replyWithinMs === undefined) return existing.work;
      existing.deferred = true;
      throw artifactError('DAEMON_ARTIFACT_PREPARING');
    }
    if (this.active.size >= maxActiveDownloads)
      throw artifactError('DAEMON_ARTIFACT_DOWNLOAD_BUSY');

    let replySent = false;
    const preparation = {
      work: this.prepareArchive(transfer, url, headers, (state) => {
        if (!replySent) onProgress?.(state);
      }),
      deferred: false,
    };
    this.active.set(transfer.digest, preparation);
    void preparation.work.then(
      () => this.active.delete(transfer.digest),
      (error: unknown) => {
        this.active.delete(transfer.digest);
        if (preparation.deferred) this.rememberFailure(transfer.digest, error);
      },
    );

    if (replyWithinMs === undefined) return preparation.work;
    let timer: NodeJS.Timeout | undefined;
    try {
      return await Promise.race([
        preparation.work,
        new Promise<never>((_resolve, reject) => {
          timer = setTimeout(() => {
            preparation.deferred = true;
            reject(artifactError('DAEMON_ARTIFACT_PREPARING'));
          }, replyWithinMs).unref();
        }),
      ]);
    } catch (error) {
      if (this.failures.get(transfer.digest)?.error === error)
        this.failures.delete(transfer.digest);
      throw error;
    } finally {
      replySent = true;
      clearTimeout(timer);
    }
  }

  /** Return a detached transfer's failure on the next authorized check, then allow a fresh attempt. */
  private rememberFailure(digest: string, error: unknown): void {
    if (this.failures.size >= maxRememberedFailures) {
      const oldest = this.failures.keys().next().value;
      if (oldest !== undefined) this.failures.delete(oldest);
    }
    this.failures.set(digest, {
      error,
      expiresAt: Date.now() + failureRetentionMs,
    });
  }

  private async request(
    url: URL,
    headers: Record<string, string>,
    options: { head?: boolean; signal: AbortSignal },
  ): Promise<IncomingMessage> {
    const response = await mainRequest(
      this.settings,
      url,
      headers,
      undefined,
      options,
    ).catch((error: unknown) => {
      if (
        options.head &&
        options.signal.reason instanceof DOMException &&
        options.signal.reason.name === 'TimeoutError'
      )
        throw artifactError('DAEMON_ARTIFACT_AUTH_TIMEOUT', error);
      options.signal.throwIfAborted();
      const code = (error as NodeJS.ErrnoException | null)?.code;
      if (options.head && code && transientNetworkCodes.has(code))
        throw artifactError('DAEMON_ARTIFACT_AUTH_UNREACHABLE', error);
      throw artifactError('DAEMON_ARTIFACT_DOWNLOAD_FAILED', error);
    });
    if (response.statusCode === 200) return response;
    response.destroy();
    throw artifactError(
      response.statusCode === 401 || response.statusCode === 403
        ? 'DAEMON_ARTIFACT_ACCESS_DENIED'
        : 'DAEMON_ARTIFACT_DOWNLOAD_FAILED',
    );
  }

  private async prepareArchive(
    transfer: ArtifactTransfer,
    url: URL,
    headers: Record<string, string>,
    onProgress?: (state: ArtifactProgress) => void,
  ): Promise<string> {
    const key = `archives/${transfer.digest}.tar.gz`;
    const target = path.join(this.settings.artifactRoot, key);
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, this.shutdown.signal]);
    const deadline = setTimeout(
      () =>
        controller.abort(artifactError('DAEMON_ARTIFACT_DOWNLOAD_DEADLINE')),
      this.timeouts.overall,
    ).unref();
    const resetIdle = () =>
      setTimeout(
        () =>
          controller.abort(artifactError('DAEMON_ARTIFACT_DOWNLOAD_STALLED')),
        this.timeouts.idle,
      ).unref();
    let idle: NodeJS.Timeout | undefined;
    let temporary: string | undefined;
    try {
      if (await validCache(target, transfer, signal)) {
        onProgress?.('cached');
        return key;
      }
      await mkdir(path.dirname(target), { recursive: true, mode: 0o700 });
      signal.throwIfAborted();
      onProgress?.('downloading');
      temporary = `${target}.${randomUUID()}.tmp`;
      idle = resetIdle();
      const response = await this.request(url, headers, { signal });
      let size = 0;
      const hash = createHash('sha256');
      await writeDownload(response, temporary, signal, (chunk) => {
        idle?.refresh();
        size += chunk.length;
        if (size > transfer.size)
          throw artifactError('DAEMON_ARTIFACT_INVALID');
        hash.update(chunk);
      }).finally(() => clearTimeout(idle));
      if (size !== transfer.size || hash.digest('hex') !== transfer.digest)
        throw artifactError('DAEMON_ARTIFACT_INVALID');
      signal.throwIfAborted();
      await rename(temporary, target);
      return key;
    } catch (error) {
      signal.throwIfAborted();
      const code = (error as NodeJS.ErrnoException | null)?.code;
      if (code?.startsWith('DAEMON_ARTIFACT_')) throw error;
      throw artifactError('DAEMON_ARTIFACT_DOWNLOAD_FAILED', error);
    } finally {
      clearTimeout(idle);
      clearTimeout(deadline);
      if (temporary) await rm(temporary, { force: true });
    }
  }
}
