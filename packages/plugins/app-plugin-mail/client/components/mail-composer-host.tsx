import { useToaster, type ToastOptions } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

import type { MailTemplateVariables } from '../contracts/composer.js';
import { useMailExtensions } from '../extensions.js';
import type { MailNavigationState } from '../hooks/use-mail-navigation.js';
import { notifyComposerCompletion } from '../lib/mail-composer-completion.js';
import { mailErrorDescription } from '../lib/mail-error-description.js';
import { MAIL_PLUGIN_NS } from '../namespace.js';
import { MailWorkspaceComposer } from './mail-workspace-composer.js';

/**
 * The composer the Mail workspace opens, wherever its navigation state lives: it tells the registered completion
 * handlers and the person what happened, and marks the completion so the page showing mail reloads.
 */
export function MailComposerHost({
  navigation,
  templateVariables = {},
}: {
  readonly navigation: MailNavigationState;
  readonly templateVariables?: MailTemplateVariables;
}): ReactElement | null {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const toaster = useToaster();
  const extensions = useMailExtensions();
  const {
    composerRequest,
    accounts,
    providers,
    rememberComposeAccount,
    closeComposer,
    markComposerCompleted,
  } = navigation;
  if (!composerRequest) return null;
  return (
    <MailWorkspaceComposer
      onSelectAccount={rememberComposeAccount}
      request={composerRequest}
      accounts={accounts}
      providers={providers}
      templateVariables={templateVariables}
      onClose={closeComposer}
      onComplete={(result, rejectedRecipients, operationError, details) => {
        markComposerCompleted();
        for (const handler of extensions.composer.onComplete.list())
          notifyComposerCompletion(
            handler,
            undefined,
            result,
            rejectedRecipients,
            operationError,
            details,
          );
        // A definitive refusal already has an inline error in the open composer.
        if (
          result === 'failed' &&
          details?.submissions.length &&
          details.submissions.every((item) => item.status === 'failed')
        )
          return;
        // What needs the person's attention stays until they close it: the recipients to send to again, or a
        // message that may not have left.
        const notice: ToastOptions | undefined =
          result === 'partial'
            ? {
                type: 'warning',
                duration: 0,
                title: t('workspace.submissionPartial', {
                  recipients: rejectedRecipients?.join(', '),
                  defaultValue:
                    'The provider rejected these recipients: {{recipients}}. Sending requests for the other recipients were accepted. Resend only to the rejected addresses.',
                }),
              }
            : result === 'unknown'
              ? {
                  type: 'warning',
                  duration: 0,
                  title: t('workspace.submissionUnknown', {
                    defaultValue:
                      'The sending result could not be confirmed. Check your mailbox with the provider before sending again.',
                  }),
                }
              : result === 'failed'
                ? {
                    type: 'error',
                    duration: 0,
                    title: t('workspace.submissionFailed', {
                      defaultValue:
                        'One or more messages could not be sent. Check the delivery result before retrying.',
                    }),
                  }
                : result === 'scheduled'
                  ? { type: 'success', title: t('workspace.scheduledSaved') }
                  : result === 'draft'
                    ? {
                        type: 'success',
                        title: t('workspace.draftSaved', {
                          defaultValue: 'Draft saved',
                        }),
                      }
                    : undefined;
        const operationErrorDescription = operationError
          ? mailErrorDescription(operationError)
          : undefined;
        const detail =
          operationError && operationErrorDescription
            ? `${t(operationErrorDescription.key, {
                defaultValue: operationErrorDescription.defaultValue,
              })} (${operationError.code})`
            : undefined;
        if (notice) toaster.show({ ...notice, description: detail });
      }}
    />
  );
}
