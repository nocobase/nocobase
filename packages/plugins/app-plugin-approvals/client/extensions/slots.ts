import type {
  ApprovalDocument,
  ApprovalDocumentSummary,
  ApprovalTaskView,
  ApprovalEventView,
  ApprovalTaskListItem,
} from '../../shared/views.js';
import type { Operation, DocumentContribution } from './operations.js';
import type { ReactNode } from 'react';
import { createContext, useContext } from 'react';
import type { ComponentType, ReactElement } from 'react';
import type { ApprovalFlowListItem } from '../../shared/management-views.js';

/** A tab over the list of an extension's source. */
export interface CenterBoxTab {
  /** Sent to the source's `TaskBoxProvider.page` as `status`, except `all`. */
  readonly value: string;
  /** In the source's `namespace`. */
  readonly labelKey: string;
  /** Draws the number in red. */
  readonly alert?: boolean;
  /** Which of the source's totals (`TaskBoxProvider.groups`) the tab carries; `rest` is what needs nobody first. */
  readonly count?: 'count' | 'alert' | 'rest';
}

/** An entry an extension adds to the approval center's sidebar. */
export interface CenterNavItemExtension {
  /** A source's key is its `TaskBoxProvider.box`, whose `groups` give its approvals and numbers. */
  readonly key: string;
  readonly path: string;
  readonly labelKey: string;
  /**
   * The namespace of `labelKey` and of the source's empty list wording (`center.empty.<key>`,
   * `center.emptyHint.<key>`); left out, they are this plugin's keys.
   */
  readonly namespace?: string;
  readonly order?: number;
  readonly icon?: import('lucide-react').LucideIcon;
  /** The entry's number while its source reports no `groups`. */
  readonly badge?: (
    counts: Readonly<Record<string, number | undefined>>,
  ) => number | undefined;
  /** `footer` puts a plain link, such as delegation rules, at the bottom; a source stands with the lists. */
  readonly placement?: 'box' | 'footer';
  /** The tabs over the source's list, "All" (`all`) first. */
  readonly tabs?: readonly CenterBoxTab[];
}

export interface AdminSectionExtension {
  readonly key: string;
  readonly path: string;
  readonly labelKey: string;
  readonly namespace?: string;
  readonly useVisible?: () => boolean;
}

export interface VersionWorkbenchProps {
  readonly documents: ReactElement;
  readonly flowKey: string;
  readonly versionParam?: string;
  readonly tabParam?: string;
}

export interface DocumentDetailActionProps {
  readonly document: import('../../shared/views.js').ApprovalDocument;
  readonly loadAllEvents: () => Promise<
    import('../../shared/views.js').ApprovalEventView[]
  >;
  readonly busy: string | null;
  readonly setBusy: (busy: string | null) => void;
  readonly toast: (message: string) => void;
}

export interface StepRendererProps {
  readonly node: {
    readonly key: string;
    readonly ui: import('../../shared/views.js').ApprovalPageAssets | null;
    readonly uiUnavailable: boolean | undefined;
  };
  readonly state: import('../components/form-context.js').ApprovalFormState;
  readonly fallback: ReactElement;
}

export interface AdminFlowsHeaderActionProps {
  readonly flows?: readonly ApprovalFlowListItem[];
  readonly categories?: readonly string[];
  readonly emptyState?: boolean;
  readonly onRefresh: () => void;
}

export interface AdminFlowsRowActionProps {
  readonly flowKey: string;
  readonly flow?: ApprovalFlowListItem;
  readonly onRefresh: () => void;
  readonly onExportError?: (error: unknown) => void;
  /**
   * Shows a dialog for this row. A row action renders inside the row's menu, which unmounts once an item is chosen;
   * the row keeps the dialog open until it calls `close`. One dialog shows at a time.
   */
  readonly openDialog: (render: (close: () => void) => ReactNode) => void;
}

export interface AdminDocumentsActionProps {
  readonly onRefresh: () => void;
}

