import { fork } from 'node:child_process';
import path from 'node:path';
import { detectInstallation, isNewer } from '@nocobase/app-cli-client/install';
import type {
  DaemonUpdate,
  NodeIdentity,
  Outcome,
} from '@nocobase/app-daemon-protocol';
import type { Settings } from './config.js';
import { withHomeLock } from './lock.js';
import {
  nextAttempt,
  updatePolicy,
  utcOffset,
  type Attempt,
  type UpdatePolicy,
} from './schedule.js';
import { offeredVersion, readUpdateState, saveUpdateState } from './update.js';

export class DaemonUpdates {
  private readonly installation = detectInstallation(
    path.resolve(import.meta.dirname, '..'),
  );
  private readonly policy: UpdatePolicy;
  private state: Awaited<ReturnType<typeof readUpdateState>> = {
    activity: null,
    skippedVersion: null,
  };
  private offered: string | null = null;
  private attempt?: Attempt;
  private timer?: NodeJS.Timeout;
  private monitor?: NodeJS.Timeout;
  private publish?: (value: DaemonUpdate) => void;
  private starting = false;
  private stopped = false;
  updating = false;

  constructor(
    private readonly settings: Settings,
    private readonly identity: NodeIdentity,
    private readonly busy: () => Promise<boolean>,
  ) {
    this.policy = settings.update ?? updatePolicy();
  }

  async open(): Promise<void> {
    this.state = await readUpdateState(this.settings.home);
    if (this.installation && this.inProgress()) {
      this.updating = true;
      this.watchLock();
    }
  }

  private inProgress(): boolean {
    return (
      this.state.activity?.status === 'downloading' ||
      this.state.activity?.status === 'restarting'
    );
  }

  report(): DaemonUpdate {
    const { auto, cron, timeZone } = this.policy;
    return {
      autoUpdate: {
        mode: this.installation ? auto : 'unavailable',
        cron: this.installation && auto === 'cron' ? cron : null,
        timeZone,
        utcOffset: utcOffset(timeZone),
        offeredVersion: this.offered,
        nextAttemptAt: this.attempt
          ? new Date(this.attempt.at).toISOString()
          : null,
        skippedVersion: this.state.skippedVersion,
      },
      activity: this.state.activity,
    };
  }

  async welcome(
    send: (value: DaemonUpdate) => void,
    signal: AbortSignal,
  ): Promise<void> {
    const offered = this.installation
      ? await offeredVersion(this.settings, this.identity).catch(() => null)
      : null;
    if (signal.aborted || this.stopped) return;
    this.offered = offered;
    let previous = '';
    this.publish = (value) => {
      const frame = JSON.stringify(value);
      if (previous !== frame) send(value);
      previous = frame;
    };
    signal.addEventListener(
      'abort',
      () => {
        this.publish = undefined;
        this.schedule();
      },
      { once: true },
    );
    this.plan();
  }

  private plan(): void {
    const skip = this.state.skippedVersion;
    const available =
      this.installation &&
      this.offered &&
      isNewer(this.offered, this.installation.version) &&
      (!skip || isNewer(this.offered, skip));
    this.schedule(
      available && !this.updating
        ? nextAttempt(this.policy, this.identity.nodeId, Date.now())
        : undefined,
    );
  }

  private schedule(attempt?: Attempt): void {
    clearTimeout(this.timer);
    this.attempt = attempt;
    if (this.stopped || !this.publish) return;
    this.publish(this.report());
    if (!attempt) return;
    // Long monthly intervals exceed Node's maximum setTimeout delay.
    this.timer = setTimeout(
      () => void this.due(attempt),
      Math.min(2147483647, Math.max(0, attempt.at - Date.now())),
    );
    this.timer.unref();
  }

  private async due(attempt: Attempt): Promise<void> {
    if (Date.now() < attempt.at) return this.schedule(attempt);
    if (Date.now() >= attempt.deadline) return this.plan();
    const result = await this.start('auto');
    if (this.attempt !== attempt || result.ok) return;
    const at = Date.now() + 300000;
    if (
      (result.code === 'DAEMON_UPDATE_BUSY' ||
        result.code === 'DAEMON_UPDATE_RUNNING') &&
      at < attempt.deadline
    )
      return this.schedule({ ...attempt, at });
    if (this.policy.auto === 'cron' && result.code !== 'DAEMON_UP_TO_DATE')
      this.plan();
    else this.schedule();
  }

  async start(trigger: 'auto' | 'manual'): Promise<Outcome> {
    if (!this.installation) return { ok: false, code: 'DAEMON_NOT_INSTALLED' };
    if (this.updating || this.starting)
      return { ok: false, code: 'DAEMON_UPDATE_RUNNING' };
    this.starting = true;
    try {
      if ((await this.busy()) || this.stopped || !this.publish)
        return { ok: false, code: 'DAEMON_UPDATE_BUSY' };
      return await new Promise<Outcome>((resolve) => {
        const child = fork(
          path.join(import.meta.dirname, 'cli.js'),
          ['update', '--' + trigger],
          {
            detached: true,
            stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
          },
        );
        const failed = () =>
          resolve({ ok: false, code: 'DAEMON_DOWNLOAD_FAILED' });
        child.once('error', failed);
        child.once('exit', failed);
        child.once('message', (code: unknown) => {
          if (child.connected) child.disconnect();
          child.unref();
          if (code === 'accepted')
            resolve({ ok: true, value: { accepted: true } });
          else if (typeof code === 'string') resolve({ ok: false, code });
          else failed();
        });
      });
    } catch {
      return { ok: false, code: 'DAEMON_COMMAND_FAILED' };
    } finally {
      this.starting = false;
    }
  }

  // The lock owner (including a local CLI) reserves the write gate before downloading.
  async reserve(): Promise<string | undefined> {
    if (this.updating) return 'DAEMON_UPDATE_RUNNING';
    this.updating = true;
    try {
      if (!this.stopped && !(await this.busy())) {
        this.watchLock();
        return;
      }
    } catch {
      // Fail closed if the result spool is unreadable.
    }
    this.updating = false;
    return 'DAEMON_UPDATE_BUSY';
  }

  async refresh(): Promise<void> {
    this.state = await readUpdateState(this.settings.home);
    this.schedule();
  }

  // Watch only during a live update. The OS also releases the lock if the updater crashes.
  private watchLock(): void {
    const installation = this.installation;
    if (this.stopped || !installation) return;
    this.monitor = setTimeout(() => {
      void withHomeLock(
        installation.prefix,
        async () => {
          this.state = await readUpdateState(this.settings.home);
          if (this.inProgress() && this.state.activity) {
            Object.assign(this.state.activity, {
              status: 'failed',
              code: 'DAEMON_UPDATE_INTERRUPTED',
              finishedAt: new Date().toISOString(),
            });
            await saveUpdateState(this.settings.home, this.state);
          }
          this.updating = false;
          if (this.policy.auto === 'cron') this.plan();
          else this.schedule();
        },
        'update.lock',
      ).catch(() => this.watchLock());
    }, 500);
    this.monitor.unref();
  }

  stop(): void {
    this.stopped = true;
    clearTimeout(this.timer);
    clearTimeout(this.monitor);
  }
}
