/**
 * `@nocobase/app-plugin-approvals/hooks`: what an approval's `hooks/*.ts` imports (`docs/approval/spec/hooks.md` sections 2
 * and 5): `defineHook`, the types of the hooks and their `ctx`, and null-safe helpers. It is pure and has no
 * dependencies, because it is bundled into every compiled `hooks/*.ts` and runs in the server's QuickJS sandbox. A
 * published helper never changes its behaviour: a version compiled again after an upgrade must give the results it
 * gave before, so a new behaviour is a new function.
 */

// ---- Hooks (hooks.md section 5) --------------------------------------------------------------------------------

/** A person a hook reads: the applicant, an assignee, the actor. */
export interface UserRef {
  readonly id: string;
  readonly nickname?: string;
}

export type FieldChanges<V> = Partial<{
  readonly [K in keyof V]: {
    readonly from: V[K] | undefined;
    readonly to: V[K] | undefined;
    readonly computed?: boolean;
  };
}>;

type Row = Record<string, unknown>;
type Filter = Readonly<Record<string, string | number | boolean | null>>;

export interface RecordQuery {
  readonly filter?: Filter;
  readonly fields?: readonly string[];
  readonly sort?: readonly {
    readonly field: string;
    readonly direction?: 'asc' | 'desc';
  }[];
}

export interface HookReadRepository {
  findOne(query: RecordQuery): Promise<Row | null>;
  findMany(
    query: RecordQuery & { readonly limit: number },
  ): Promise<readonly Row[]>;
  count(query?: { readonly filter?: Filter }): Promise<number>;
  exists(query?: { readonly filter?: Filter }): Promise<boolean>;
}

export interface HookWriteRepository extends HookReadRepository {
  createOne(options: {
    readonly values: Row;
  }): Promise<{ readonly record: Row }>;
  upsertOne(options: {
    readonly filter: Filter;
    readonly create: Row;
    readonly update: Row;
  }): Promise<{ readonly record: Row }>;
  updateMany(options: {
    readonly filter?: Filter;
    readonly values: Row;
  }): Promise<{ readonly updatedCount: number }>;
  deleteMany(options?: {
    readonly filter?: Filter;
  }): Promise<{ readonly deletedCount: number }>;
}

type Queued = Promise<{ readonly effectId: string }>;
interface HookOutboxRepository {
  createOne(options: Parameters<HookWriteRepository['createOne']>[0]): Queued;
  updateMany(options: Parameters<HookWriteRepository['updateMany']>[0]): Queued;
  upsertOne(options: Parameters<HookWriteRepository['upsertOne']>[0]): Queued;
  deleteMany(
    options?: Parameters<HookWriteRepository['deleteMany']>[0],
  ): Queued;
}

interface HookConnection {
  repository(name: string): HookReadRepository;
}

export interface HookDatabase<Repository extends HookReadRepository> {
  repository(name: string): Repository;
  connection(name: string): Repository extends HookWriteRepository
    ? HookConnection & {
        outbox(collection: string): HookOutboxRepository;
      }
    : HookConnection;
}

/** The generated approval environment supplies the current application's function signatures. */
declare const functionTypes: unique symbol;
export interface ApprovalFunctionTypes {
  readonly [functionTypes]?: never;
}

type ApprovalFunctionName = Extract<keyof ApprovalFunctionTypes, string>;

type CallApprovalFunction = ApprovalFunctionName extends never
  ? (name: string, args: unknown) => Promise<unknown>
  : <Name extends ApprovalFunctionName>(
      name: Name,
      args: ApprovalFunctionTypes[Name] extends { args: infer Args }
        ? Args
        : never,
    ) => Promise<
      ApprovalFunctionTypes[Name] extends { result: infer Result }
        ? Result
        : never
    >;

