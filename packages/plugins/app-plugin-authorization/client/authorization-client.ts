import type { ApiClient } from '@nocobase/app-client';
import type {
  AuthorizationSnapshot,
  ResourceRef,
} from '@nocobase/authorization/core';

export type {
  AuthorizationPermission,
  AuthorizationSnapshot,
  RecordSelection,
  ResourceRef,
} from '@nocobase/authorization/core';

export interface AuthorizationCheck {
  resource: ResourceRef;
  action: string;
}

/**
 * A check, or `'unrestricted'` to require unrestricted access, such as root's.
 * Nothing grants `'unrestricted'`; it holds only when the snapshot is unrestricted.
 */
type Check = AuthorizationCheck | 'unrestricted';
export type AuthorizationRequirement = Check | readonly Check[];

export interface PermissionGrantAction {
  action: string;
  policy?: Readonly<Record<string, unknown>> & { type: string };
}

export interface PermissionGrant {
  resource: { type: string; id: string };
  actions: readonly PermissionGrantAction[];
}

export type PermissionSetWriteOperation =
  'create' | 'update' | 'updateTitle' | 'delete' | 'assign' | 'revoke';

export interface PermissionSetProtection {
  owner: string;
  allow: readonly PermissionSetWriteOperation[];
  /** Subject types the set may be assigned to. Absent means any. */
  assignableTo?: readonly string[];
}

export interface PermissionSet {
  readonly revision?: string;
  key: string;
  title?: string | { key: string; ns: string };
  grants: readonly PermissionGrant[];
  /** Present when the set is protected; `allow` lists what the generic API may still do. */
  readonly protection?: PermissionSetProtection;
  /** True when holding this set grants unrestricted access. */
  readonly unrestricted?: boolean;
}

export interface PermissionSetAssignment {
  id: string;
  subject: { type: string; id: string };
  permissionSet: string;
}

export interface PermissionSetInput {
  readonly expectedRevision?: string;
  key: string;
  title?: string | { key: string; ns: string };
  grants: readonly PermissionGrant[];
}

export interface PermissionAssignmentInput {
  subject: { type: string; id: string };
}

/** A title as the server sends it. */
export type LocalizedText =
  string | { key: string; ns?: string; defaultValue?: string };

/** One grantable action as the server sends it. */
interface OptionsActionResponse {
  name: string;
  title: LocalizedText;
  description?: LocalizedText;
  risk?: 'sensitive' | 'high';
  /** Why only a person may take it: no credential, nor an agent acting for a person, holds it. */
  humanOnly?: LocalizedText;
  /** Composites only: page ids whose access the role editor turns this action on with. */
  requires?: readonly string[];
  agentDefault?: boolean;
  defaultFor?: readonly string[];
}

/** What every `options` route answers. */
export interface AuthorizationOptionsResponse {
  readonly sections: readonly {
    name: string;
    title: LocalizedText;
    order: number;
    subsections: readonly {
      name: string;
      title: LocalizedText;
      /** Set when the client supplies the resources, such as pages. */
      recordType?: { type: string; actions: readonly OptionsActionResponse[] };
      resources: readonly {
        type: string;
        id: string;
        title: LocalizedText;
        description?: LocalizedText;
        group?: string;
        /** Composites only: page ids the actions are used on. */
        surface?: string;
        pageLinks?: import('@nocobase/authorization/core').ResourceDefinition['usedOn'];
        usedOn?: readonly string[];
        actions: readonly OptionsActionResponse[];
        dataScopes?: Readonly<
          Record<
            string,
            readonly {
              key: string;
              title: LocalizedText;
              collection: string;
              fields: readonly string[];
              recordAccess: readonly string[];
              wideDefault?: boolean;
              defaultValue?: string;
            }[]
          >
        >;
      }[];
    }[];
  }[];
  readonly resourceGroups?: readonly {
    name: string;
    title: LocalizedText;
    parent?: string;
    order?: number;
  }[];
  readonly subjectTypes: readonly {
    type: string;
    title: LocalizedText;
    selection: { type: 'fixed'; id: string } | { type: 'collection' };
  }[];
  readonly recordAccess: readonly {
    key: string;
    title: LocalizedText;
    description?: LocalizedText;
    collections: readonly string[];
  }[];
  /** The registered collections; `title` is the one given to `authz.database.collections.add`. */
  readonly collections: readonly {
    name: string;
    title?: LocalizedText;
    fields: readonly string[];
    /** Strategies applicable to this table in a data rule editor. */
    recordAccess?: readonly string[];
  }[];
}

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
}

