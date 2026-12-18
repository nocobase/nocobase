import { notifyMailMessageChange } from '../realtime.js';
import { recipientIssues } from '../../shared/addresses.js';
import { createHash } from 'node:crypto';
import { SendMailOperation } from '../operations/send-mail.js';
import {
  type MailManagedSubmissionView,
  type MailOperationContext,
  type MailOffsetPage,
  type MailSubmissionLogView,
  type MailSubmissionView,
} from '../../shared/mail.js';
import { type MailStoredSubmission } from '../contracts/persistence.js';
import {
  toManagedSubmissionView,
  toSubmissionLogView,
  toSubmissionView,
} from '../views.js';
import { type MailServiceDependencies } from './dependencies.js';
import {
  mailAccountNotFound,
  mailInvalidArgument,
  mailNotFound,
} from './errors.js';

export class MailSubmissionsService {
  public constructor(
    private readonly dependencies: MailServiceDependencies<
      | 'countSubmissions'
      | 'getAccount'
      | 'getMessage'
      | 'closeDraft'
      | 'getScheduledSubmission'
      | 'getSubmissionByIdempotencyKey'
      | 'listSubmissions'
      | 'transitionSubmission',
      'outbox' | 'messageChangeNotifier' | 'logger'
    >,
    private readonly sendMail: SendMailOperation,
  ) {}

  public async listSubmissionsPage(
    context: MailOperationContext,
    bulkOnly = false,
    offset = 0,
    groupByBatch = false,
    limit = 20,
  ): Promise<MailOffsetPage<MailSubmissionLogView>> {
    const [items, total] = await Promise.all([
      this.listSubmissions(context, bulkOnly, offset, groupByBatch, limit),
      this.dependencies.store.countSubmissions(
        context.actorId,
        bulkOnly,
        groupByBatch,
      ),
    ]);
    return { items, total };
  }

  public async listSubmissions(
    context: MailOperationContext,
    bulkOnly = false,
    offset = 0,
    groupByBatch = false,
    limit: number = groupByBatch ? 20 : 100,
  ): Promise<readonly MailSubmissionLogView[]> {
    return (
      await this.dependencies.store.listSubmissions(
        context.actorId,
        bulkOnly,
        offset,
        groupByBatch,
        limit,
      )
    ).map(toSubmissionLogView);
  }

  public async transitionSubmission(
    context: MailOperationContext,
    submissionId: string,
    action: 'retry' | 'cancel',
  ): Promise<MailSubmissionLogView> {
    return toSubmissionLogView(
      await this.transition(context, submissionId, action, true),
    );
  }

  /**
   * Retry or cancel any member's submission, for a caller with `mail.admin/manage`. The submission is sent,
   * or not, exactly as its owner's own retry or cancellation would; the answer is the settings view, without content.
   */
  public async transitionManagedSubmission(
    context: MailOperationContext,
    submissionId: string,
    action: 'retry' | 'cancel',
  ): Promise<MailManagedSubmissionView> {
    return toManagedSubmissionView(
      await this.transition(context, submissionId, action, false),
      true,
    );
  }

  private async transition(
    context: MailOperationContext,
    submissionId: string,
    action: 'retry' | 'cancel',
    ownOnly: boolean,
  ): Promise<MailStoredSubmission> {
    const scheduled =
      await this.dependencies.store.getScheduledSubmission(submissionId);
    const account = scheduled
      ? await this.dependencies.store.getAccount(scheduled.submission.accountId)
      : undefined;
    if (
      !scheduled ||
      !account ||
      (ownOnly &&
        (account.userId !== context.actorId ||
          scheduled.actorId !== context.actorId))
    ) {
      throw mailNotFound(
        'MAIL_SUBMISSION_NOT_FOUND',
        'Mail submission was not found.',
        'submissionId',
      );
    }
    const submission = await this.dependencies.store.transitionSubmission(
      submissionId,
      action,
    );
    if (action === 'retry') this.dependencies.outbox?.kick();
    notifyMailMessageChange(
      this.dependencies.messageChangeNotifier,
      account.userId,
      this.dependencies.logger,
    );
    return submission;
  }

  public async sendMessage(
    context: MailOperationContext,
    input: import('../../shared/mail.js').MailComposeInput,
  ): Promise<MailSubmissionView> {
    return toSubmissionView(await this.sendMail.execute(context, input));
  }