export interface BaseContext<V> {
  readonly db: HookDatabase<HookReadRepository>;
  readonly fn: CallApprovalFunction;
  /** The moment on the actual node, e.g. `'beforeStart'`, `'node.fin.beforeAct'`, `'afterEnd'`. */
  readonly event: string;
  readonly values: Readonly<V>;
  readonly initialValues: Readonly<V>;
  readonly changes: Readonly<FieldChanges<V>>;
  readonly idempotencyKey: string;
  readonly document: {
    readonly id: string;
    readonly title: string;
    readonly refKey: string | null;
    /** Its number, which the first submission takes; null before that and on approvals without `numbering`. */
    readonly documentNo: string | null;
    readonly applicant: UserRef;
    readonly status: string;
    /** The version the document is locked to. */
    readonly version: number;
    /** Which run of the document, from 1. */
    readonly run: number;
  };
  readonly actor:
    | (UserRef & { readonly departmentId?: string | null })
    | { readonly system: true };
  /** The server's time, as an ISO string: the sandbox has no clock of its own. */
  readonly now: string;
  readonly locale: string;
  /** A text of the package's `locales/`, in `locale`, falling back to the default language. */
  t(key: string, vars?: Record<string, unknown>): string;
  readonly log: {
    info(message: string, details?: Record<string, unknown>): void;
    warn(message: string, details?: Record<string, unknown>): void;
    error(message: string, details?: Record<string, unknown>): void;
  };
}

export interface StartContext<V> extends BaseContext<V> {
  readonly resubmit: boolean;
}

export interface HookSeatFields {
  readonly [functionTypes]?: never;
}
export interface HookSeatActions {
  readonly [functionTypes]?: never;
}
/** The `ctx.action` values an extension's task actions report, augmented by the extension. */
export interface HookActions {
  readonly [functionTypes]?: never;
}
/** What an extension adds to `ctx` of `beforeAct` and `afterAct`. */
export interface HookActFields {
  readonly [functionTypes]?: never;
}
/** The keys of an extension's automatic decisions, reported as `auto`. */
export interface HookAutoDecisions {
  readonly [functionTypes]?: never;
}

/** The types of the approval's plugin steps with hooks and their outcomes, generated from flow.json. */
export interface HookNodeTypes {
  readonly [functionTypes]?: never;
}

export interface NodeContext<V> extends BaseContext<V> {
  readonly node: {
    readonly key: string;
    readonly type: Extract<
      'approve' | 'handle' | 'cc' | keyof HookNodeTypes,
      string
    >;
    readonly name: string;
    readonly policy?: {
      readonly name: string;
      readonly settings: Readonly<Record<string, unknown>>;
    };
    readonly verdict?: import('../server/engine/policies.js').Verdict;
  };
  /** Which time the node is entered in this run, from 1. */
  readonly round: number;
  readonly assignees: readonly (UserRef &
    HookSeatFields & {
      readonly vacant: boolean;
    })[];
}

export type AutoAction =
  false | Extract<'applicant' | 'empty' | keyof HookAutoDecisions, string>;

export interface ActContext<V> extends NodeContext<V>, HookActFields {
  readonly task: HookSeatFields & {
    readonly id: string;
    readonly user: UserRef | null;
    readonly order?: number;
    readonly kind: 'main' | 'addsign';
    readonly addedBy?: UserRef;
  };
  readonly action:
    | 'approve'
    | 'reject'
    | 'done'
    | 'return'
    | Extract<'autoApprove' | keyof (HookSeatActions & HookActions), string>;
  readonly comment: string | null;
  /** Whom a return (a node key or `'applicant'`) goes to, or the people an extension's action names. */
  readonly target?: {
    readonly node?: string;
    readonly user?: UserRef;
    readonly users?: readonly UserRef[];
  };
  readonly progress: {
    readonly total: number;
    readonly approved: number;
    readonly pending: number;
  };
  /** Whether this action concludes the node. */
  readonly completes: boolean;
  readonly auto: AutoAction;
}