/** One data scope of a composite action, as the workspace edits it. */
export interface DataScopeOption {
  key: string;
  label: string;
  collection: string;
  collectionFields: readonly string[];
  /** `''` selects nothing: only default access and sharing apply. */
  defaultValue: string;
  /** `''` first, then the record access this scope offers. */
  options: readonly SelectOption[];
}

export interface ResourceOption extends SelectOption {
  /** The resource type grants store; never displayed. */
  type: string;
  searchText?: string;
  group?: string;
  actions?: readonly SelectOption[];
  /** Composite items only: the data scopes of each action. */
  dataScopes?: Readonly<Record<string, readonly DataScopeOption[]>>;
}

export interface ResourceGroupOption extends SelectOption {
  children?: readonly ResourceGroupOption[];
}

/** A left-side entry: its resources, grouped by `groups`. */
export interface SubsectionOption {
  value: string;
  label: string;
  /** Set when the client supplies the resources, such as `page`. */
  recordType?: string;
  /** The record type's actions, else every action its resources name. */
  actions: readonly SelectOption[];
  groups: readonly ResourceGroupOption[];
  resources: readonly ResourceOption[];
}

/** A left-side heading. */
export interface SectionOption {
  value: string;
  label: string;
  order: number;
  subsections: readonly SubsectionOption[];
}

export interface DatabaseCollectionOption {
  name: string;
  fields: readonly string[];
}

export interface SubjectTypeOption extends SelectOption {
  selection?: { type: 'fixed'; id: string } | { type: 'collection' };
}

export interface SubjectOption {
  id: string;
  /** Plain text, or a `{ key, ns }` descriptor rendered in the viewer's language. */
  title: LocalizedText;
  description?: LocalizedText;
}

/** The workspace model an `options` response is localized into. */
export interface AuthorizationOptions {
  sections: readonly SectionOption[];
  subjectTypes: readonly SubjectTypeOption[];
  collections: readonly DatabaseCollectionOption[];
  recordAccess: readonly SelectOption[];
}

export interface AuthorizationRecordOption {
  id: string;
  label: string;
  description?: string;
}

export interface AuthorizationSubject {
  type: string;
  id: string;
}

/** One reason a decision came out as it did, as the core gave it. */
export interface AuthorizationReason {
  code: string;
  message: string;
  /** The plugin the reason came from; absent when the core itself said it. */
  plugin?: string;
  details?: Readonly<Record<string, unknown>>;
}

export type AuthorizationEffect = 'permit' | 'conditional' | 'deny';

/** What the core decided, with why, and what it holds for when conditional. */
export interface AuthorizationDecision {
  checks?: readonly AuthorizationInspection[];
  effect: AuthorizationEffect;
  conditions?: Readonly<Record<string, unknown>> & { type: string };
  reasons: readonly AuthorizationReason[];
}

export interface AuthorizationInspectInput {
  subject: AuthorizationSubject;
  resource: { type: string; id: string };
  action: string;
}

export interface AuthorizationInspection {
  resource: { type: string; id: string };
  action: string;
  decision: AuthorizationDecision;
}

