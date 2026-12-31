import { copyText, useToaster } from '@nocobase/app-client';
import type { ReactElement } from 'react';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog.js';
import { useNotificationText } from '../text.js';
import { CopyCard } from './channels-tab.js';

/** The code a development agent works with, the same in every language of the prompt. */
const NOTIFICATION_TEMPLATE_PROMPT_VALUES: Readonly<Record<string, string>> = {
  skill: 'nocobase-app-plugin-notification',
  reference: 'references/template-directory.md',
  module: '@nocobase/notification',
  service: 'notificationServiceToken',
  boot: 'boot()',
  register: 'templates.register()',
  id: '<plugin>.<event>',
  policies: "{ 'in-app': 'on', email: 'off' }",
  defaults:
    "defaults: { 'en-US': { title: 'Order {{number}}', body: 'Ready for pickup.' } }",
  shutdown: 'shutdown()',
  text: '{ ns, key, defaultValue }',
  send: "send({ to: { users: userIds }, template: '<plugin>.<event>', data, idempotencyKey })",
  directOnly: "deliveryMode: 'direct-only'",
  sendDirect: 'sendDirect()',
};

/**
 * Templates are added in code: this says so and gives the prompt for a development agent in the interface language,
 * ready to copy.
 */
export function TemplateGuide({
  onClose,
}: {
  readonly onClose: () => void;
}): ReactElement {
  const { t } = useNotificationText();
  const toaster = useToaster();
  const prompt = t(
    'templates.agentPrompt',
    NOTIFICATION_TEMPLATE_PROMPT_VALUES,
  );
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className='sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>{t('templates.addTitle')}</DialogTitle>
          <DialogDescription>{t('templates.addHint')}</DialogDescription>
        </DialogHeader>
        <CopyCard
          title={t('channels.promptTitle')}
          copyLabel={t('channels.copy')}
          onCopy={() => {
            void copyText(prompt).then((copied) =>
              toaster.show(
                copied
                  ? { type: 'success', title: t('channels.copied') }
                  : { type: 'error', title: t('channels.manualCopy') },
              ),
            );
          }}
        >
          <p className='max-h-80 overflow-y-auto p-3 text-sm leading-relaxed break-words whitespace-pre-wrap'>
            {prompt}
          </p>
        </CopyCard>
      </DialogContent>
    </Dialog>
  );
}