export interface LeaveContext<V> extends NodeContext<V> {
  /**
   * `cancelled`: the applicant withdrew the document, which may come back as a new round, or it was terminated. A step
   * that holds others is also cancelled when one of them returns the document, with that return's `target`. A plugin
   * step reports its own outcomes too.
   */
  readonly outcome: Extract<
    | 'approved'
    | 'rejected'
    | 'returned'
    | 'cancelled'
    | HookNodeTypes[keyof HookNodeTypes],
    string
  >;
  /** Where a return goes: a node key or `'applicant'`. */
  readonly target?: { readonly node: string };
  readonly actions: readonly {
    readonly user: UserRef | null;
    readonly action: string;
    readonly comment: string | null;
    readonly at: string | null;
    readonly auto: AutoAction;
    readonly status: 'done' | 'cancelled';
  }[];
}

export interface EndContext<V> extends BaseContext<V> {
  /** `withdrawn`: the applicant canceled it for good; withdrawing to change it does not end it. */
  readonly outcome: 'approved' | 'rejected' | 'withdrawn' | 'terminated';
  /** Why it was terminated. */
  readonly comment: string | null;
}

declare const rejection: unique symbol;
/** What `ctx.reject` returns, for a blocking hook to return. */
export interface Rejection {
  readonly [rejection]: true;
}

export interface RejectInput<V> {
  /** A sub-table's column is `'items.qty'`, with `row`. */
  readonly field?: (keyof V & string) | `${string}.${string}`;
  readonly row?: number;
  /** Take it from the locale files with `ctx.t()`. */
  readonly message: string;
}

export interface BeforeExtras<V> {
  /** The values before this operation. */
  readonly previous: Readonly<V>;
  reject(error: RejectInput<V> | readonly RejectInput<V>[]): Rejection;
}

/** A blocking hook's answer: nothing lets the operation through. */
export type BeforeResult<V> =
  void | undefined | { readonly set: Partial<V> } | Rejection;

/** A blocking hook: runs in the operation's transaction, and can refuse it or write values back. */
export type BeforeHook<V, C> = (
  ctx: C & BeforeExtras<V>,
) => BeforeResult<V> | Promise<BeforeResult<V>>;

export interface WriteBackResult {
  readonly path: string;
  readonly collection: string;
  readonly key: string | number;
}

export interface WriteBackOptions {
  /** Main collection receiving the document data. */
  readonly to: string;
  /** Map form field names to business columns, or omit a field with false. */
  readonly columns?: Readonly<Record<string, string | false>>;
  /** Destination key when the collection does not use its primary key. */
  readonly key?: string;
  /** Child table column that links rows to a parent. */
  readonly parentKey?: string;
  /** Existing or newly created parent key. The dependent filter can supply it. */
  readonly parent?: string | number;
  /** Top-level selected field whose snapshot guards an update of new-data fields. */
  readonly existing?: string;
}

type DeliveryOptions = { readonly optional?: boolean | undefined };
// Map the actual fields so interfaces like UserRef need no string index signature.
type DeliveryArgument<T> = T extends string | number | boolean | null
  ? T
  : T extends (...args: never[]) => unknown
    ? never
    : T extends object
      ? { [K in keyof T]: K extends symbol ? never : DeliveryArgument<T[K]> }
      : never;
type EnqueueApprovalFunction = ApprovalFunctionName extends never
  ? <Input>(
      name: string,
      args: Input & DeliveryArgument<Input>,
      options?: DeliveryOptions,
    ) => Promise<void>
  : <
      Name extends ApprovalFunctionName,
      Input extends (ApprovalFunctionTypes[Name] extends { args: infer Args }
        ? Args
        : never),
    >(
      name: Name,
      args: Input & DeliveryArgument<Input>,
      options?: DeliveryOptions,
    ) => Promise<void>;

export interface PostExtras {
  readonly enqueue: EnqueueApprovalFunction;
  readonly db: HookDatabase<HookWriteRepository>;
  setRefKey(refKey: string | null): Promise<void>;
  /** Write mapped values in this transaction and return the keys of created records. */
  writeBack(
    value: object | null | undefined,
    options: WriteBackOptions,
  ): Promise<readonly WriteBackResult[]>;
}