/** What a subject's stored grants cover, without deciding any of them. */
export interface ConfiguredAccess {
  unrestricted: boolean;
  types: readonly string[];
  resources: readonly { type: string; id: string }[];
  /** The subjects the principal inherits, as a request would resolve them. */
  identity?: { subjects: readonly AuthorizationSubject[] };
  /** Each effective set with the assignments that bring it; none for a default set. */
  sets?: readonly ConfiguredPermissionSet[];
  /** For a credential subject, such as an API key: what it adds on top of its holder's roles. */
  credential?: ConfiguredCredential;
}

/** What a credential, such as an API key, adds on top of the roles of the identity it acts as. */
export interface ConfiguredCredential {
  keyId: string;
  /** The subject it acts as, whose roles and data rules apply. */
  holder: AuthorizationSubject;
  /** A disabled or expired credential allows nothing. */
  state: 'active' | 'disabled' | 'expired';
  expiresAt: string | null;
  /** It acts as no person: rules adding records counted from "me" add none for it. */
  personless: boolean;
  /** What it covers, with the record scopes it keeps; null when it narrows no action. */
  permissions:
    | readonly {
        resource: { type: string; id: string };
        actions: readonly {
          action: string;
          policy?: Readonly<Record<string, unknown>>;
        }[];
      }[]
    | null;
  /** The records a business is limited to. */
  objects: Readonly<Record<string, readonly string[]>>;
}

/** What is wrong with a stored grant, named so the page can say it in the reader's language. */
export type StoredGrantIssueCode =
  'UNKNOWN_ACTION' | 'INVALID_POLICY' | 'INVALID_WRITE_GRANT';

/** What Permission check's configuration health reads from the server. */
export interface ConfigurationHealth {
  /** Stored grants that no longer apply, such as an action a resource no longer declares. */
  readonly storedGrants: readonly {
    readonly permissionSet: string;
    readonly title?: LocalizedText;
    readonly resource?: { readonly type: string; readonly id: string };
    readonly action?: string;
    /** Where in the set's grants a write grant's problem is, when no resource is named. */
    readonly field?: string;
    readonly code?: StoredGrantIssueCode;
    readonly reason: string;
    /** `reason` as a code and the names in it, when the server knows the problem. */
    readonly problem?: unknown;
  }[];
  /** Registered resources placed in no section of the workspace. */
  readonly unplaced: readonly { readonly type: string; readonly id: string }[];
}

export interface ConfiguredPermissionSet {
  key: string;
  title?: PermissionSet['title'];
  /** The set is its owner's implementation detail, such as a system key's own set, not a role. */
  hidden?: boolean;
  /** The principal itself for a direct assignment, else an inherited subject. */
  sources: readonly AuthorizationSubject[];
}

export interface SubjectPage {
  items: readonly SubjectOption[];
  total: number;
}

interface DataResponse<T> {
  data: T;
}

interface ListResponse<T> {
  data: readonly T[];
  meta: { page: number; pageSize: number; total: number };
}

/** Session-scoped access to `/api/authorization`. */
export class AuthorizationClient {
  private cached?: Promise<AuthorizationSnapshot>;
  private currentRevision = 0;
  private waitUntilReady: () => Promise<void> = () => Promise.resolve();
  private inFlight?: Promise<DataResponse<AuthorizationSnapshot> | undefined>;

  /** Coordinate the initial permission read with acknowledged subscription readiness. */
  waitForRealtime(wait: () => Promise<void>): void {
    this.waitUntilReady = wait;
  }
  private readonly invalidationListeners = new Set<() => void>();

  constructor(private readonly api: ApiClient) {}

