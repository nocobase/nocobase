import { ApiClientError } from '@nocobase/app-client';

/** The reasons the department API answers with that the pages explain in their own words (`errors.<reason>`). */
const KNOWN_REASONS = new Set([
  'DEPARTMENT_NAME_TAKEN',
  'DEPARTMENT_NAME_INVALID',
  'DEPARTMENT_HAS_CHILDREN',
  'DEPARTMENT_PARENT_INVALID',
  'ASSIGNMENT_DUPLICATED',
  'PRIMARY_DEPARTMENT_REQUIRED',
  'JOB_TITLE_NAME_TAKEN',
  'JOB_TITLE_DISABLED',
  'JOB_TITLE_IN_USE',
  'USER_NOT_ELIGIBLE',
  'MEMBER_DISPOSITION_REQUIRED',
  'MEMBERS_CHANGED',
  'REPORTING_CYCLE',
  'LOCK_TIMEOUT',
  'REFERENCED_RESOURCE_NOT_FOUND',
]);

export interface DepartmentError {
  /** The translation key of the message. */
  readonly key: string;
  /** Interpolation values: `name`, `count`, `chain`. */
  readonly values: Readonly<Record<string, string | number>>;
  readonly reason?: string;
  readonly status?: number;
  readonly requestId?: string;
  /** The standard error body's `metadata`, such as the user or job title a failed row names. */
  readonly metadata: Readonly<Record<string, unknown>>;
}

function errorBody(error: ApiClientError): Record<string, unknown> {
  const body: unknown = error.payload;
  const inner: unknown =
    typeof body === 'object' && body !== null
      ? Reflect.get(body, 'error')
      : undefined;
  return typeof inner === 'object' && inner !== null
    ? (inner as Record<string, unknown>)
    : {};
}

/** What a failed department request means to the viewer, with the details the message names. */
export function describeError(error: unknown): DepartmentError {
  if (!(error instanceof ApiClientError))
    return { key: 'errors.failed', values: {}, metadata: {} };
  const body = errorBody(error);
  const metadata =
    typeof body.metadata === 'object' && body.metadata !== null
      ? (body.metadata as Record<string, unknown>)
      : {};
  const chain = Array.isArray(metadata.chain)
    ? metadata.chain.map(String).join(' → ')
    : '';
  const values: Record<string, string | number> = {
    name: typeof metadata.name === 'string' ? metadata.name : '',
    count: typeof metadata.count === 'number' ? metadata.count : 0,
    chain,
  };
  const reason = error.reason;
  const key =
    reason && KNOWN_REASONS.has(reason)
      ? `errors.${reason}`
      : error.status === 401
        ? 'errors.sessionEnded'
        : error.status === 403
          ? 'errors.denied'
          : error.status === 404
            ? 'errors.notFound'
            : error.status === 409
              ? 'errors.conflict'
              : error.status === 400
                ? 'errors.invalid'
                : 'errors.failed';
  return {
    key,
    values,
    reason,
    status: error.status,
    requestId: error.requestId,
    metadata,
  };
}
