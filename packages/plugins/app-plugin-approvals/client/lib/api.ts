/**
 * The approval center's requests (`docs/approval/spec/api.md` sections 3–5), through the host's API client. Every
 * write carries the `requestId` its caller keeps for retries (ui.md section 1).
 */
import type { ApiClient } from '@nocobase/app-client';

import { APPROVAL_TIME_ZONE_HEADER } from '../../shared/time-zone-header.js';
import { fetchTaskCounts, type TaskCounts } from './task-counts.js';

import type {
  ApprovalAttachmentRef,
  ApprovalDocument,
  ApprovalEventView,
  ApprovalFlowCard,
  ApprovalPathStepView,
  ApprovalStartForm,
  ApprovalTaskGroups,
  ApprovalTaskView,
  ApprovalUserRef,
  DocumentPage,
  DocumentSort,
  DocumentActionName,
  TaskOperation,
  TaskPage,
  TaskResult,
} from '../../shared/views.js';

export type { DocumentActionName, TaskOperation } from '../../shared/views.js';
export type { TaskCounts } from './task-counts.js';

export interface ActionResult {
  readonly document: ApprovalDocument;
  readonly task: ApprovalTaskView;
  readonly next: {
    readonly taskId: string;
    readonly documentId: string;
  } | null;
}

export interface CursorList<T> {
  readonly data: T[];
  readonly meta: { readonly nextPageToken?: string };
}

export interface DocumentsQuery {
  locale?: string;
  mine?: boolean;
  page?: number;
  pageSize?: number;
  approvalKey?: string;
  versionNo?: number;
  q?: string;
  status?: string;
  sort?: DocumentSort;
}

export const documentPath = (documentId: string): string =>
  `approvalFlows/documents/${encodeURIComponent(documentId)}`;

const data = async <T>(promise: Promise<{ data: T }>): Promise<T> =>
  (await promise).data;

export type AttachmentTarget =
  | {
      readonly documentId: string;
      readonly approvalKey?: string;
      /** The viewer's task being filled in, when their tasks belong to several steps. */
      readonly taskId?: string;
    }
  | { readonly approvalKey: string };

export interface ApprovalApi {
  uploadAttachment(
    file: File,
    target: AttachmentTarget,
  ): Promise<ApprovalAttachmentRef>;
  downloadAttachment(documentId: string, fileId: string): Promise<Blob>;
  startable(): Promise<ApprovalFlowCard[]>;
  startForm(
    key: string,
    locale?: string,
    requestId?: string,
    draftId?: string,
  ): Promise<ApprovalStartForm>;
  previewPath(
    key: string,
    values: Record<string, unknown>,
    signal?: AbortSignal,
    locale?: string,
    version?: { versionId: string; revision: number; draftId?: string },
  ): Promise<ApprovalPathStepView[]>;
  createDocument(
    key: string,
    body: {
      values: Record<string, unknown>;
      submit: boolean;
      versionId: string;
      revision: number;
      requestId: string;
    },
    signal?: AbortSignal,
  ): Promise<ApprovalDocument>;
  tasks(query: {
    locale?: string;
    box: string;
    pageToken?: string;
    approvalKey?: string;
    q?: string;
    read?: boolean;
    result?: TaskResult;
    status?: string;
    page?: number;
    pageSize?: number;
  }): Promise<TaskPage>;
  counts(): Promise<TaskCounts>;
  taskGroups(locale?: string): Promise<ApprovalTaskGroups>;
  documents(query: DocumentsQuery): Promise<DocumentPage>;
  /** `taskId` narrows the view to what that task's step shows and lets the viewer fill in. */
  document(
    documentId: string,
    locale?: string,
    taskId?: string,
  ): Promise<ApprovalDocument>;
  events(
    documentId: string,
    pageToken?: string,
    locale?: string,
  ): Promise<CursorList<ApprovalEventView>>;

