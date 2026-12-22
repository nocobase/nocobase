import type { AuthorizationReason } from '../authorization-client.js';

type Translate = (key: string, values?: Record<string, string>) => string;

/** The message of each reason the core gives, under `settings.permissionCheck`. */
const REASON_TEXTS: Readonly<Record<string, string>> = {
  GRANT_MATCHED: 'reasons.granted',
  UNRESTRICTED_ACCESS: 'reasons.unrestricted',
  NO_MATCHING_GRANT: 'reasons.noGrant',
  NO_OBJECT_PERMISSION: 'reasons.noGrant',
  INVALID_GRANT: 'reasons.grantInvalid',
  FIELD_NOT_ALLOWED: 'reasons.fieldNotAllowed',
  UNKNOWN_DATABASE_FIELD: 'reasons.unknownField',
  NO_RECORD_ACCESS: 'reasons.noRecordAccess',
  EMPTY_RECORD_ACCESS: 'reasons.emptyRecordAccess',
  DATABASE_UNAVAILABLE: 'reasons.databaseUnavailable',
  USER_CONTEXT_REQUIRED: 'reasons.userRequired',
  RESOURCE_ACTION_NOT_SUPPORTED: 'denial.unknown',
  UNKNOWN_DATABASE_RESOURCE_OR_ACTION: 'denial.unknown',
  UNKNOWN_RESOURCE_ACTION: 'denial.unknown',
  KEY_HUMAN_ONLY: 'denial.humanOnly',
  KEY_DISABLED: 'denial.keyDisabled',
  KEY_EXPIRED: 'denial.keyExpired',
  KEY_SCOPE: 'denial.keyScope',
};

const NEEDS_TARGET: ReadonlySet<string> = new Set([
  'reasons.granted',
  'reasons.unrestricted',
  'reasons.noGrant',
  'reasons.grantInvalid',
  'reasons.unknownField',
]);

const NEEDS_SOURCE: ReadonlySet<string> = new Set([
  'reasons.granted',
  'reasons.grantInvalid',
]);

/**
 * One reason of a decision in the reader's language. A reason with no message of its own, such as a plugin's or an
 * exception's, and one that does not carry what its message names keep the server's English text.
 */
export function reasonText(reason: AuthorizationReason, t: Translate): string {
  const key = Object.hasOwn(REASON_TEXTS, reason.code)
    ? REASON_TEXTS[reason.code]
    : undefined;
  if (!key) return reason.message;
  const target = targetOf(reason.details);
  const source = sourceOf(reason.details);
  if ((NEEDS_TARGET.has(key) && !target) || (NEEDS_SOURCE.has(key) && !source))
    return reason.message;
  const text = t(`settings.permissionCheck.${key}`, {
    ...(target ? { target } : {}),
    ...(source ? { source } : {}),
  });
  // What exactly is wrong with a stored grant is a diagnostic, kept as the server wrote it.
  const diagnostic = reason.details?.reason;
  return key === 'reasons.grantInvalid' && typeof diagnostic === 'string'
    ? `${text} (${diagnostic})`
    : text;
}

function targetOf(details: AuthorizationReason['details']): string | undefined {
  const resource = details?.resource;
  const action = details?.action;
  return isPair(resource, 'type', 'id') && typeof action === 'string'
    ? `${resource.type}:${resource.id}.${action}`
    : undefined;
}

function sourceOf(details: AuthorizationReason['details']): string | undefined {
  const source = details?.source;
  return isPair(source, 'plugin', 'id')
    ? `${source.plugin}:${source.id}`
    : undefined;
}

function isPair<A extends string, B extends string>(
  value: unknown,
  first: A,
  second: B,
): value is Record<A | B, string> {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record[first] === 'string' && typeof record[second] === 'string'
  );
}
