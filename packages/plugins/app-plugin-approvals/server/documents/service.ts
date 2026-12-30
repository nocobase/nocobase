/**
 * The writes of the approval center (`docs/approval/spec/api.md` sections 3–5): each one checks the fields it writes
 * against the version's `permissions.json` (section 2.4), runs the engine operation, and answers with the document as
 * the caller now sees it, so the page does not read it again.
 */
import type { DatabaseManager } from '@nocobase/db';

import type { FlowModel } from '../compiler/index.js';
import { ApprovalFlowsError } from '../errors.js';
import type {
  ApprovalEngine,
  ApprovalPrecheckInput,
  ApprovalPrecheckResult,
  EngineActor,
  TaskAction,
  TaskActionInput,
} from '../engine/engine.js';
import type { DocumentRow } from './lifecycle.js';
import type {
  ApprovalDocument,
  ApprovalTaskView,
  ApprovalViews,
  Viewer,
} from './views.js';

type Values = Readonly<Record<string, unknown>>;

export interface ApprovalActionResult {
  readonly document: ApprovalDocument;
  readonly task: ApprovalTaskView;
  readonly next: {
    readonly taskId: string;
    readonly documentId: string;
  } | null;
}

function fail(
  code: ConstructorParameters<typeof ApprovalFlowsError>[0],
  message: string,
  details: Record<string, unknown> = {},
): never {
  throw new ApprovalFlowsError(code, message, details);
}

export interface ApprovalDocumentsOptions {
  readonly database: DatabaseManager;
  readonly engine: ApprovalEngine;
  readonly views: ApprovalViews;
  readonly definitions: {
    versionFor(key: string): Promise<FlowModel | undefined>;
    model(versionId: string | number): Promise<FlowModel>;
  };
}

export class ApprovalDocuments {
  public constructor(private readonly options: ApprovalDocumentsOptions) {}

  public execute<Result = unknown>(
    name: string,
    input: unknown,
  ): Promise<Result> {
    return this.options.engine.execute<Result>(name, input);
  }
  public document(id: string, viewer: Viewer): Promise<ApprovalDocument> {
    return this.options.views.document(id, viewer);
  }
  public actor(
    viewer: Viewer,
    admin: boolean = viewer.canManage === true,
  ): EngineActor {
    return {
      id: viewer.id,
      canView: viewer.canView === true,
      canManage: viewer.canManage === true,
      authorization: viewer.authorization,
      timeZone: viewer.timeZone,
      ...(admin ? { admin: true } : {}),
      ...(viewer.viaAgent ? { viaAgent: true } : {}),
      ...(viewer.locale ? { locale: viewer.locale } : {}),
    };
  }

  /** `POST /{key}/documents`: a draft, or a document submitted at once. */
  public async create(
    key: string,
    viewer: Viewer,
    input: {
      readonly versionId?: string | undefined;
      readonly revision?: number | undefined;
      readonly values: Values;
      readonly submit: boolean;
      readonly refKey?: string | undefined;
      readonly requestId: string;
    },
  ): Promise<ApprovalDocument> {
    const result = await this.options.engine.start({
      key,
      actor: this.actor(viewer, false),
      versionId: input.versionId,
      revision: input.revision,
      requestId: input.requestId,
      submit: input.submit,
      refKey: input.refKey,
      values: input.values,
    });
    return this.options.views.document(result.documentId, viewer);
  }

  /** `PATCH /documents/{id}`: a draft (`start` fields) or a returned document (`resubmit` fields). */
  public async update(
    documentId: string,
    viewer: Viewer,
    values: Values,
  ): Promise<ApprovalDocument> {
    await this.options.engine.save({
      documentId,
      actor: this.actor(viewer, false),
      values,
    });
    return this.options.views.document(documentId, viewer);
  }

  /** `DELETE /documents/{id}`: deletes the applicant’s draft. */
  public async remove(
    documentId: string,
    viewer: Viewer,
  ): Promise<ApprovalDocument | undefined> {
    const { document } = await this.ownDocument(documentId, viewer);
    if (document.status !== 'draft')
      fail('INVALID_DOCUMENT_STATE', 'Only a draft can be deleted.', {
        status: document.status,
      });
    await this.options.engine.removeDraft({
      documentId,
      actor: this.actor(viewer, false),
    });
    return undefined;
  }

  public async submit(
    documentId: string,
    viewer: Viewer,
    input: {
      readonly versionId?: string | undefined;
      readonly revision?: number | undefined;
      readonly requestId: string;
      readonly values?: Values;
    },
  ): Promise<ApprovalDocument> {
    await this.options.engine.submit({
      documentId,
      actor: this.actor(viewer, false),
      versionId: input.versionId,
      revision: input.revision,
      requestId: input.requestId,
      ...(input.values ? { values: input.values } : {}),
    });
    return this.options.views.document(documentId, viewer);
  }

  public async resubmit(
    documentId: string,
    viewer: Viewer,
    input: {
      readonly requestId: string;
      readonly runId?: string | undefined;
      readonly revision?: number | undefined;
      readonly values?: Values;
    },
  ): Promise<ApprovalDocument> {
    const result = await this.options.engine.resubmit({
      runId: input.runId,
      revision: input.revision,
      documentId,
      actor: this.actor(viewer, false),
      requestId: input.requestId,
      ...(input.values ? { values: input.values } : {}),
    });
    const document = await this.options.views.document(documentId, viewer);
    return result.reviewRequired
      ? { ...document, reviewRequired: true }
      : document;
  }

