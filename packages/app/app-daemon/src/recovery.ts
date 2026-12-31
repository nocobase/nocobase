import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import * as management from '@nocobase/app-host/management';
import type { AppHostSupervisor } from '@nocobase/app-host/supervisor';
import {
  recycleJournalSchema,
  type RecycleCommand,
  type RecycleJournal,
  type RecycleReceipt,
} from '@nocobase/app-daemon-protocol';
import { writePrivateJson } from './config.js';

function refuse(code: string): never {
  throw Object.assign(new Error(code), { code });
}

function memory(status: management.HostStatus) {
  const reading = status.counters?.memory;
  return reading && { heapUsed: reading.heapUsed, rss: reading.rss };
}

/** One outstanding receipt per node. The high-water mark survives confirmation and process replacement. */
export class RemoteRecovery {
  private readonly file: string;
  private state: RecycleJournal;
  private writing = false;

  constructor(
    home: string,
    nodeId: string,
    private readonly host: AppHostSupervisor,
  ) {
    this.file = path.join(home, 'host-recovery.json');
    this.state = { nodeId, sequence: 0, attempts: [] };
  }

  async open(): Promise<void> {
    const stored = await readFile(this.file, 'utf8').catch(
      (error: NodeJS.ErrnoException) => {
        if (error.code !== 'ENOENT') throw error;
      },
    );
    if (stored === undefined) return;
    const state = recycleJournalSchema.parse(JSON.parse(stored));
    if (state.nodeId !== this.state.nodeId) refuse('DAEMON_IDENTITY_CHANGED');
    this.state = state;
    // The payload was never stored. A fresh generation needs fresh intent, even if the old IPC call succeeded.
    if (state.receipt?.phase === 'restoring')
      await this.record({
        ...state.receipt,
        phase: 'failed',
        errorCode: 'HOST_RECOVERY_INTERRUPTED',
      });
  }

  get journal(): RecycleJournal {
    return this.state;
  }

  get busy(): boolean {
    return (
      this.writing ||
      (!!this.state.receipt && this.state.receipt.phase !== 'waiting')
    );
  }

  private async save(next: RecycleJournal): Promise<RecycleJournal> {
    const checked = recycleJournalSchema.parse(next);
    await writePrivateJson(this.file, checked);
    this.state = checked;
    return checked;
  }

  private record(
    receipt: RecycleReceipt,
    attempts = this.state.attempts,
  ): Promise<RecycleJournal> {
    return this.save({
      ...this.state,
      sequence: receipt.sequence,
      attempts,
      receipt: { ...receipt, updatedAt: Date.now() },
    });
  }

  async execute(
    command: RecycleCommand,
    connected: () => boolean,
  ): Promise<RecycleJournal> {
    if (command.input.nodeId !== this.state.nodeId)
      refuse('DAEMON_INVALID_MESSAGE');
    if (this.writing) refuse('HOST_RECOVERY_BUSY');
    this.writing = true;
    try {
      return await this.perform(command, connected);
    } finally {
      this.writing = false;
    }
  }

