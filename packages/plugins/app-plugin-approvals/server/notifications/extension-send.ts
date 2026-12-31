import { createHash } from 'node:crypto';
import { databaseManagerToken } from '@nocobase/db';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { ApprovalNotifier, ApprovalNotice } from '../engine/engine.js';
import type { TaskRow } from '../engine/rows.js';
import { COLLECTIONS } from '../../shared/names.js';
import {
  defaultNoticeRule,
  deliveryChannels,
  isNodeEvent,
  type NoticeExtension,
} from '../../shared/notifications/templates.js';
import {
  approvalEngineToken,
  approvalExtensionsToken,
  approvalDefinitionsServiceToken,
} from '../tokens.js';
import { noticePerson } from './people.js';
import { extensionValues } from './extensions.js';

export interface ApprovalNotificationFact {
  readonly documentId: string;
  /** Stable identifier of this occurrence, reused on retry. */
  readonly factId: string;
  /** Required for task, copy and unassigned contexts. */
  readonly taskId?: string;
  readonly actorId?: string;
  readonly comment?: string;
  /** Extension-owned plain text safe for this event's recipients. */
  readonly variables?: Readonly<Record<string, string>>;
}

/** Called by the contributor after its business transaction commits. */
export async function sendExtensionNotice(
  app: AppPluginApplication,
  extension: NoticeExtension,
  notifier: ApprovalNotifier | undefined,
  input: ApprovalNotificationFact,
): Promise<void> {
  if (!notifier) return;
  if (!input.factId.trim())
    throw new Error('An approval notification requires a stable fact ID.');
  if (isNodeEvent(extension.context) !== Boolean(input.taskId))
    throw new Error(
      'The approval task must match the event recipient context.',
    );
  const db = app.container.resolve(databaseManagerToken).connection();
  const notice = await db.transaction(
    async (tx): Promise<ApprovalNotice | undefined> => {
      const doc = await app.container
        .resolve(approvalEngineToken)
        .documentRow(tx, input.documentId);
      if (!doc.runId || !doc.versionId || doc.status === 'draft')
        return undefined;
      if (extension.context === 'returned' && doc.status !== 'returned')
        return undefined;
      const model = await app.container
        .resolve(approvalDefinitionsServiceToken)
        .model(doc.versionId, tx);
      const task = input.taskId
        ? await tx
            .repository<TaskRow>(COLLECTIONS.tasks)
            .findOne({ filter: { id: input.taskId, runId: doc.runId } })
        : undefined;
      if (
        input.taskId &&
        (!task ||
          (extension.context === 'cc'
            ? task.kind !== 'cc'
            : task.status !==
              (extension.context === 'unassigned' ? 'unassigned' : 'pending')))
      )
        return undefined;
      const node = task ? model.places.get(task.nodeKey)?.node : undefined;
      const resolver = app.container.resolve(
        approvalExtensionsToken,
      ).noticeResolver;
      const rule =
        resolver?.(
          model.notifications ?? {},
          extension.event,
          node?.notifications,
          extension.context,
          notifier.channelTypes,
        ) ?? defaultNoticeRule(extension.context, notifier.channelTypes);
      const channelTypes = deliveryChannels(rule, notifier.channelTypes);
      if (channelTypes.length === 0) return undefined;
      const applicant = await noticePerson(tx, doc.applicantId);
      const actor =
        input.actorId === doc.applicantId
          ? applicant
          : await noticePerson(tx, input.actorId);
      const variables = extensionValues(extension.variables, input.variables);
      const fact = JSON.stringify([
        extension.event,
        String(doc.runId),
        input.taskId ?? null,
        input.factId,
      ]);
      return {
        type: extension.context,
        rule,
        extension,
        variables,
        channelTypes,
        key:
          'approvalFlows:extension:' +
          createHash('sha256').update(fact).digest('hex'),
        userIds: task
          ? task.assigneeId
            ? [task.assigneeId]
            : []
          : [doc.applicantId],
        model,
        document: doc,
        status: doc.status,
        nodeKey: task?.nodeKey ?? null,
        taskId: input.taskId ?? null,
        applicant,
        actor,
        action: {
          type: extension.event,
          comment: input.comment ?? null,
          actorId: input.actorId ?? null,
        },
      };
    },
  );
  if (notice) await notifier.send([notice]);
}
