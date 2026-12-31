/**
 * The document lifecycle (`docs/approval/spec/engine.md` section 2): seven document states and eight transitions, on
 * the documents table (`architecture.md` section 3.1, `data-model.md` section 4.1); business collections are never
 * touched. The lifecycle only holds the
 * document state; the flow between nodes is the engine's second layer, which hooks in through
 * {@link ApprovalLifecycleHooks}.
 */
import {
  defineLifecycle,
  type EnterStateHookContext,
  type EffectDefinition,
  type GuardVerdict,
  type Lifecycle,
  type LifecycleRecord,
  type StateHookContext,
  type TransitionContext,
} from '@nocobase/lifecycle';

import {
  COLLECTIONS,
  DOCUMENT_LIFECYCLE,
  LIFECYCLE_VERSION,
  lifecycleDefinitionName,
} from '../../shared/names.js';

export const DOCUMENT_STATES = [
  'draft',
  'running',
  'returned',
  'approved',
  'rejected',
  'withdrawn',
  'terminated',
] as const;

export type DocumentState = (typeof DOCUMENT_STATES)[number];

export const FINAL_STATES: readonly DocumentState[] = [
  'approved',
  'rejected',
  'withdrawn',
  'terminated',
];

/** A row of `approvalFlowDocuments` (data-model.md section 4.1). */
/** A row of the documents table (data-model.md section 4.1). */
export interface DocumentFields {
  readonly ext?: {
    trustedPeople?: string[];
    pluginStart?: import('../node-types.js').PluginStart;
  } | null;
  /** The source of a document a plugin started, stored apart from `ext` so queries can filter on it. */
  readonly pluginSource?: string | null;
  readonly id: string | number;
  readonly approvalKey: string;
  readonly refKey: string | null;
  /** The number its first submission took (`numbering` in approval.json); null on drafts and unnumbered documents. */
  readonly documentNo?: string | null;
  /** `<approvalKey>:<documentNo>`, which a unique index keeps unique within the approval. */
  readonly documentNoKey?: string | null;
  readonly writeBackResults?:
    readonly import('../../shared/hooks.js').WriteBackResult[] | null;
  readonly data: string;
  readonly applicantId: string;
  readonly versionId: string | number | null;
  readonly runId: string | number | null;
  readonly status: DocumentState;
  readonly statusChangedAt: string | Date | null;
  readonly lifecycleVersion: number;
  readonly lifecycle: string;
  readonly title: string;
  readonly localizedTitles?: Readonly<Record<string, string>> | null;
  readonly createdAt: string | Date;
  readonly updatedAt: string | Date;
}

/** A document as its lifecycle sees it. */
export type DocumentRow = DocumentFields & LifecycleRecord;

/** Whether a plugin left this draft for its applicant to complete. Lists and counts apply the same condition. */
export function isPluginDraft(
  document: Pick<DocumentFields, 'status' | 'pluginSource'>,
): boolean {
  return document.status === 'draft' && document.pluginSource != null;
}

export interface ApprovalLifecycleTypes {
  record: DocumentRow;
  state: DocumentState;
}

export type ApprovalTransition =
  | 'submit'
  | 'withdraw'
  | 'cancel'
  | 'cancelByNode'
  | 'resubmit'
  | 'approve'
  | 'reject'
  | 'return'
  | 'terminate';

/**
 * What the engine plugs into the document lifecycle. The hooks are read when they run, so the engine may install
 * them after the lifecycles are registered.
 */
export interface ApprovalLifecycleHooks {
  /** Who may fire a transition people fire, and when; the engine answers from the run and the version. */
  guard?(
    transition: ApprovalTransition,
    context: TransitionContext<ApprovalLifecycleTypes>,
  ): GuardVerdict | Promise<GuardVerdict>;
  /** Starts a run on entering `running`, from `submit` or `resubmit`. */
  enterRunning?(
    context: EnterStateHookContext<ApprovalLifecycleTypes>,
  ): void | Promise<void>;
  /** Cancels what is left of the run when a document leaves `running`. */
  leaveRunning?(
    context: StateHookContext<ApprovalLifecycleTypes>,
  ): void | Promise<void>;
}

const TRANSITIONS: Readonly<
  Record<
    ApprovalTransition,
    {
      readonly from: DocumentState | readonly DocumentState[];
      readonly to: DocumentState;
      readonly manual: boolean;
    }
  >
> = {
  submit: { from: 'draft', to: 'running', manual: true },
  // The applicant takes the document back to change it; `cancel` is what ends it.
  withdraw: { from: 'running', to: 'returned', manual: true },
  cancelByNode: { from: 'running', to: 'withdrawn', manual: false },
  cancel: { from: 'returned', to: 'withdrawn', manual: true },
  resubmit: { from: 'returned', to: 'running', manual: true },
  approve: { from: 'running', to: 'approved', manual: false },
  reject: { from: 'running', to: 'rejected', manual: false },
  return: { from: 'running', to: 'returned', manual: false },
  terminate: { from: ['running', 'returned'], to: 'terminated', manual: true },
};

/** The document lifecycle. */
export function documentLifecycle(
  hooks: () => ApprovalLifecycleHooks = () => ({}),
  outbox?: EffectDefinition<ApprovalLifecycleTypes>,
): Lifecycle<ApprovalLifecycleTypes> {
  const lifecycle = defineLifecycle<ApprovalLifecycleTypes>({
    name: lifecycleDefinitionName(),
    key: DOCUMENT_LIFECYCLE,
    version: LIFECYCLE_VERSION,
    collection: COLLECTIONS.documents,
    definitionField: 'lifecycle',
    stateField: 'status',
    changedAtField: 'statusChangedAt',
    versionField: 'lifecycleVersion',
    initial: 'draft',
    states: DOCUMENT_STATES.map((name) => ({
      name,
      ...(FINAL_STATES.includes(name) ? { final: true } : {}),
    })),
    transitions: Object.fromEntries(
      Object.entries(TRANSITIONS).map(([name, transition]) => [
        name,
        {
          from: transition.from,
          to: transition.to,
          manual: transition.manual,
          guard: (context: TransitionContext<ApprovalLifecycleTypes>) =>
            hooks().guard?.(name as ApprovalTransition, context) ?? true,
        },
      ]),
    ),
    onEnterState: {
      running: (context) => hooks().enterRunning?.(context),
    },
    onLeaveState: {
      running: (context) => hooks().leaveRunning?.(context),
    },
  });
  // Outbox work is queued explicitly by the hook that ran, including actions
  // that leave the document in its current state.
  return outbox
    ? {
        ...lifecycle,
        effects: new Map([...lifecycle.effects, [outbox.name, outbox]]),
      }
    : lifecycle;
}
