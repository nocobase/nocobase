import type { AuthorizationContext } from '@nocobase/app-plugin-authorization/server';
import type { AccessCheck } from '@nocobase/authorization/core/access';
import type { DatabaseConnection, FilterNode } from '@nocobase/db';
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';
import type {
  DepartmentNamesQuery,
  DepartmentNamesResult,
  DepartmentOptionsQuery,
  DepartmentOptionsResult,
} from '../shared/business.js';

export * from './routes/business-schemas.js';

export interface DepartmentScopeRequest {
  /** Use this request's policy for read-side lookups. Resolve permissions before opening a write transaction. */
  authorization: AuthorizationContext;
  userId: string;
  membershipIds: readonly string[];
  /** Untrusted row ID. Check the source row under the application's policy. */
  recordId?: string;
  /** Untrusted IDs for one batch of labels. Never grant these without a policy check. */
  requestedIds?: readonly string[];
  connection: DatabaseConnection;
}

export interface DepartmentAccess {
  /** Selectable active departments. */
  ids: readonly string[];
  /** Additional labels only, including revoked IDs from records the caller may read. */
  labelIds?: readonly string[];
}

export type DepartmentAccessResolver = (
  request: DepartmentScopeRequest,
) => DepartmentAccess | Promise<DepartmentAccess>;

export type DepartmentSource = { action: AccessCheck<'resource'> } & (
  | {
      scenario: 'filter';
      scope: 'memberships' | 'membershipsAndBelow' | DepartmentAccessResolver;
    }
  | { scenario: 'create'; scope?: DepartmentAccessResolver }
  | { scenario: 'transfer'; scope: DepartmentAccessResolver }
  | { scenario: 'admin' }
);

/** Request-local. Resolve before opening a transaction. Never cache or share across requests. */
export interface AuthorizedDepartments {
  options(query?: DepartmentOptionsQuery): Promise<DepartmentOptionsResult>;
  names(query: DepartmentNamesQuery): Promise<DepartmentNamesResult>;
  /** AND the returned node with the business filter on a policy-bound repository. */
  filter(
    selection: unknown,
    other?: FilterNode,
  ): Promise<FilterNode | undefined>;
  /** Re-read live eligibility inside the write transaction. Only creation can default to the primary department. */
  requireSelection(
    connection: DatabaseConnection,
    departmentId: string | undefined,
    recordId?: string,
  ): Promise<string>;
}

export interface BusinessDepartments {
  register(source: string, definition: DepartmentSource): void;
  authorize(
    context: AuthorizationContext,
    source: string,
  ): Promise<AuthorizedDepartments>;
}

export const businessDepartmentsToken: ServiceToken<BusinessDepartments> =
  createServiceToken<BusinessDepartments>(
    '@nocobase/app-plugin-organization/business',
  );
