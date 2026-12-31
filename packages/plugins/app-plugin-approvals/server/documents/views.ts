import type { DocumentRow } from './lifecycle.js';
import type {
  ApprovalFlowCard,
  ApprovalStartForm,
  ApprovalPathStepView,
  ApprovalTaskView,
  ApprovalDocument,
  ApprovalProgress,
  ApprovalTaskListItem,
  ApprovalEventView,
  ApprovalTaskGroups,
  TaskListQuery,
  DocumentListQuery,
  CursorPage,
  DocumentPage,
} from '../../shared/views.js';
export type {
  ApprovalFlowCard,
  ApprovalFieldView,
  ApprovalStartForm,
  ApprovalPathStepView,
  TaskActionName,
  ApprovalTaskView,
  ApprovalNodeView,
  ApprovalRunView,
  ApprovalDocumentActions,
  ApprovalDocument,
  ApprovalDocumentSummary,
  ApprovalTaskListItem,
  ApprovalEventView,
  TaskBox,
  TaskListQuery,
  DocumentListQuery,
  CursorPage,
  DocumentPage,
  NumberedPage,
} from '../../shared/views.js';
import {
  type Viewer,
  type ApprovalViewsOptions,
  type ApprovalPerson,
} from './views/shared.js';
export {
  maskEmail,
  type ApprovalUiCodeAssetsLike,
  type ApprovalViewsOptions,
  type Viewer,
  type ApprovalPerson,
} from './views/shared.js';
import { ViewContext, type AttachmentAccess } from './views/context.js';
import {
  startable,
  startForm,
  hasStartablePeopleField,
  startRelationOptions,
  previewPath,
} from './views/start.js';
import { documentDetail, requireVisibleDocument } from './views/detail.js';
import { events, listSummaryByRefKey } from './views/timeline.js';
import { documents } from './views/document-list.js';
import { people } from './views/people.js';
import {
  tasks,
  counts,
  taskGroups,
  hasOpenTask,
  nextPending,
  task,
} from './views/tasks.js';

/**
 * The read model of the approval center (`docs/approval/spec/api.md` sections 3–5): what one person may start, the
 * documents and tasks they see, a document's detail with the fields and buttons their identity gives them, the
 * timeline and the expected path. Who may see what follows section 2.3; the fields follow section 2.4.
 */
export class ApprovalViews {
  public async attachmentAccess(
    documentId: string,
    viewer: Viewer,
  ): Promise<AttachmentAccess | undefined> {
    const ctx = this.context;
    const db = ctx.db();
    const document = await ctx.visibleDocument(db, documentId, viewer);
    const model =
      document.versionId === null
        ? await ctx.options.definitions.versionFor(document.approvalKey)
        : await ctx.options.definitions.model(document.versionId);
    return ctx.attachmentAccess(db, document, viewer, model);
  }

  private readonly context: ViewContext;
  public constructor(options: ApprovalViewsOptions) {
    this.context = new ViewContext(options);
  }

  // ---------------------------------------------------------------------------------------------------------------
  // Starting (section 3).

  /** The approvals `viewer` may start now. */
  public startable(viewer: Viewer): Promise<ApprovalFlowCard[]> {
    return startable(this.context, viewer);
  }

  public startForm(
    key: string,
    viewer: Viewer,
    requestId?: string,
    draftId?: string,
  ): Promise<ApprovalStartForm> {
    return startForm(this.context, key, viewer, requestId, draftId);
  }

  public hasStartablePeopleField(
    key: string,
    viewer: Viewer,
  ): Promise<boolean> {
    return hasStartablePeopleField(this.context, key, viewer);
  }

  public relationOptions(
    key: string,
    viewer: Viewer,
    field: string,
    documentId?: string,
    targetKey?: string,
    bindings?: Readonly<Record<string, unknown>>,
    all?: boolean,
    q?: string,
    taskId?: string,
  ): Promise<import('@nocobase/lifecycle').JsonObject[]> {
    return startRelationOptions(
      this.context,
      key,
      viewer,
      field,
      documentId,
      targetKey,
      bindings,
      all,
      q,
      taskId,
    );
  }