  public async sendBulk(
    context: MailOperationContext,
    input: import('../../shared/mail.js').MailBulkComposeInput,
  ): Promise<readonly MailSubmissionView[]> {
    if (input.recipients.length === 0 || input.recipients.length > 100) {
      throw mailInvalidArgument(
        'Bulk mail requires between 1 and 100 recipients.',
        'recipients',
      );
    }
    // Another member's account must not reveal whether a batch key was used on it.
    const account = await this.dependencies.store.getAccount(input.accountId);
    if (!account || account.userId !== context.actorId)
      throw mailAccountNotFound();
    const submissions: MailSubmissionView[] = [];
    const invalid = recipientIssues({ to: input.recipients })[0];
    const bulkKeyPrefix = `bulk:${createHash('sha256').update(input.idempotencyKey).digest('hex')}`;
    const anchor = await this.dependencies.store.getSubmissionByIdempotencyKey(
      input.accountId,
      `${bulkKeyPrefix}:0`,
    );
    const invalidBatch = invalid
      ? mailInvalidArgument(
          invalid.message,
          invalid.field.replace(/^to/u, 'recipients'),
        )
      : undefined;
    if (invalidBatch && !anchor) throw invalidBatch;
    const persisted = anchor
      ? await this.dependencies.store.getScheduledSubmission(anchor.id)
      : undefined;
    if (
      anchor &&
      (persisted?.input.sourceDraft?.messageId !== input.sourceDraftMessageId ||
        (persisted?.input.sourceDraft &&
          persisted.input.sourceDraft.submissionKeys.length !==
            input.recipients.length))
    ) {
      throw mailInvalidArgument(
        'The batch idempotency key belongs to a different draft or recipient count.',
      );
    }
    const source = input.sourceDraftMessageId
      ? await this.dependencies.store.getMessage(
          context.actorId,
          input.accountId,
          input.sourceDraftMessageId,
        )
      : undefined;
    if (input.sourceDraftMessageId && !anchor && !source?.draft)
      throw mailNotFound(
        'MAIL_DRAFT_NOT_FOUND',
        'Mail draft was not found.',
        'sourceDraftMessageId',
      );
    const sourceDraft =
      persisted?.input.sourceDraft ??
      (source?.updatedAt
        ? {
            messageId: source.id,
            updatedAt: source.updatedAt,
            submissionKeys: input.recipients.map(
              (_, index) => `${bulkKeyPrefix}:${index}`,
            ),
          }
        : undefined);
    if (invalidBatch) {
      // Invalid legacy batches may only return already terminal matching children.
      // Preflight every child before any operation can create or close anything.
      for (const [index, recipient] of input.recipients.entries()) {
        const idempotencyKey = `${bulkKeyPrefix}:${index}`;
        const existing =
          await this.dependencies.store.getSubmissionByIdempotencyKey(
            input.accountId,
            idempotencyKey,
          );
        const replay = await this.sendMail.replayTerminalSubmission(context, {
          ...input,
          draftMessageId: undefined,
          sourceDraft,
          to: [recipient],
          cc: [],
          bcc: [],
          scheduledAt: input.scheduledAt ?? existing?.scheduledAt,
          idempotencyKey,
        });
        if (!replay) throw invalidBatch;
        submissions.push(toSubmissionView(replay));
      }
      return submissions;
    }
    for (const [index, recipient] of input.recipients.entries()) {
      const idempotencyKey = `${bulkKeyPrefix}:${index}`;
      const existing =
        await this.dependencies.store.getSubmissionByIdempotencyKey(
          input.accountId,
          idempotencyKey,
        );
      submissions.push(
        toSubmissionView(
          await this.sendMail.execute(context, {
            ...input,
            draftMessageId: undefined,
            sourceDraft,
            to: [recipient],
            cc: [],
            bcc: [],
            scheduledAt:
              input.scheduledAt ??
              existing?.scheduledAt ??
              new Date(Date.now() + 1_000).toISOString(),
            idempotencyKey,
          }),
        ),
      );
    }
    await this.dependencies.store.closeDraft(
      input.accountId,
      input.sourceDraftMessageId,
      input.draftKey,
    );
    notifyMailMessageChange(
      this.dependencies.messageChangeNotifier,
      context.actorId,
      this.dependencies.logger,
    );
    return submissions;
  }
}