  /** Whether the session's snapshot permits the check. */
  async can(requirement: AuthorizationRequirement): Promise<boolean> {
    const snapshot = await this.snapshot();
    const allows = (check: Check): boolean => {
      if (check === 'unrestricted') return snapshot.unrestricted === true;
      const { resource, action } = check;
      const matches = (
        permission: AuthorizationSnapshot['permissions'][number],
      ) =>
        permission.resource.type === resource.type &&
        (permission.resource.id === '*' ||
          permission.resource.id === resource.id) &&
        permission.actions.includes(action);
      if (snapshot.denied?.some(matches)) return false;
      return snapshot.unrestricted || snapshot.permissions.some(matches);
    };
    return typeof requirement === 'string' || 'resource' in requirement
      ? allows(requirement)
      : requirement.some(allows);
  }

  /** `GET authorization/permissions`, cached until `invalidate()`. */
  snapshot(): Promise<AuthorizationSnapshot> {
    if (!this.cached) {
      const response = (this.inFlight ?? Promise.resolve())
        .catch(() => undefined)
        .then(() => this.waitUntilReady())
        .then(() =>
          this.cached === request
            ? this.api.request<DataResponse<AuthorizationSnapshot>>({
                path: 'authorization/permissions',
              })
            : undefined,
        );

      this.inFlight = response;
      const request: Promise<AuthorizationSnapshot> = response.then(
        (response) =>
          this.cached === request && response ? response.data : this.snapshot(),
        (error: unknown) => {
          // A request from an earlier session must not evict its successor.
          if (this.cached !== request) return this.snapshot();
          this.cached = undefined;
          throw error;
        },
      );
      this.cached = request;
    }
    return this.cached;
  }

  /** Changes whenever the snapshot is invalidated. */
  revision(): number {
    return this.currentRevision;
  }

  /** Drop the previous identity's queue without waiting for its HTTP response. */
  resetSession(): void {
    this.inFlight = undefined;
    this.invalidate();
  }

  invalidate(): void {
    this.cached = undefined;
    this.currentRevision += 1;
    for (const listener of this.invalidationListeners) listener();
  }

  onInvalidated(listener: () => void): () => void {
    this.invalidationListeners.add(listener);
    return () => {
      this.invalidationListeners.delete(listener);
    };
  }

  listPermissionSets(): Promise<readonly PermissionSet[]> {
    return this.get('authorization/permissionSets');
  }

  getPermissionSet(key: string): Promise<PermissionSet> {
    return this.get(`authorization/permissionSets/${encodeURIComponent(key)}`);
  }

  createPermissionSet(
    input: PermissionSetInput,
    idempotencyKey?: string,
  ): Promise<PermissionSet> {
    return this.send(
      'authorization/permissionSets',
      'POST',
      input,
      idempotencyKey,
    );
  }

  updatePermissionSet(
    key: string,
    input: Partial<PermissionSetInput>,
    idempotencyKey?: string,
  ): Promise<PermissionSet> {
    return this.send(
      `authorization/permissionSets/${encodeURIComponent(key)}`,
      'PATCH',
      input,
      idempotencyKey,
    );
  }

  async deletePermissionSet(
    key: string,
    idempotencyKey?: string,
  ): Promise<void> {
    await this.api.request({
      path: `authorization/permissionSets/${encodeURIComponent(key)}`,
      method: 'DELETE',
      ...(idempotencyKey
        ? { headers: { 'Idempotency-Key': idempotencyKey } }
        : {}),
    });
  }

  /** The sets a subject holds. */
  getEffective(
    subject: AuthorizationSubject,
  ): Promise<readonly PermissionSet[]> {
    return this.api
      .request<DataResponse<readonly PermissionSet[]>>({
        path: 'authorization/permissionSets',
        query: { subjectType: subject.type, subjectId: subject.id },
      })
      .then((response) => response.data);
  }

  listAssignments(
    permissionSet: string,
  ): Promise<readonly PermissionSetAssignment[]> {
    return this.get(
      `authorization/permissionSets/${encodeURIComponent(permissionSet)}/assignments`,
    );
  }

  assign(
    permissionSet: string,
    input: PermissionAssignmentInput,
  ): Promise<PermissionSetAssignment> {
    return this.send(
      `authorization/permissionSets/${encodeURIComponent(permissionSet)}/assignments`,
      'POST',
      input,
    );
  }