  private async perform(
    command: RecycleCommand,
    connected: () => boolean,
  ): Promise<RecycleJournal> {
    const { receipt, policy, sequence, nodeId } = this.state;
    if (command.method !== 'setRecyclePolicy') {
      const input = command.input;
      if (
        receipt
          ? receipt.operationId !== input.operationId ||
            receipt.sequence !== input.sequence
          : input.sequence <= sequence
      )
        refuse('HOST_RECOVERY_STALE');
      if (command.method === 'confirmRecovery') {
        if (
          !receipt ||
          receipt.hostId !== input.hostId ||
          receipt.restore?.digest !== command.input.digest ||
          !['restored', 'failed', 'waiting'].includes(receipt.phase)
        )
          refuse('HOST_RECOVERY_STALE');
        const { receipt: _receipt, ...confirmed } = this.state;
        return this.save(confirmed);
      }
    }
    const client = this.host.getReadyManagementClient();
    if (!client) refuse('DAEMON_HOST_UNAVAILABLE');
    const scope = 'dpl.' + nodeId;
    const status = await client.getStatus({ scope });
    if (!supportsRotation(status) || !client.prepareRotation)
      refuse('HOST_RECYCLE_UNSUPPORTED');
    if (!connected()) refuse('DAEMON_DISCONNECTED');
    const { hostId } = status;
    if (command.method === 'setRecyclePolicy') {
      const next = command.input.policy;
      if (
        receipt ||
        command.input.hostId !== hostId ||
        (policy &&
          (next.revision < policy.revision ||
            (next.revision === policy.revision &&
              policy.enabled !== next.enabled)))
      )
        refuse('HOST_RECOVERY_STALE');
      if (next.revision === policy?.revision) return this.state;
      return this.save({ ...this.state, policy: next });
    }
    const now = Date.now();
    if (command.method === 'recycleHost') {
      const { drain, ...input } = command.input;
      if (
        !policy?.enabled ||
        policy.revision !== input.policyRevision ||
        (receipt &&
          (receipt.hostId !== input.hostId ||
            receipt.policyRevision !== input.policyRevision))
      )
        refuse('HOST_RECOVERY_STALE');
      if (receipt && ['restored', 'failed', 'ready'].includes(receipt.phase))
        return this.state;
      if (input.hostId !== hostId) {
        if (!receipt) refuse('HOST_RECOVERY_STALE');
        return this.record({ ...receipt, phase: 'ready' });
      }
      if (receipt && receipt.phase !== 'waiting') refuse('HOST_RECOVERY_BUSY');
      const { rotationTiming, rotationLimit, hasRotationPressure } = management;
      const start = receipt ?? {
        ...input,
        startedAt: now,
        updatedAt: now,
        before: memory(status),
      };
      if (
        rotationLimit(this.state.attempts, now) ||
        !hasRotationPressure(status.counters)
      )
        return this.record({
          ...start,
          phase: 'failed',
          errorCode: 'HOST_PRESSURE_CLEARED',
        });
      const force = drain || now - start.startedAt >= rotationTiming.waitMs;
      // The platform can have spent the five minutes waiting on observed traffic before contacting us.
      // A repeated observation while still busy must not rewrite the journal on every poll.
      if (
        !force &&
        status.deployments.some(
          (item) => item.app?.activeRequests || item.app?.activeConnections,
        )
      ) {
        return receipt
          ? this.state
          : this.record({ ...start, phase: 'waiting' });
      }
      await this.record({ ...start, phase: 'draining' });
      // This is the authorization boundary. Loss of the socket after this point cannot strand a gated listener.

      try {
        const reserved = await client.prepareRotation(
          force
            ? {
                ignoreConnections: true,
                drainTimeoutMs: rotationTiming.drainMs,
              }
            : {},
        );
        if (!reserved)
          return this.record({
            ...start,
            phase: force ? 'failed' : 'waiting',
            ...(force ? { errorCode: 'HOST_RECOVERY_BUSY' } : {}),
          });
        const attempts = this.state.attempts.filter(
          (at) => now - at < rotationTiming.windowMs,
        );
        await this.record({ ...start, phase: 'restarting' }, [
          ...attempts,
          now,
        ]);
        if (this.host.getReadyManagementClient() === client)
          await this.host.restart('Authorized memory rotation');
        return this.record({ ...start, phase: 'ready' });
      } catch {
        if (this.host.getReadyManagementClient() !== client)
          return this.record({
            ...start,
            phase: 'failed',
            errorCode: 'HOST_START_FAILED',
          });
        await client.prepareRotation({ resume: true, clearPause: true });
        return this.record({
          ...start,
          phase: 'failed',
          errorCode: 'HOST_DRAIN_FAILED',
        });
      }
    }

    const input = command.input;
    if (
      hostId !== input.hostId ||
      input.scope.id !== scope ||
      input.revisions.length !== input.deployments.length ||
      input.deployments.some((item) => item.scope.id !== scope) ||
      new Set(input.deployments.map((item) => item.appId)).size !==
        input.deployments.length
    )
      refuse('HOST_RECOVERY_STALE');
    const digest = createHash('sha256')
      .update(JSON.stringify(input))
      .digest('hex');
    if (receipt?.restore) {
      if (receipt.restore.digest !== digest) refuse('HOST_RECOVERY_STALE');
      return this.state;
    }
    if (receipt && receipt.hostId === hostId) refuse('HOST_RECOVERY_STALE');
    const start = receipt ?? {
      nodeId,
      hostId,
      operationId: input.operationId,
      sequence: input.sequence,
      startedAt: now,
      updatedAt: now,
    };
    const restore = {
      hostId,
      revision: input.revision,
      digest,
      items: input.deployments.map(({ appId }, i) => ({
        appId,
        revision: input.revisions[i],
      })),
    };
    await this.record({ ...start, phase: 'restoring', restore });
    try {
      const result = await client.restoreDeploymentSet({
        scope: input.scope,
        revision: input.revision,
        deployments: input.deployments,
        partial: true,
        rotationRecovery: true,
      });
      if (!result.accepted || !result.rejected)
        refuse('HOST_RESTORE_INCOMPLETE');
      const rejected = new Map(
        result.rejected.map((item) => [item.appId, item.errorCode]),
      );
      const observed = new Map(
        result.status.deployments.map((item) => [item.appId, item]),
      );
      const items = restore.items.map((item, i) => {
        const app = observed.get(item.appId);
        const error =
          rejected.get(item.appId) ??
          (app?.observedState === input.deployments[i]?.desiredState
            ? undefined
            : (app?.errorCode ?? 'HOST_RESTORE_INCOMPLETE'));
        return error
          ? {
              ...item,
              errorCode: /^[A-Z][A-Z0-9_]{0,79}$/.test(error)
                ? error
                : 'HOST_RESTORE_INCOMPLETE',
            }
          : item;
      });
      return await this.record({
        ...start,
        phase: 'restored',
        after: memory(result.status),
        restore: { ...restore, items },
      });
    } catch {
      return this.record({
        ...start,
        phase: 'failed',
        restore,
        errorCode: 'HOST_RESTORE_INCOMPLETE',
      });
    }
  }
}

// Older Host processes have neither the scoped generation nor the historical revision counter.
export function supportsRotation(
  status: management.HostStatus,
): status is management.HostStatus & { hostId: string } {
  return (
    !!status.hostId &&
    typeof status.counters?.inactiveRevisions === 'number' &&
    !!management.rotationTiming
  );
}