export interface AdminFlowStateControl {
  readonly checked: boolean;
  readonly busy: boolean;
  readonly disabled: boolean;
  readonly onChange: (enabled: boolean) => void;
}

export interface AdminFlowStateProps {
  readonly flow: ApprovalFlowListItem;
  readonly canPublish: boolean;
  /**
   * Draws the state as the list shows it: a switch for people who may publish, a read-only badge for everyone else.
   * Call it with your own state and handler, and keep your confirmation dialogs mounted beside its result.
   */
  readonly render?: (control: AdminFlowStateControl) => ReactNode;
}

export interface AdminQueueProps {
  items: ApprovalTaskListItem[];
  fixed: boolean;
  mobile: boolean;
  open: (documentId: string, op?: string) => void;
  total: number;
  more: ReactNode;
  hasMore: boolean;
  filtered: boolean;
  /** The document's approval and applicant, as the documents list words them. */
  subline: (
    document: ApprovalTaskListItem['document'],
    parts: { approval: boolean; applicant: boolean },
  ) => string;
  /** How long a task has waited, as the documents list words it. */
  formatWaited: (since: string) => string;
}
type Tone = 'done' | 'failed' | 'active' | 'note' | 'todo';
export interface TimelineRow {
  readonly key: string;
  readonly tone: Tone;
  readonly title: ReactNode;
  readonly action?: ReactNode;
  readonly badge?: ReactNode;
  readonly time?: string | null;
  readonly sub?: ReactNode;
  readonly comment?: string | null;
  readonly fields?: ReactNode;
  readonly data?: Readonly<Record<string, string>>;
}

type Person = import('../../shared/views.js').ApprovalUserRef;
/**
 * What an extension adds to a document's history. Each extension words its rows in its own namespace, so no method
 * receives this plugin's translator. A method answers `undefined` (or `null`, an empty list or an empty object) for
 * what it does not handle, and the next extension, then the plugin's own wording, answers instead.
 */
export interface HistoryExtension {
  readonly pending?: (event: ApprovalEventView) => boolean;
  seatPeople?(tasks: readonly ApprovalTaskView[]): Person[] | undefined;
  signerName?(task: ApprovalTaskView): string | undefined;
  vacantCaption?(tasks: readonly ApprovalTaskView[]): string | undefined;
  seatLines?(tasks: readonly ApprovalTaskView[]): readonly {
    readonly key: string;
    readonly text: string;
    readonly vacant: boolean;
  }[];
  readonly events?: Readonly<Partial<Record<string, Tone>>>;
  /** The statuses an extension's actions close a task with: `done` when it reads as handled, `failed` as declined. */
  readonly taskStatuses?: Readonly<Partial<Record<string, 'done' | 'failed'>>>;
  readonly moves?: ReadonlySet<string>;
  eventRow?(
    event: ApprovalEventView,
    document: ApprovalDocument,
  ): TimelineRow | null;
  taskDetails?(
    task: ApprovalTaskView,
    transfer: ApprovalEventView | undefined,
    action: string,
  ): Pick<TimelineRow, 'action' | 'badge'>;
}

type HandlingNode =
  | import('../../shared/definition.js').ApproveNode
  | import('../../shared/definition.js').HandleNode;
type Flow = import('../../shared/definition.js').Flow;

/** A setting an extension adds to a definition, as the read-only node panel shows it: a switch nobody can change. */
export interface SettingView {
  readonly key: string;
  readonly label: string;
  readonly hint?: string;
  readonly checked: boolean;
  /** Shown under the switch while it is on. */
  readonly detail?: string;
}

/** One way an approve node's people may decide that an extension's completion policy adds. */
export interface MethodOption {
  readonly value: string;
  readonly label: string;
  readonly hint: string;
}

/**
 * How the settings an extension adds to a definition read wherever the plugin describes a flow: the flow diagram, the
 * node list and the version page's read-only node panel. Each method answers `undefined` (or nothing) for what the
 * extension does not provide; without extensions only the plugin's own settings show.
 */
