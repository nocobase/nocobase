import { I18nRuntime } from '@nocobase/i18n';
import { I18nProvider, NamespaceScope } from '@nocobase/i18n/client';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../client/runtime.js', () => {
  const mail = { listLabels: async () => [], listTemplates: async () => [] };
  return { useMailClient: () => mail };
});

import {
  MailConversationView,
  MailLabelManager,
  MailTemplateManager,
} from '@nocobase/app-plugin-mail/client/components';
import { MailMessageList } from '../../client/components/mail-message-list.js';
import type { MailMessage } from '../../client/mail-client.js';
import { mailMessageListRow } from '../../shared/message-rows.js';
import locales from '../../client/locales/index.js';
import { MAIL_PLUGIN_NS } from '../../client/namespace.js';

const message: MailMessage = {
  id: 'message-1',
  accountId: 'account-1',
  providerMessageId: 'message-1',
  folderIds: [],
  labelIds: [],
  to: [],
  cc: [],
  bcc: [],
  replyTo: [],
  references: [],
  subject: 'Project update',
  text: 'Hello',
  read: true,
  starred: false,
  draft: false,
  todo: false,
  hasAttachments: false,
  attachments: [],
};

describe('public Mail components outside the plugin namespace', () => {
  it.each(['en-US', 'zh-CN'] as const)(
    'uses Mail translations in %s',
    async (locale) => {
      const runtime = new I18nRuntime({
        defaultLocale: 'en-US',
        locales: ['en-US', 'zh-CN'],
        applicationNamespace: '@test/host',
      });
      runtime.registerNamespace(MAIL_PLUGIN_NS, locales);
      await runtime.init(locale);
      render(
        <I18nProvider runtime={runtime}>
          <NamespaceScope ns='@test/host'>
            <MailLabelManager />
            <MailTemplateManager />
            <MailConversationView
              actions={{
                delete: vi.fn(),
                saveNote: vi.fn(),
                toggleRead: vi.fn(),
                toggleStarred: vi.fn(),
              }}
              labels={{
                attachmentCount: String,
                conversation: String,
                loadMore: '',
                noSubject: '',
                selectMessage: '',
                unknownSender: '',
                labels: '',
                note: 'Host note',
                notePlaceholder: '',
                saveNote: '',
                todo: '',
                more: 'Host more',
              }}
              messages={[message]}
              onLoadMore={vi.fn()}
            />
            <MailMessageList
              labels={{ empty: '', noSubject: '', unknownSender: '' }}
              onSelect={vi.fn()}
              rows={[
                mailMessageListRow([
                  {
                    ...message,
                    id: 'listed',
                    hasAttachments: true,
                    note: 'Call back',
                    todo: true,
                  },
                ]),
              ]}
            />
          </NamespaceScope>
        </I18nProvider>,
      );
      const messages = (await locales[locale]()).default;
      expect(await screen.findByText(messages.labels.empty)).toBeVisible();
      expect(await screen.findByText(messages.templates.empty)).toBeVisible();
      expect(
        screen.getByRole('combobox', {
          name: messages.workspace.editor.fontSize,
        }),
      ).toBeVisible();
      expect(
        screen.getByRole('combobox', {
          name: messages.workspace.editor.heading,
        }),
      ).toBeVisible();
      expect(
        screen.getByRole('button', { name: messages.workspace.editor.link }),
      ).toBeVisible();
      expect(
        screen.getByRole('button', { name: messages.workspace.editor.image }),
      ).toBeVisible();
      for (const label of [
        messages.workspace.hasAttachments,
        messages.workspace.hasNote,
        messages.workspace.todo,
      ])
        expect(screen.getByLabelText(label)).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Host more' }));
      fireEvent.click(
        await screen.findByRole('menuitem', { name: 'Host note' }),
      );
      const dialog = await screen.findByRole('dialog', { name: 'Host note' });
      expect(
        within(dialog).getByRole('button', { name: messages.dev.closePanel }),
      ).toBeVisible();
    },
  );
});
