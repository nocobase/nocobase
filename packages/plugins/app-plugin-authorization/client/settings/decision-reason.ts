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
  if (key !== 'reasons.grantInvalid') return text;
  const problem = grantProblemText(
    reason.details?.problem,
    reason.details?.reason,
    t,
  );
  return problem ? `${text} (${problem})` : text;
}

/** The message of each problem of a stored grant the core or the database check names, with the values the message shows. */
const GRANT_PROBLEMS: Readonly<
  Record<string, { readonly key: string; readonly values: readonly string[] }>
> = {
  UNKNOWN_ACTION: { key: 'unknownAction', values: ['action'] },
  UNKNOWN_DATA_SCOPE: { key: 'unknownScope', values: ['scope'] },
  INVALID_DATA_SCOPE_VALUE: { key: 'invalidScope', values: ['scope'] },
  DATA_SCOPE_NOT_OFFERED: {
    key: 'scopeNotOffered',
    values: ['scope', 'selection'],
  },
  DUPLICATE_DATA_SCOPE: { key: 'duplicateScope', values: ['scope'] },
  INVALID_POLICY: { key: 'invalidPolicy', values: [] },
  UNREGISTERED_RESOURCE_TYPE: {
    key: 'unregisteredType',
    values: ['scope', 'resourceType'],
  },
  NO_RECORD_ACCESS: {
    key: 'noRecordAccess',
    values: ['scope', 'resourceType'],
  },
  FIELD_NOT_WRITABLE: {
    key: 'fieldNotWritable',
    values: ['field', 'collection'],
  },
  RELATION_NOT_FOUND: {
    key: 'relationNotFound',
    values: ['relation', 'collection'],
  },
  RELATION_TARGET_NOT_FOUND: {
    key: 'relationTargetNotFound',
    values: ['relation', 'target'],
  },
  THROUGH_NOT_SUPPORTED: { key: 'throughNotSupported', values: ['relation'] },
  THROUGH_COLLECTION_NOT_FOUND: {
    key: 'throughNotFound',
    values: ['relation', 'through'],
  },
};

/**
 * What exactly is wrong with a stored grant, in the reader's language. A problem the page does not know, such as an
 * exception's, keeps `diagnostic`, the server's English text.
 */
export function grantProblemText(
  problem: unknown,
  diagnostic: unknown,
  t: Translate,
): string | undefined {
  const fallback = typeof diagnostic === 'string' ? diagnostic : undefined;
  if (typeof problem !== 'object' || problem === null) return fallback;
  const record = problem as Record<string, unknown>;
  const known =
    typeof record.code === 'string' &&
    Object.hasOwn(GRANT_PROBLEMS, record.code)
      ? GRANT_PROBLEMS[record.code]
      : undefined;
  if (!known) return fallback;
  const values: Record<string, string> = {};
  for (const name of known.values) {
    const value = record[name];
    if (typeof value !== 'string') return fallback;
    values[name] = value;
  }
  return t(`settings.permissionCheck.grantProblems.${known.key}`, values);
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