/** A post hook runs in the current operation transaction (D24). */
export type PostHook<C> = (
  ctx: Omit<C, 'db'> & PostExtras,
) => void | Promise<void>;

interface NodeHooks<V> {
  afterEnter?: PostHook<NodeContext<V>>;
  beforeAct?: BeforeHook<V, ActContext<V>>;
  afterAct?: PostHook<ActContext<V>>;
  afterLeave?: PostHook<LeaveContext<V>>;
}

type FunctionHooks<V, N extends string> = {
  beforeStart?: BeforeHook<V, StartContext<V>>;
  afterStart?: PostHook<StartContext<V>>;
  afterEnd?: PostHook<EndContext<V>>;
} & {
  /** Use an approve, handle or cc key from flow.json, or a plugin step's whose type has the hook. */
  [M in keyof NodeHooks<V> as `node.${N}.${M}`]?: NodeHooks<V>[M];
};

export type HookKind = 'validate' | 'compute' | 'write' | 'function' | 'custom';
export interface HookWhen {
  readonly outcome?: readonly string[];
  readonly action?: readonly string[];
  readonly summary?: string;
}

export interface HookMetadata {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly kind: HookKind;
  readonly when?: HookWhen;
}

interface EventDefinition<C, R> extends HookMetadata {
  readonly run: (ctx: C) => R;
  readonly __approvalEvent: true;
}

/** @internal Distinguish events that share the same approval operation. */
export function eventIdempotencyKey(
  operationKey: string,
  eventId: string,
): string {
  return JSON.stringify([operationKey, eventId]);
}

/** A single event module uses its moment to type the context and result. */
export function defineHook<V, M extends keyof FunctionHooks<V, string>>(
  definition: HookMetadata & {
    readonly run: NonNullable<FunctionHooks<V, string>[M]>;
  },
): HookMetadata & {
  readonly run: NonNullable<FunctionHooks<V, string>[M]>;
  readonly __approvalEvent: true;
} {
  return { ...definition, __approvalEvent: true as const };
}

export type ApprovalHooks<V, N extends string = string> = {
  [K in keyof FunctionHooks<V, N>]?: NonNullable<
    FunctionHooks<V, N>[K]
  > extends (ctx: infer C) => infer R
    ? EventDefinition<C, R>
    : never;
};

// ---- Null-safe helpers ---------------------------------------------------------------------------------------

const num = (x: unknown): number =>
  x === null || x === undefined || x === '' ? 0 : Number(x);

export function empty(x: unknown): boolean {
  return (
    x === null ||
    x === undefined ||
    x === '' ||
    (Array.isArray(x) && x.length === 0)
  );
}

export function len(x: string | readonly unknown[] | null | undefined): number {
  return x == null ? 0 : x.length;
}

export function count<T>(
  rows: readonly T[] | null | undefined,
  pred?: (row: T) => boolean,
): number {
  if (rows == null) return 0;
  return pred ? rows.filter(pred).length : rows.length;
}

/** Sums in millionths, so money values do not drift (`0.1 + 0.2`). */
export function sum<T>(
  rows: readonly T[] | null | undefined,
  pick: (row: T) => unknown,
): number {
  let total = 0;
  for (const row of rows ?? []) total += Math.round(num(pick(row)) * 1e6);
  return total / 1e6;
}

export function round(x: number | null | undefined, digits = 2): number {
  const factor = 10 ** digits;
  return Math.round(num(x) * factor) / factor;
}

/** Whole days from `a` to `b` (`YYYY-MM-DD` or ISO); null when either is empty. */
export function days(
  a: string | null | undefined,
  b: string | null | undefined,
): number | null {
  if (a == null || b == null || a === '' || b === '') return null;
  const day = (s: string): number =>
    Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
  return Math.round((day(b) - day(a)) / 86400000);
}

export function match(x: string | null | undefined, pattern: string): boolean {
  return x != null && new RegExp(pattern).test(x);
}