  /** The path a document with `values` would take if `viewer` submitted it now. */
  public previewPath(
    key: string,
    viewer: Viewer,
    values: Readonly<Record<string, unknown>>,
    expected?: {
      draftId?: string | undefined;
      versionId?: string | undefined;
      revision?: number | undefined;
    },
  ): Promise<ApprovalPathStepView[]> {
    return previewPath(this.context, key, viewer, values, expected);
  }

  // ---------------------------------------------------------------------------------------------------------------
  // Documents (section 4).

  /** The detail of one document as `viewer` may see it. */
  public document(
    documentId: string,
    viewer: Viewer,
    taskId?: string,
  ): Promise<ApprovalDocument> {
    return documentDetail(this.context, documentId, viewer, taskId);
  }

  /**
   * The document `documentId`. Identity comes before existence: only an administrator learns that a document does not
   * exist; anyone else is told they take no part in it.
   */
  public requireVisibleDocument(
    documentId: string,
    viewer: Viewer,
  ): Promise<DocumentRow> {
    return requireVisibleDocument(this.context, documentId, viewer);
  }

  /** The timeline: every run's events in order. */
  public events(
    documentId: string,
    viewer: Viewer,
    page: { readonly pageSize: number; readonly pageToken?: string },
  ): Promise<CursorPage<ApprovalEventView>> {
    return events(this.context, documentId, viewer, page);
  }

  /** The business caller authorizes the external record before asking for this progress view (D21). */
  public listSummaryByRefKey(refKey: string): Promise<ApprovalProgress[]> {
    return listSummaryByRefKey(this.context, refKey);
  }

  public documents(
    viewer: Viewer,
    query: DocumentListQuery,
  ): Promise<DocumentPage> {
    return documents(this.context, viewer, query);
  }

  // ---------------------------------------------------------------------------------------------------------------
  // Tasks (section 5).

  public tasks(
    viewer: Viewer,
    query: TaskListQuery,
  ): Promise<CursorPage<ApprovalTaskListItem>> {
    return tasks(this.context, viewer, query);
  }

  /** The header badge: my pending tasks, my unread copies, and for an administrator the tasks waiting for one. */
  public counts(viewer: Viewer): Promise<{
    pending: number;
    ccUnread: number;
    unassigned?: number;
  }> {
    return counts(this.context, viewer);
  }

  /**
   * The todo center's navigation: for each source, the approvals it holds, with what still needs the viewer. One
   * grouped count per source, read when the center opens.
   */
  public taskGroups(viewer: Viewer): Promise<ApprovalTaskGroups> {
    return taskGroups(this.context, viewer);
  }

  /** Whether the viewer has a task to act on, which is what lets them pick someone to transfer or add it to. */
  public hasOpenTask(viewer: Viewer): Promise<boolean> {
    return hasOpenTask(this.context, viewer);
  }

  /**
   * Active people whose nickname, username or email contains `q`, for the person pickers (transfer and the
   * pickers of installed extensions). Each person whose display name another active person shares is marked `ambiguous`, so a caller
   * asks which one is meant instead of picking, and the account name comes along when it differs from the display
   * name. `detailed` always adds the account name, a masked email and the roles, which tell same-named people apart;
   * it is for those who configure approvals or manage documents.
   */
  public people(
    q: string | undefined,
    pageSize: number,
    options: {
      disabled?: boolean;
      detailed?: boolean;
      excludeId?: string;
      allowedIds?: readonly string[];
      excludeIds?: readonly string[];
      /** Matches the display name only (the account name for an account without one), never the email. */
      byName?: boolean;
    } = {},
  ): Promise<ApprovalPerson[]> {
    return people(this.context, q, pageSize, options);
  }

  /** The task after `taskId` in my pending list, for "handle the next one". */
  public nextPending(
    viewer: Viewer,
    taskId: string,
  ): Promise<{ taskId: string; documentId: string } | null> {
    return nextPending(this.context, viewer, taskId);
  }

  /** One task as its list shows it, for the result of an action on it. */
  public task(taskId: string, locale?: string): Promise<ApprovalTaskView> {
    return task(this.context, taskId, locale);
  }
}