  updateDocument(
    documentId: string,
    values: Record<string, unknown>,
    signal?: AbortSignal,
  ): Promise<ApprovalDocument>;
  deleteDocument(documentId: string): Promise<unknown>;
  precheckAction(
    documentId: string,
    body: import('../../shared/actions.js').ExtensionInput,
  ): Promise<unknown>;
  documentAction(
    documentId: string,
    action: DocumentActionName,
    body: Record<string, unknown> & { requestId: string },
    signal?: AbortSignal,
  ): Promise<ApprovalDocument>;
  markCopy(
    taskId: string,
    body: { requestId: string; read: boolean },
    signal: AbortSignal,
  ): Promise<ActionResult>;
  taskAction(
    taskId: string,
    action: TaskOperation,
    body: Record<string, unknown> & { requestId: string },
  ): Promise<ActionResult>;
  relationOptions(
    key: string,
    field: string,
    documentId?: string,
    targetKey?: string,
    bindings?: Readonly<Record<string, unknown>>,
    all?: boolean,
    q?: string,
    taskId?: string,
  ): Promise<Record<string, unknown>[]>;
  people(
    q?: string,
    disabled?: boolean,
    approvalKey?: string,
  ): Promise<PersonRef[]>;
}

/** A person from the pickers' lookup; `disabled` only when disabled people were asked for. */
export interface PersonRef extends ApprovalUserRef {
  /** The account name, when it differs from the display name. */
  readonly username?: string;
  /** Another active person has the same display name. */
  readonly ambiguous?: true;
  readonly disabled?: true;
}

function timeZoneHeaders(): Record<string, string> {
  return {
    [APPROVAL_TIME_ZONE_HEADER]:
      Intl.DateTimeFormat().resolvedOptions().timeZone,
  };
}