  async revoke(permissionSet: string, assignmentId: string): Promise<void> {
    await this.api.request({
      path: `authorization/permissionSets/${encodeURIComponent(permissionSet)}/assignments/${encodeURIComponent(assignmentId)}`,
      method: 'DELETE',
    });
  }

  /** `GET authorization/<path>/options`; `path` is the surface, such as `permissionSets`. */
  loadOptions(path: string): Promise<AuthorizationOptionsResponse> {
    return this.get(`authorization/${path}/options`);
  }

  /** Subjects of one type, from the surface's own directory route. */
  listSubjects(
    path: string,
    type: string,
    query: { search?: string; page: number; pageSize: number },
  ): Promise<SubjectPage> {
    const { search, ...page } = query;
    return this.api
      .request<ListResponse<SubjectOption>>({
        path: `authorization/${path}/subjects/${encodeURIComponent(type)}`,
        query: { ...page, ...(search === undefined ? {} : { q: search }) },
      })
      .then((response) => ({
        items: response.data,
        total: response.meta.total,
      }));
  }

  resolveSubjects(
    path: string,
    type: string,
    ids: readonly string[],
  ): Promise<readonly SubjectOption[]> {
    return this.send(
      `authorization/${path}/subjects/${encodeURIComponent(type)}/resolve`,
      'POST',
      { ids },
    );
  }

  listRecords(
    path: string,
    collection: string,
    page: number = 1,
  ): Promise<readonly AuthorizationRecordOption[]> {
    return this.get(
      `authorization/${path}/records/${encodeURIComponent(collection)}`,
      { page, pageSize: 100 },
    );
  }

  /** What one subject may do on one resource, and why. */
  inspect(input: AuthorizationInspectInput): Promise<AuthorizationDecision> {
    return this.send('authorization/inspector/decide', 'POST', input);
  }

  inspectBatch(
    subject: AuthorizationSubject,
    checks: readonly Omit<AuthorizationInspectInput, 'subject'>[],
  ): Promise<readonly AuthorizationInspection[]> {
    return this.send('authorization/inspector/batchDecide', 'POST', {
      subject,
      checks,
    });
  }

  /** Of `ids`, the records of a composite action's data scope `subject` reaches as decided now. */
  inspectRecords(
    subject: AuthorizationSubject,
    input: {
      readonly resource: { readonly type: string; readonly id: string };
      readonly action: string;
      readonly scope: string;
      readonly ids: readonly string[];
    },
  ): Promise<{ readonly reached: readonly string[] }> {
    return this.send('authorization/inspector/records', 'POST', {
      subject,
      ...input,
    });
  }

  /** Stored grants that no longer apply and resources placed nowhere, as start-up reports them. */
  inspectHealth(): Promise<ConfigurationHealth> {
    return this.get('authorization/inspector/health');
  }

  inspectConfigured(subject: AuthorizationSubject): Promise<ConfiguredAccess> {
    return this.api
      .request<DataResponse<ConfiguredAccess>>({
        path: 'authorization/inspector/configuredAccess',
        query: { subjectType: subject.type, subjectId: subject.id },
      })
      .then((response) => response.data);
  }

  private get<T>(
    path: string,
    query?: Readonly<Record<string, string | number>>,
  ): Promise<T> {
    return this.api
      .request<DataResponse<T>>({ path, ...(query ? { query } : {}) })
      .then((response) => response.data);
  }

  private send<T>(
    path: string,
    method: 'POST' | 'PATCH',
    value: unknown,
    idempotencyKey?: string,
  ): Promise<T> {
    return this.api
      .request<DataResponse<T>>({
        path,
        method,
        json: value,
        ...(idempotencyKey
          ? { headers: { 'Idempotency-Key': idempotencyKey } }
          : {}),
      })
      .then((response) => response.data);
  }
}