  public async precheck(
    documentId: string,
    viewer: Viewer,
    input: ApprovalPrecheckInput,
  ): Promise<ApprovalPrecheckResult> {
    if (input.event === 'extension')
      await this.options.views.requireVisibleDocument(documentId, viewer);
    return this.options.engine.precheck(
      documentId,
      this.actor(
        viewer,
        input.event === 'extension' && viewer.canManage === true,
      ),
      input,
    );
  }

  public async executeAction(
    documentId: string,
    viewer: Viewer,
    body: import('../../shared/actions.js').ExtensionInput & {
      requestId: string;
    },
  ): Promise<{
    document: ApprovalDocument;
    replayed: boolean;
    eventId: string;
  }> {
    await this.options.views.requireVisibleDocument(documentId, viewer);
    const result = await this.options.engine.executeAction(
      documentId,
      this.actor(viewer),
      body,
      body.requestId,
    );
    return {
      document: await this.options.views.document(documentId, viewer),
      replayed: result.replayed,
      eventId: result.response['eventId'] as string,
    };
  }

  public async withdraw(
    documentId: string,
    viewer: Viewer,
    requestId: string,
  ): Promise<ApprovalDocument> {
    await this.options.engine.withdraw({
      documentId,
      actor: this.actor(viewer, false),
      requestId,
    });
    return this.options.views.document(documentId, viewer);
  }

  public async cancel(
    documentId: string,
    viewer: Viewer,
    requestId: string,
  ): Promise<ApprovalDocument> {
    await this.options.engine.cancel({
      documentId,
      actor: this.actor(viewer, false),
      requestId,
    });
    return this.options.views.document(documentId, viewer);
  }

  /** Ends a running or returned document as an administrator (`approvalFlows.documents/manage`). */
  public async terminate(
    documentId: string,
    viewer: Viewer,
    input: {
      readonly requestId: string;
      readonly reason: string;
      readonly skipHooks?: boolean;
    },
  ): Promise<ApprovalDocument> {
    return (await this.terminateWithReplay(documentId, viewer, input)).document;
  }

  /** Like `terminate`, and says whether the request repeated an earlier one, which then changed nothing. */
  public async terminateWithReplay(
    documentId: string,
    viewer: Viewer,
    input: {
      readonly requestId: string;
      readonly reason: string;
      readonly skipHooks?: boolean;
    },
  ): Promise<{
    readonly document: ApprovalDocument;
    readonly replayed: boolean;
  }> {
    const { replayed } = await this.options.engine.terminate({
      documentId,
      actor: this.actor(viewer),
      ...input,
    });
    return {
      document: await this.options.views.document(documentId, viewer),
      replayed,
    };
  }

  public async comment(
    documentId: string,
    viewer: Viewer,
    input: {
      readonly requestId: string;
      readonly comment: string;
      readonly taskId?: string;
    },
  ): Promise<ApprovalDocument> {
    // Who may comment is who may read it: the applicant, an assignee, a copied person (section 4).
    const before = await this.options.views.document(documentId, {
      id: viewer.id,
      ...(viewer.locale ? { locale: viewer.locale } : {}),
    });
    if (!before.actions.comment) {
      // A draft has no run to comment on; on a submitted document, only who reads it as the applicant or an assignee
      // may comment, so another reader, such as an observer, is refused.
      if (before.status === 'draft')
        fail('INVALID_DOCUMENT_STATE', 'This document takes no comments.', {
          status: before.status,
        });
      fail('PERMISSION_DENIED', 'You cannot comment on this document.');
    }
    await this.options.engine.comment({
      documentId,
      actor: this.actor(viewer, false),
      ...input,
    });
    return this.options.views.document(documentId, viewer);
  }

  /** A task action (section 5): values go with it, checked against the task's node. */
  public async act(
    taskId: string,
    action: TaskAction,
    viewer: Viewer,
    input: TaskActionInput,
  ): Promise<ApprovalActionResult> {
    // Only registered administrative actions may target another person's task.
    const admin =
      viewer.canManage === true &&
      this.options.engine.kernel.options.extensions?.adminTaskActions.has(
        action,
      ) === true;
    const result = await this.options.engine.act(
      taskId,
      action,
      this.actor(viewer, admin),
      input,
    );
    return {
      document: await this.options.views.document(result.documentId, viewer),
      task: await this.options.views.task(taskId, viewer.locale),
      next: await this.options.views.nextPending(viewer, taskId),
    };
  }

  /** The applicant's document, stored values and version. */
  private async ownDocument(
    documentId: string,
    viewer: Viewer,
  ): Promise<{
    readonly document: DocumentRow;
    readonly record: Readonly<Record<string, unknown>>;
    readonly model: FlowModel;
  }> {
    const db = this.options.database.connection();
    const document = await this.options.engine.documentRow(db, documentId);
    if (document.applicantId !== viewer.id)
      fail('NOT_PARTICIPANT', 'Only the applicant can change this document.');
    const record = JSON.parse(document.data) as Values;
    const model =
      document.versionId !== null
        ? await this.options.definitions.model(document.versionId)
        : await this.options.definitions.versionFor(document.approvalKey);
    if (!model)
      fail('APPROVAL_DISABLED', 'The approval has no current version.', {
        key: document.approvalKey,
      });
    return { document, record, model };
  }
}
