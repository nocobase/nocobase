/** What the add flow and the settings panel keep of an agent's effort and who may chat with it. */
/** The value the effort select holds for the model's or tool's own default. */
export const DEFAULT_EFFORT = '__default__';

export interface ChatRolesValue {
  readonly audience: 'everyone' | 'roles';
  readonly roles: readonly string[];
}

export function chatRolesValue(
  chatRoles: readonly string[] | null | undefined,
): ChatRolesValue {
  return chatRoles?.length
    ? { audience: 'roles', roles: chatRoles }
    : { audience: 'everyone', roles: [] };
}

export function chatRolesMissing(value: ChatRolesValue): boolean {
  return value.audience === 'roles' && value.roles.length === 0;
}
