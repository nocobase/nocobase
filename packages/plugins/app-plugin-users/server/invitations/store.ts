/** The `userInvitations` table; only this file reads or writes it. */
import type { DatabaseConnection } from '@nocobase/db';

import { UserManagementError, type UserRoleValue } from '../tokens.js';

export interface InvitationRecord {
  readonly id: string;
  readonly email: string;
  readonly tokenHash: string;
  readonly roleScopes: Readonly<Record<string, UserRoleValue>>;
  readonly data: Readonly<Record<string, unknown>>;
  readonly summary: readonly string[];
  readonly status: 'pending' | 'accepted' | 'revoked';
  readonly invitedById: string;
  readonly expiresAt: string;
  readonly sentAt: string | null;
  readonly sendError: string | null;
  readonly acceptedUserId: string | null;
  readonly acceptedAt: string | null;
  /** The email's language; null on invitations created before it was kept. */
  readonly locale: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

const invitations = (connection: DatabaseConnection) =>
  connection.repository<InvitationRecord>('userInvitations');

export function findInvitation(
  connection: DatabaseConnection,
  filter: { readonly id: string } | { readonly tokenHash: string },
): Promise<InvitationRecord | undefined> {
  return invitations(connection).findOne({ filter });
}

/** Pending invitations, newest first: all of them, one inviter's, or one address's. */
export async function listPending(
  connection: DatabaseConnection,
  by: { readonly invitedById?: string; readonly email?: string } = {},
): Promise<InvitationRecord[]> {
  return await invitations(connection).findMany({
    filter: { status: 'pending', ...by },
    sort: (sort) => [sort.field('createdAt').desc(), sort.field('id').desc()],
  });
}

export async function insertInvitation(
  connection: DatabaseConnection,
  values: InvitationRecord,
): Promise<void> {
  await invitations(connection).createOne({ values });
}

export async function updateInvitation(
  connection: DatabaseConnection,
  id: string,
  values: Partial<Omit<InvitationRecord, 'id' | 'createdAt'>>,
): Promise<void> {
  const { updatedCount } = await invitations(connection).updateMany({
    filter: { id, status: 'pending' },
    values: { ...values, updatedAt: new Date().toISOString() },
  });
  if (!updatedCount)
    throw new UserManagementError(
      'INVITATION_CLOSED',
      'Only pending invitations can be changed.',
      409,
    );
}

/** A delayed send must never overwrite the outcome of a rotated or closed invitation. */
export async function recordInvitationDelivery(
  connection: DatabaseConnection,
  row: InvitationRecord,
  error: string | null,
): Promise<void> {
  const now = new Date().toISOString();
  await invitations(connection).updateMany({
    filter: { id: row.id, status: 'pending', tokenHash: row.tokenHash },
    values: {
      sentAt: error ? null : now,
      sendError: error?.slice(0, 1000) ?? null,
      updatedAt: now,
    },
  });
}

/** Marks a pending invitation accepted; false when it no longer is pending. */
export async function claimInvitation(
  connection: DatabaseConnection,
  id: string,
  userId: string,
  tokenHash: string,
): Promise<boolean> {
  const now = new Date().toISOString();
  const { updatedCount } = await invitations(connection).updateMany({
    filter: { id, status: 'pending', tokenHash },
    values: {
      status: 'accepted',
      acceptedUserId: userId,
      acceptedAt: now,
      updatedAt: now,
    },
  });
  return updatedCount > 0;
}