export function approvalApi(client: ApiClient): ApprovalApi {
  return {
    uploadAttachment: (file, target) => {
      const { approvalKey } = target;
      const form = new FormData();
      form.append('file', file);
      return data(
        client.request<{ data: ApprovalAttachmentRef }>({
          method: 'POST',
          path: 'approvalFlows/attachments',
          query: {
            ...('documentId' in target
              ? { documentId: target.documentId }
              : {}),
            ...(approvalKey ? { approvalKey } : {}),
          },
          body: form,
        }),
      );
    },
    downloadAttachment: async (documentId, fileId) =>
      new Response(
        await client.stream({
          path: `${documentPath(documentId)}/files/${encodeURIComponent(fileId)}`,
        }),
      ).blob(),
    startable: () =>
      data(
        client.request<{ data: ApprovalFlowCard[] }>({
          path: 'approvalFlows',
          query: { startable: true },
        }),
      ),
    startForm: (key, locale, requestId, draftId) =>
      data(
        client.request<{ data: ApprovalStartForm }>({
          path: `approvalFlows/${encodeURIComponent(key)}/startForm`,
          headers: timeZoneHeaders(),
          query: {
            ...(locale ? { locale } : {}),
            ...(requestId ? { requestId } : {}),
            ...(draftId ? { draftId } : {}),
          },
        }),
      ),
    previewPath: (
      key: string,
      values: Record<string, unknown>,
      signal?: AbortSignal,
      locale?: string,
      version?: { versionId: string; revision: number; draftId?: string },
    ) =>
      data(
        client.request<{ data: ApprovalPathStepView[] }>({
          path: `approvalFlows/${encodeURIComponent(key)}/previewPath`,
          method: 'POST',
          json: { values, ...version },
          ...(locale ? { query: { locale } } : {}),
          ...(signal ? { signal } : {}),
        }),
      ),
    createDocument: (
      key: string,
      body: {
        values: Record<string, unknown>;
        submit: boolean;
        versionId: string;
        revision: number;
        requestId: string;
      },
      signal?: AbortSignal,
    ) =>
      data(
        client.request<{ data: ApprovalDocument }>({
          ...(signal ? { signal } : {}),
          path: `approvalFlows/${encodeURIComponent(key)}/documents`,
          headers: timeZoneHeaders(),
          method: 'POST',
          json: body,
        }),
      ),
    tasks: (query: Parameters<ApprovalApi['tasks']>[0]) =>
      client.request<TaskPage>({
        path: 'approvalFlows/tasks',
        query: { pageSize: 20, ...query },
      }),
    counts: () => fetchTaskCounts(client),
    taskGroups: (locale?: string) =>
      data(
        client.request<{ data: ApprovalTaskGroups }>({
          path: 'approvalFlows/tasks/groups',
          ...(locale ? { query: { locale } } : {}),
        }),
      ),
    documents: (query: DocumentsQuery) =>
      client.request<DocumentPage>({
        path: 'approvalFlows/documents',
        query: { pageSize: 20, ...query },
      }),
    document: (documentId, locale, taskId) =>
      data(
        client.request<{ data: ApprovalDocument }>({
          path: documentPath(documentId),
          query: {
            ...(locale ? { locale } : {}),
            ...(taskId ? { taskId } : {}),
          },
        }),
      ),
    events: (documentId, pageToken, locale) =>
      client.request<CursorList<ApprovalEventView>>({
        path: `${documentPath(documentId)}/events`,
        query: {
          pageSize: 100,
          ...(pageToken ? { pageToken } : {}),
          ...(locale ? { locale } : {}),
        },
      }),
    updateDocument: (
      documentId: string,
      values: Record<string, unknown>,
      signal,
    ) =>
      data(
        client.request<{ data: ApprovalDocument }>({
          ...(signal ? { signal } : {}),
          path: documentPath(documentId),
          method: 'PATCH',
          headers: timeZoneHeaders(),
          json: { values },
        }),
      ),
    deleteDocument: (documentId: string) =>
      client.request<unknown>({
        path: documentPath(documentId),
        method: 'DELETE',
      }),
    precheckAction: (documentId, body) =>
      client.request({
        path: documentPath(documentId) + '/precheck',
        method: 'POST',
        json: { event: 'extension', ...body },
      }),
    documentAction: (
      documentId: string,
      action: DocumentActionName,
      body: Record<string, unknown> & { requestId: string },
      signal?: AbortSignal,
    ) =>
      data(
        client.request<{ data: ApprovalDocument }>({
          ...(signal ? { signal } : {}),
          path: `${documentPath(documentId)}/${action}`,
          headers: timeZoneHeaders(),
          method: 'POST',
          json: body,
        }),
      ),
    markCopy: (taskId, body, signal) =>
      data(
        client.request<{ data: ActionResult }>({
          path: `approvalFlows/tasks/${encodeURIComponent(taskId)}/markRead`,
          method: 'POST',
          json: body,
          signal,
        }),
      ),
    taskAction: (
      taskId: string,
      action: TaskOperation,
      body: Record<string, unknown> & { requestId: string },
    ) =>
      data(
        client.request<{ data: ActionResult }>({
          path: `approvalFlows/tasks/${encodeURIComponent(taskId)}/${action}`,
          method: 'POST',
          json: body,
        }),
      ),
    relationOptions: (
      key,
      field,
      documentId,
      targetKey,
      bindings,
      all,
      q,
      taskId,
    ) =>
      data(
        client.request<{ data: Record<string, unknown>[] }>({
          path: `approvalFlows/${encodeURIComponent(key)}/relationOptions`,
          query: {
            field,
            ...(documentId ? { documentId } : {}),
            ...(taskId ? { taskId } : {}),
            ...(targetKey ? { targetKey } : {}),
            ...(q ? { q } : {}),
            ...(bindings && Object.keys(bindings).length
              ? { bindings: JSON.stringify(bindings) }
              : {}),
            ...(all ? { all: true } : {}),
          },
        }),
      ),
    people: (q?: string, disabled?: boolean, approvalKey?: string) =>
      data(
        client.request<{ data: PersonRef[] }>({
          path: 'approvalFlows/people',
          query: {
            pageSize: 20,
            ...(q ? { q } : {}),
            ...(disabled ? { disabled: true } : {}),
            ...(approvalKey ? { approvalKey } : {}),
          },
        }),
      ),
  };
}
