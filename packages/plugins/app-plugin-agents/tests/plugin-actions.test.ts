import { it, expect } from 'vitest';
import { createAgentActionCatalog } from '../server/core/agents/actions.js';
import {
  createCallerGate,
  type CallerIdentity,
} from '../server/core/callers/index.js';
it('composes plugin command actions with host grants and keeps contributions in their registered group', async () => {
  const catalog = createAgentActionCatalog(),
    gate = createCallerGate();
  catalog.provide(() => [{ key: 'host.items/read', group: 'host.items' }]);
  const remove = catalog.add(() => [
    { key: 'guest.items/design', group: 'guest.items' },
  ]);
  gate.set({ allowed: async () => new Set(['host.items/read']) });
  const release = gate.add('guest.items', {
    allowed: async () => new Set(['guest.items/design', 'other.items/write']),
  });
  const who: CallerIdentity = { kind: 'user', displayName: 'A', userId: 'a' };
  expect(catalog.keys()).toEqual(['host.items/read', 'guest.items/design']);
  expect(await gate.allowed(who)).toContain('guest.items/design');
  expect(await gate.reach(who)).not.toContain('other.items/write');
  expect((await gate.manifestPermissions!(who)).actions).toContain(
    'host.items/read',
  );
  remove();
  release();
  expect(await gate.allowed(who)).not.toContain('guest.items/design');
});