export interface FlowDescriber {
  readonly defaultEmpty?: string;
  /** Whom a condition of the extension's own type names; `fieldTitle` titles a form field where the form is known. */
  readonly scopeLabel?: (
    type: string,
    params: unknown,
    fieldTitle?: (name: string) => string,
  ) => string | undefined;
  /** How several people decide under a completion policy the extension provides. */
  readonly settlement?: (node: HandlingNode) => string | undefined;
  /** What the extension's settings allow at a step, as tags on its card and in its details. */
  readonly tags?: (node: HandlingNode, flow: Flow) => readonly string[];
  /** The ways of deciding an approve node may choose besides any one and everyone. */
  readonly methods?: readonly MethodOption[];
  /** Which of `methods` a node uses. */
  readonly method?: (node: HandlingNode) => string | undefined;
  /** The hint of the reject switch, when the extension's completion policy counts a rejection differently. */
  readonly rejectHint?: (node: HandlingNode) => string | undefined;
  /** The extension's rules of the whole approval. */
  readonly flowSettings?: (flow: Flow) => readonly SettingView[];
  /** The extension's settings of what a step's people can do. */
  readonly nodeSettings?: (
    node: HandlingNode,
    flow: Flow,
  ) => readonly SettingView[];
}

/** The kinds of value an extension can name (`center.event.<action>`, `center.taskStatus.<status>`, `center.auto.<reason>`). */
export type ValueKind = 'event' | 'taskStatus' | 'auto';

/** A queue on the documents page (ui.md 5.15): its tab, its badge on the section and its list. */
export type AdminQueue = {
  readonly visibleToViewers?: boolean;
  readonly label: string;
  readonly badge: (count: number) => string;
} & (
  | {
      readonly box: import('../../shared/views.js').TaskBox;
      /** Shows the tasks of the box, which the page reads. */
      readonly render: ComponentType<AdminQueueProps>;
      readonly list?: undefined;
    }
  | {
      /** The queue's name in the URL and of its count (`ApprovalExtensionRegistry.counts`). */
      readonly box: string;
      /** Reads and shows what the queue holds, for a queue of documents without tasks. */
      readonly list: ComponentType<AdminQueueListProps>;
      readonly render?: undefined;
    }
);
export interface AdminQueueListProps {
  /** The approval the page is filtered by, or an empty string. */
  readonly approvalKey: string;
  /** Whether the page shows this approval only, so its name need not be repeated. */
  readonly fixed: boolean;
  readonly mobile: boolean;
  readonly open: (documentId: string) => void;
  readonly formatWaited: (since: string) => string;
}

/** What a task's row shows besides its title, from one extension. */
export interface TaskSummary {
  badges: ReactNode[];
  /** Whom the viewer handles the task for, beside its number. */
  actingFor?: string;
  /** Stands in the row's top right corner in place of the approval's status; `alert` draws it in red. */
  status?: { label: string; alert?: boolean };
  closed?: boolean;
  open?: { op: string; taskId: string };
}

/**
 * The extension points of the approval pages. An extension plugin provides them with `ApprovalSlotContext`, reading
 * the value it wraps (`useApprovalSlots()`) and appending to it, so several extensions compose: every list keeps what
 * the previous ones contributed, and the first contribution that answers wins where only one answer can show.
 * Contributions word themselves in their own namespace; none receives this plugin's translator.
 */
