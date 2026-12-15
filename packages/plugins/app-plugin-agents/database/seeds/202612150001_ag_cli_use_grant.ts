import { randomUUID } from 'node:crypto';

import { defineSeed, type SeedDefinition } from '@nocobase/db';

const PERMISSION_SETS = 'authorizationPermissionSets';
const SETTINGS = 'agSettings';
const MEMBER = 'member';
const MARKER_KEY = 'seed:202612150001_ag_cli_use_grant';

interface GrantRecord {
  readonly resource: { readonly type: string; readonly id: string };
  readonly actions: readonly {
    readonly action: string;
    readonly policy?: unknown;
  }[];
}

function parseGrants(value: unknown): GrantRecord[] | null {
  let parsed: unknown = value;
  if (typeof value === 'string') {
    try {
      parsed = JSON.parse(value);
    } catch {
      return null;
    }
  }
  if (!Array.isArray(parsed)) return null;
  return parsed.every(
    (grant) =>
      typeof grant === 'object' &&
      grant !== null &&
      typeof (grant as GrantRecord).resource?.type === 'string' &&
      typeof (grant as GrantRecord).resource?.id === 'string' &&
      Array.isArray((grant as GrantRecord).actions),
  )
    ? (parsed as GrantRecord[])
    : null;
}

/**
 * Grants `agents.cli/use` to the built-in `member` permission set once so signed-in members can use the application
 * CLI out of the box, while respecting any administrator who later revokes it from `member`.
 */
const seed: SeedDefinition = defineSeed({
  name: '202612150001_ag_cli_use_grant',
  transaction: true,
  async run({ query }) {
    const existingMarker = await query
      .selectFrom(SETTINGS)
      .select('key')
      .where('key', '=', MARKER_KEY)
      .executeTakeFirst();
    if (existingMarker) return;

    const memberSet = await query
      .selectFrom(PERMISSION_SETS)
      .select(['id', 'grants', 'revision'])
      .where('key', '=', MEMBER)
      .executeTakeFirst();
    if (!memberSet) return;

    const grants = parseGrants(memberSet.grants);
    if (!grants) return;

    const hasCliUse = grants.some(
      (grant) =>
        grant.resource.type === 'resource' &&
        grant.resource.id === 'agents.cli' &&
        grant.actions.some((entry) => entry.action === 'use'),
    );

    const now = new Date();
    if (!hasCliUse) {
      const cliIndex = grants.findIndex(
        (grant) =>
          grant.resource.type === 'resource' &&
          grant.resource.id === 'agents.cli',
      );
      const nextGrants: GrantRecord[] =
        cliIndex === -1
          ? [
              ...grants,
              {
                resource: { type: 'resource', id: 'agents.cli' },
                actions: [{ action: 'use' }],
              },
            ]
          : grants.map((grant, index) =>
              index === cliIndex
                ? {
                    ...grant,
                    actions: [...grant.actions, { action: 'use' }],
                  }
                : grant,
            );
      await query
        .updateTable(PERMISSION_SETS)
        .set({
          grants: JSON.stringify(nextGrants),
          revision: randomUUID(),
          updatedAt: now,
        })
        .where('id', '=', memberSet.id)
        .execute();
    }

    await query
      .insertInto(SETTINGS)
      .values({
        key: MARKER_KEY,
        value: JSON.stringify({ applied: true }),
        updatedAt: now,
      })
      .execute();
  },
});

export default seed;
