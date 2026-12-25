import { chunked, QUERY_BATCH_SIZE } from '../../batches.js';
import type { DatabaseConnection } from '@nocobase/db';
import { USER_COLLECTION } from '../../../shared/names.js';
import {
  type Id,
  type InitiatorSearch,
  type ApprovalPerson,
  maskEmail,
} from './shared.js';
import type { ViewContext } from './context.js';

export async function searchUsersByDisplayName(
  db: DatabaseConnection,
  trimmedQ: string,
): Promise<InitiatorSearch> {
  const collection = await db.collections.get(USER_COLLECTION);
  const fields = (['nickname', 'name', 'username'] as const).filter((name) =>
    collection?.fields?.some((field) => field.name === name),
  );
  if (fields.length === 0) return { mode: 'ids', ids: [] };
  const needle = trimmedQ.toLocaleLowerCase();
  const rows = await db
    .repository<{
      id: Id;
      nickname?: string | null;
      name?: string | null;
      username?: string | null;
    }>(USER_COLLECTION)
    .findMany({
      filter: (f) =>
        f.or(
          fields.map((field) =>
            f.string(field).includes(trimmedQ, { mode: 'insensitive' }),
          ),
        ),
      select: (s) => s.fields('id', ...fields),
      limit: QUERY_BATCH_SIZE + 1,
    });
  if (rows.length > QUERY_BATCH_SIZE) return { mode: 'subquery', fields };
  return {
    mode: 'ids',
    ids: rows
      .filter((row) => {
        const display =
          row.nickname || row.name || row.username || String(row.id);
        return display.toLocaleLowerCase().includes(needle);
      })
      .map((row) => String(row.id)),
  };
}

/**
 * Active people whose nickname, username or email contains `q`, for the person pickers (transfer and the
 * pickers of installed extensions). Each person whose display name another active person shares is marked `ambiguous`, so a caller
 * asks which one is meant instead of picking, and the account name comes along when it differs from the display
 * name. `detailed` always adds the account name, a masked email and the roles, which tell same-named people apart;
 * it is for those who configure approvals or manage documents.
 */
export async function people(
  ctx: ViewContext,
  q: string | undefined,
  pageSize: number,
  {
    disabled = false,
    detailed = false,
    excludeId,
    allowedIds,
    excludeIds = [],
    byName = false,
  }: {
    disabled?: boolean;
    detailed?: boolean;
    excludeId?: string;
    allowedIds?: readonly string[];
    excludeIds?: readonly string[];
    /** Matches the display name only (the account name for an account without one), never the email. */
    byName?: boolean;
  } = {},
): Promise<ApprovalPerson[]> {
  if (allowedIds?.length === 0) return [];
  // People who sign in: not disabled (unless asked, for a handover), not deleted, not service accounts (which only
  // act through API keys).
  const users = ctx.db().repository<{
    id: Id;
    name?: string | null;
    username?: string | null;
    email?: string | null;
    disabledAt?: Date | string | null;
  }>(USER_COLLECTION);
  const rows = await users.findMany({
    filter: (f) =>
      f.and([
        ...(disabled ? [] : [f.date('disabledAt').empty()]),
        f.date('deletedAt').empty(),
        f.string('kind').eq('person'),
        ...(allowedIds ? [f.string('id').in([...allowedIds])] : []),
        ...excludeIds.map((id) => f.string('id').ne(id)),
        ...(excludeId ? [f.string('id').ne(excludeId)] : []),
        ...(q
          ? [
              byName
                ? f.or([
                    f.string('name').includes(q),
                    f.and([
                      f.or([f.string('name').empty(), f.string('name').eq('')]),
                      f.string('username').includes(q),
                    ]),
                  ])
                : f.or([
                    f.string('name').includes(q),
                    f.string('username').includes(q),
                    f.string('email').includes(q),
                  ]),
            ]
          : []),
      ]),
    select: (s) => s.fields('id', 'name', 'username', 'email', 'disabledAt'),
    sort: (s) => s.field('id').asc(),
    limit: pageSize,
  });
  const names = [
    ...new Set(rows.map((row) => row.name).filter((name) => !!name)),
  ] as string[];
  const namesakes = new Map<string, number>();
  for (const batch of chunked(names, QUERY_BATCH_SIZE))
    for (const row of await users.findMany({
      filter: (f) =>
        f.and([
          f.date('disabledAt').empty(),
          f.date('deletedAt').empty(),
          f.string('kind').eq('person'),
          f.or(batch.map((name) => f.string('name').eq(name))),
        ]),
      select: (s) => s.fields('name'),
    }))
      namesakes.set(row.name!, (namesakes.get(row.name!) ?? 0) + 1);
  const roles =
    detailed && ctx.options.rolesOf
      ? await ctx.options.rolesOf(rows.map((row) => String(row.id)))
      : undefined;
  const mapped: ApprovalPerson[] = rows.map((row) => {
    const id = String(row.id);
    const nickname = row.name || row.username || id;
    return {
      id,
      nickname,
      // Tells apart people who share a name; the account name is what they sign in with.
      ...(row.username && (detailed || row.username !== nickname)
        ? { username: row.username }
        : {}),
      ...(detailed && row.email ? { email: maskEmail(row.email) } : {}),
      ...(roles ? { roles: [...(roles.get(id) ?? [])] } : {}),
      ...(row.name && (namesakes.get(row.name) ?? 0) > 1
        ? { ambiguous: true as const }
        : {}),
      ...(row.disabledAt ? { disabled: true as const } : {}),
    };
  });
  if (ctx.options.extensions?.seatResolver?.enrich) {
    return ctx.options.extensions?.seatResolver?.enrich(ctx.db(), mapped);
  }
  return mapped;
}
