import type { UserInvitation } from '../../user-client.js';
import { useSettingsData, useUserPermission } from './hooks.js';

/** The pending and expired invitations, from {@link useUserInvitations}. */
export interface UserInvitationsState {
  /** The viewer may invite people, see the invitations and resend or revoke them. */
  readonly canInvite: boolean;
  readonly invitations: readonly UserInvitation[];
  readonly loading: boolean;
  readonly error: unknown;
  readonly reload: () => void;
}

/** Reads `GET /users/invitations` when the viewer may invite people; nothing otherwise. */
export function useUserInvitations(): UserInvitationsState {
  const canInvite = useUserPermission('invite');
  const request = useSettingsData<{ data: readonly UserInvitation[] }>(
    'users/invitations',
    { active: canInvite },
  );
  return {
    canInvite,
    invitations: request.data?.data ?? [],
    loading: canInvite && request.loading,
    error: request.error,
    reload: request.reload,
  };
}