export interface ApprovalClientNodeType {
  readonly type: string;
  readonly icon: import('lucide-react').LucideIcon;
  /** The classes of the icon's chip, as the built-in steps have their own; the accent colors by default. */
  readonly tone?: string;
  readonly name: string;
  readonly description: string;
  defaultConfig(): unknown;
  /** `people` are those named for the step in this environment (`envUsers` on the server). */
  summary(
    config: unknown,
    context?: { readonly people: readonly Person[] },
  ): ReactNode;
  tags?(config: unknown): readonly string[];
  /** Whom the step is for, so that the step list shows it and people missing here are found and replaced. */
  people?(
    config: unknown,
  ): readonly import('../../shared/user-scope.js').UserScopeCondition[];
  readonly Settings: ComponentType<{
    config: unknown;
    readOnly: boolean;
    onChange?: (config: unknown) => void;
    people?: readonly Person[];
  }>;
  /**
   * A step that holds child steps in `config.branches[].node`. The plugin draws them side by side on the diagram, as a
   * group in the step list and under the step in the progress and the activity; the step only words its parts.
   */
  readonly container?: {
    /** What stands over the child of `config.branches[index]`, such as its condition; `null` for nothing. */
    branchLabel(config: unknown, index: number): ReactNode;
    /** What the bar where the children meet again says, such as when the step is complete. */
    join(config: unknown): ReactNode;
  };
  activity?(event: ApprovalEventView, document: ApprovalDocument): ReactNode;
  step?(node: import('../../shared/views.js').ApprovalNodeView): string;
  /** Why the step sent the document back, on the page of whoever is to revise it; `step` without it. */
  returnReason?(
    node: import('../../shared/views.js').ApprovalNodeView,
  ): string | undefined;
  /**
   * How the step reads in the activity, instead of `step` while it waits and of `activity` for its events. The parts
   * it names replace the plugin's own; `null` hides an event another row already covers.
   */
  timelineRow?(
    entry: NodeTimelineEntry,
  ): Partial<Omit<TimelineRow, 'key' | 'data' | 'time' | 'fields'>> | null;
}
/** A row of a plugin's step in the activity. */
export interface NodeTimelineEntry {
  readonly document: ApprovalDocument;
  /** What the step recorded; left out on the row of a step that is waiting now, or of a container cut short. */
  readonly event?: ApprovalEventView;
  /** Whether `event` is the last one of its visit of the step. */
  readonly last: boolean;
  /**
   * What the plugin's `view` answers for the visit the row is about, in any round: a step passed again, or a document
   * returned and resubmitted, keeps what each visit showed.
   */
  readonly view?: unknown;
  /** The step as it is now, on its row without an event and on the last event of the current round. */
  readonly node?: import('../../shared/views.js').ApprovalNodeView | undefined;
}
export interface DocumentBanner {
  key: string;
  component: ComponentType<{ document: ApprovalDocument }>;
}
export interface ApprovalClientSlots {
  readonly nodeTypes: readonly ApprovalClientNodeType[];
  readonly documentBanners: readonly DocumentBanner[];
  readonly histories: readonly HistoryExtension[];
  readonly adminQueues: readonly AdminQueue[];
  readonly documentOperations: readonly ((
    document: ApprovalDocument,
    task: ApprovalTaskView | undefined,
    events: readonly ApprovalEventView[],
  ) => DocumentContribution)[];
  /** A label for a task that has no assignee to name, such as a vacant seat. */
  readonly taskLabels: readonly ((
    task: ApprovalTaskView,
  ) => string | undefined)[];
  readonly taskSummaries: readonly ((
    item: ApprovalTaskListItem,
    box: string,
  ) => TaskSummary | undefined)[];
  /** The badges of the viewer's own documents, in "Started by me". */
  readonly documentBadges: readonly ((
    document: ApprovalDocumentSummary,
  ) => ReactNode)[];
  /**
   * Shown above an operation's fields; every extension's confirmation shows. `discardDraft` is the operation of a
   * plugin's draft.
   */
  readonly confirmations: readonly ((
    operation: Operation,
    document?: ApprovalDocument,
  ) => ReactNode)[];
  /** How the action dialog names a task to choose when it has no assignee. */
  readonly choiceLabels: readonly ((
    task: ApprovalTaskView,
  ) => string | undefined)[];
  /** A value's wording for a value an extension introduced (an event, a task status, an automatic decision). */
  readonly valueLabels: readonly ((
    kind: ValueKind,
    value: string,
  ) => string | undefined)[];
  /** How a step decides, beside its type in the path preview; the plugin joins the parts. */
  readonly policyLabels: readonly ((
    step: import('../../shared/views.js').ApprovalPathStepView,
  ) => string | undefined)[];
  /** How the settings an extension adds to a definition read on the flow diagram and the version page. */
  readonly flowDescribers: readonly FlowDescriber[];
  /**
   * The people picker of the action dialog. One dialog shows one picker, so the last extension's picker applies; an
   * operation that needs a different one names it itself (`Operation.picker`).
   */
  readonly picker?: ComponentType<
    import('./operations.js').OperationPickerProps
  >;
  /** The requirements of the actions an extension contributes (`impliedKeysOf`), merged over `IMPLIED_KEYS`. */
  readonly impliedKeys?: import('../../shared/access.js').ImpliedKeys;
  /** The `useFlowAccess()` flags an extension answers with its own actions; without one they stay `false`. */
  readonly accessKeys?: import('../hooks/use-flow-access.js').ExtensionAccessKeys;
  readonly preload: readonly ((
    assets: import('../../shared/views.js').ApprovalPageAssets,
  ) => void)[];
  /**
   * Entries of the approval center's sidebar. A source also needs its page: a route under
   * `@nocobase/app-plugin-approvals:approvals` that renders `ApprovalTaskBoxView`.
   */
  readonly centerNavItems: readonly CenterNavItemExtension[];
  readonly adminSections: readonly AdminSectionExtension[];
  /** The version page's workbench; one page shows one, so the last extension's applies. */
  readonly versionWorkbench?: ComponentType<VersionWorkbenchProps>;
  /** Entries of the document page's more-actions menu, shown once the document is submitted. */
  readonly documentDetailActions: readonly ComponentType<DocumentDetailActionProps>[];
  /** Controls in the document page's header, before the more-actions menu, shown once the document is submitted. */
  readonly documentHeaderActions: readonly ComponentType<DocumentDetailActionProps>[];
  /** Replaces the document page's Print button and what it prints; the last extension's applies. */
  readonly documentPrint?: ComponentType<DocumentDetailActionProps>;
  /** A step's form; one step shows one, so the last extension's applies. */
  readonly stepRenderer?: ComponentType<StepRendererProps>;
  readonly adminFlowsHeaderActions: readonly ComponentType<AdminFlowsHeaderActionProps>[];
  readonly adminFlowsRowActions: readonly ComponentType<AdminFlowsRowActionProps>[];
  readonly adminDocumentsActions: readonly ComponentType<AdminDocumentsActionProps>[];
  /**
   * The dialog for deleting an approval, on the list and the version page; one dialog shows, so the last extension's
   * applies. It falls back to `DeleteApprovalDialog` when nothing of its own stands in the way.
   */
  readonly deleteDialog?: ComponentType<
    import('../designer/delete-dialog.js').DeleteApprovalDialogProps
  >;
  /** The enable switch of a flow in the list; one row shows one, so the last extension's applies. */
  readonly adminFlowState?: ComponentType<AdminFlowStateProps>;
}

/** The first contribution that answers. */
export function firstAnswer<A extends readonly unknown[], R>(
  contributions: readonly ((...args: A) => R | undefined)[],
  ...args: A
): R | undefined {
  for (const contribution of contributions) {
    const answer = contribution(...args);
    if (answer !== undefined) return answer;
  }
  return undefined;
}

const defaults: ApprovalClientSlots = {
  nodeTypes: [],
  documentBanners: [],
  histories: [],
  adminQueues: [],
  documentOperations: [],
  taskLabels: [],
  taskSummaries: [],
  documentBadges: [],
  confirmations: [],
  choiceLabels: [],
  valueLabels: [],
  policyLabels: [],
  flowDescribers: [],
  preload: [],
  centerNavItems: [],
  adminSections: [],
  documentDetailActions: [],
  documentHeaderActions: [],
  adminFlowsHeaderActions: [],
  adminFlowsRowActions: [],
  adminDocumentsActions: [],
};

export const ApprovalSlotContext: import('react').Context<ApprovalClientSlots> =
  createContext(defaults);
export function useApprovalSlots(): ApprovalClientSlots {
  return useContext(ApprovalSlotContext);
}
