/**
 * The conversation list's optional `preview`: the last message's text, redacted, in one line.
 */
import { afterEach, expect, it } from 'vitest';

import { createHarness, type Harness } from './harness.js';

let h: Harness;
afterEach(async () => {
  await h?.services.onlineAgent.shutdown();
  await h?.close();
});

it('previews the last message of each of the caller’s conversations, redacted and on one line', async () => {
  h = await createHarness();
  const agentId = await h.createAgent();
  const quiet = (await h.services.conversations.create('alice', { agentId }))
    .id;
  const talked = (await h.services.conversations.create('alice', { agentId }))
    .id;
  await h.services.conversations.send('alice', talked, {
    content: `Deploy with token ghp_${'a1B2c3D4e5'.repeat(4)}\n\nthen ${'tell me. '.repeat(30)}`,
  });
  const listed = await h.request('GET', '/agents/conversations', {
    user: 'alice',
  });
  expect(listed.status).toBe(200);
  const byId = new Map(
    listed.body.data.map((item: { id: string; preview?: string }) => [
      item.id,
      item.preview,
    ]),
  );
  // A conversation without messages has no preview: the field stays out, as before.
  expect(byId.get(quiet)).toBeUndefined();
  const preview = byId.get(talked) as string;
  expect(preview).toMatch(/^Deploy with token /u);
  expect(preview).not.toContain('a1B2c3D4e5');
  expect(preview).not.toContain('\n');
  expect(preview.length).toBeLessThanOrEqual(140);
  // Another person never sees it.
  const bob = await h.request('GET', '/agents/conversations', { user: 'bob' });
  expect(bob.body.data).toEqual([]);
});
