import { NavigationGuardProvider } from '@nocobase/app-client';
import { I18nRuntime } from '@nocobase/i18n';
import { MAIL_PROVIDER_PRESETS } from '../../shared/provider-presets.js';
import { I18nProvider, NamespaceScope } from '@nocobase/i18n/client';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { MemoryRouter } from 'react-router';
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
        <MemoryRouter>
          <NavigationGuardProvider>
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
            </I18nProvider>
          </NavigationGuardProvider>
        </MemoryRouter>,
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
      // The required mark follows the label; the control says it is required.
      for (const label of [messages.labels.name, messages.templates.name])
        expect(screen.getByLabelText(`${label}*`)).toBeRequired();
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

type Messages = { readonly [key: string]: string | Messages };

function flatten(messages: Messages, prefix = ''): [string, string][] {
  return Object.entries(messages).flatMap(([key, value]) =>
    typeof value === 'string'
      ? [[`${prefix}${key}`, value]]
      : flatten(value, `${prefix}${key}.`),
  );
}

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory())
      return entry.name === 'locales' ? [] : sourceFiles(file);
    return /\.tsx?$/u.test(entry.name) ? [file] : [];
  });
}

describe('Mail locale packs', () => {
  const english = async () =>
    new Map(flatten((await locales['en-US']()).default as Messages));

  it('defines every literal key the client and shared code translate', async () => {
    const keys = await english();
    const referenced = [
      ...sourceFiles(path.resolve(import.meta.dirname, '../../client')),
      ...sourceFiles(path.resolve(import.meta.dirname, '../../shared')),
    ].flatMap((file) =>
      [
        ...readFileSync(file, 'utf8').matchAll(/\bt\(\s*['"]([\w.-]+)['"]/gu),
      ].map((match) => match[1]),
    );
    expect(referenced.length).toBeGreaterThan(100);
    expect(
      [...new Set(referenced)].filter(
        (key) => !keys.has(key) && !keys.has(`${key}_other`),
      ),
    ).toEqual([]);
  });

  it('uses the singular for a count of one', async () => {
    const runtime = new I18nRuntime({
      defaultLocale: 'en-US',
      locales: ['en-US'],
    });
    runtime.registerNamespace(MAIL_PLUGIN_NS, locales);
    await runtime.init('en-US');
    const t = runtime.getFixedT(MAIL_PLUGIN_NS, 'en-US');
    expect(
      [
        'pages.settings.runtime.minutes',
        'pages.settings.runtime.days',
        'pages.logs.processed',
        'pages.settings.provider.quotaPerUser',
        'pagination.total',
        'workspace.attachmentCount',
      ].map((key) => t(key, { count: 1 })),
    ).toEqual([
      '1 minute',
      '1 day',
      '1 message',
      '1 unit per user per minute',
      '1 record',
      '1 attachment',
    ]);
  });

  // Product names and file names that every language keeps in English.
  const untranslated = new Set([
    'pages.settings.providerTypes.imap-smtp',
    'pages.settings.provider.fields.clientId',
    'pages.settings.provider.fields.clientSecret',
    'pages.settings.guide.configYml',
    ...MAIL_PROVIDER_PRESETS.map(
      ({ key }) => `pages.settings.providerPresets.${key}`,
    ),
  ]);

  it.each(Object.keys(locales).filter((locale) => locale !== 'en-US'))(
    'leaves no English sentence untranslated in %s',
    async (locale) => {
      const keys = await english();
      const messages = flatten((await locales[locale]()).default as Messages);
      expect(
        messages
          .filter(
            ([key, value]) =>
              !untranslated.has(key) &&
              keys.get(key) === value &&
              /[a-z]{2,}\W+[a-z]{2,}/iu.test(
                value.replace(/\{\{[^}]*\}\}/gu, ''),
              ),
          )
          .map(([key]) => key),
      ).toEqual([]);
    },
  );
});
