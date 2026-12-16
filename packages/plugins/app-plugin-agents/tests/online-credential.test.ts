import { afterEach, describe, expect, it, vi } from 'vitest';
import { HEADERS } from '@nocobase/agent-protocol';
import {
  ONLINE_AGENT_CREDENTIAL,
  OnlineAgentCredentials,
} from '../server/cli/online-credential.js';
import { callerIdentityOf } from '../server/cli/run-credential.js';
import { hashCredential } from '../server/kernel/crypto.js';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('OnlineAgent credential cleanup', () => {
  it('removes expired entries on issue without scheduling timers or removing live entries', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(100);
    const timeout = vi.spyOn(globalThis, 'setTimeout');
    const credentials = new OnlineAgentCredentials(100);
    const expired = credentials.issue('alice', 'first');
    vi.setSystemTime(150);
    const live = credentials.issue('bob', 'second');
    vi.setSystemTime(200);
    const headers = new Headers({ [HEADERS.runToken]: expired.token });
    expect(() => credentials.resolve(headers)).toThrow();
    expect(credentials['entries'].has(hashCredential(expired.token))).toBe(
      true,
    );

    const next = credentials.issue('alice', 'third');
    expect(timeout).not.toHaveBeenCalled();
    expect(credentials['entries'].has(hashCredential(expired.token))).toBe(
      false,
    );
    expect(credentials['entries'].size).toBe(2);
    expect(
      await credentials.resolve(
        new Headers({ [HEADERS.runToken]: live.token }),
      ),
    ).toMatchObject({ id: 'second' });
    expect(
      await credentials.resolve(
        new Headers({ [HEADERS.runToken]: next.token }),
      ),
    ).toMatchObject({ id: 'third' });
    expired.release();
    expect(credentials['entries'].size).toBe(2);
    live.release();
    next.release();
  });

  it('releases entries immediately and idempotently', () => {
    const credentials = new OnlineAgentCredentials();
    const lease = credentials.issue('alice', 'execution');
    const headers = new Headers({ [HEADERS.runToken]: lease.token });
    lease.release();
    lease.release();
    expect(credentials['entries'].size).toBe(0);
    expect(() => credentials.resolve(headers)).toThrow();
  });

  it('carries the configured Chat Agent onto CallerIdentity while keeping user kind', async () => {
    const credentials = new OnlineAgentCredentials();
    const agent = {
      id: 'chat:openai/gpt-5',
      name: 'GPT-5',
      actions: ['crm.deals/view'],
    } as never;
    const lease = credentials.issue('alice', 'exec-1', { agent });
    const resolved = await credentials.resolve(
      new Headers({ [HEADERS.runToken]: lease.token }),
    );
    expect(resolved?.type).toBe(ONLINE_AGENT_CREDENTIAL);
    expect(
      callerIdentityOf({
        user: { id: 'alice', name: 'Alice', email: 'alice@example.com' },
        session: { id: 'exec-1' },
        credential: resolved,
      } as never),
    ).toEqual({
      kind: 'user',
      onlineAgent: true,
      userId: 'alice',
      displayName: 'Alice',
      agent,
    });
    lease.release();
  });
});
