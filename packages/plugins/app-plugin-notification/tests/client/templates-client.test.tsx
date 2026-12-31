import { useState, type ComponentProps, type ReactElement } from 'react';
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { apiClientToken } from '@nocobase/app-client';
import {
  AuthorizationClient,
  authorizationClientToken,
} from '@nocobase/app-plugin-authorization/client';
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { getLocaleDisplayName } from '@nocobase/i18n';
import { describe, expect, it } from 'vitest';
import {
  invalidPlaceholders,
  isValidDraft,
} from '../../client/components/template-draft.js';
import { NotificationKinds } from '../../client/components/templates.js';
import { Sheet, SheetContent } from '../../client/components/ui/sheet.js';
import { pickPreviewLocale } from '../../client/template-language.js';
import enUS from '../../client/locales/en-US.js';
import zhCN from '../../client/locales/zh-CN.js';
import type {
  NotificationTemplateEdition,
  NotificationTemplateView,
} from '../../shared/templates.js';

const example = (key: string, defaultValue: string) => ({
  ns: '@nocobase/example',
  key,
  defaultValue,
});

const item: NotificationTemplateView = {
  id: 'task.assigned',
  name: example('assigned', 'Task assigned'),
  category: example('category', 'Tasks'),
  contributor: '@nocobase/example',
  contributorLabel: example('contributor', 'Examples'),
  trigger: 'Task created',
  recipients: 'Assignee',
  businessRule: 'On business action',
  locales: ['en-US', 'zh-CN', 'ja-JP'],
  localeMode: 'separate',
  languagePolicy: 'One language per message',
  variables: [{ name: 'title', description: 'Task title' }],
  policies: [
    { type: 'in-app', policy: 'required', adjustable: false },
    { type: 'email', policy: 'off', adjustable: true },
  ],
  channels: [
    // A configured channel of a concrete type adds no column of its own.
    { name: 'legacy', type: 'smtp', configured: true, enabled: false },
    {
      name: 'inbox',
      type: 'in-app',
      label: example('inbox', 'Task inbox'),
      typeLabel: {
        ns: '@nocobase/app-plugin-notification',
        key: 'templates.channelTypes.inApp',
        defaultValue: 'In-app message',
      },
      configured: true,
      enabled: false,
    },
  ],
};
const invitation: NotificationTemplateView = {
  ...item,
  id: 'users.invitation',
  name: 'User invitation',
  category: 'Accounts',
  trigger: 'Invitation sent',
  locales: ['en-US', 'zh-CN'],
  localeMode: 'combined',
  languagePolicy: 'All languages in the body',
  policies: undefined,
  channels: [
    { name: 'mailer', type: 'email', configured: false, enabled: null },
  ],
};
const editable: NotificationTemplateView = {
  ...item,
  id: 'approval.requested',
  name: 'Approval requested',
  locales: ['en-US', 'zh-CN'],
  variables: [
    ...item.variables,
    {
      name: 'document.title',
      group: example('document', 'Document'),
      description: example('documentTitle', 'Document title'),
    },
  ],
};
const templates = [item, invitation, editable];

/** Saved application defaults of `approval.requested`, per language. */
const edition = (overrides: { title?: string; body?: string }) => ({
  revision: 2,
  defaults: { title: 'Review {{title}}', body: 'Please review' },
  overrides,
});

function Page({
  initial = null,
  channels,
}: {
  initial?: string | null;
  channels?: ComponentProps<typeof NotificationKinds>['channels'];
}): ReactElement {
  const [id, setId] = useState<string | null>(initial);
  return (
    <NotificationKinds selectedId={id} onSelect={setId} channels={channels} />
  );
}

async function renderPage({
  list = { data: templates } as unknown,
  locale,
  initial,
  channels,
  saved = {},
  byChannel = false,
  previewReady,
  revision,
  detail,
  kind,
  editionOf,
}: {
  list?: unknown;
  locale?: string;
  initial?: string;
  channels?: ComponentProps<typeof NotificationKinds>['channels'];
  saved?: { title?: string; body?: string };
  byChannel?: boolean;
  previewReady?: Promise<void>;
  /** The revision the server holds; a change from an older one answers 409. */
  revision?: () => number;
  /** What `task.assigned` answers besides its own fields. */
  detail?: Partial<NotificationTemplateView>;
  /** What `approval.requested` answers besides its own fields. */
  kind?: Partial<NotificationTemplateView>;
  /** What the edition of `approval.requested` holds besides its own fields, read on every preview. */
  editionOf?: (
    channelType: string | undefined,
  ) => Partial<NotificationTemplateEdition>;
} = {}) {
  const calls: string[] = [];
  const bodies: unknown[] = [];
  await renderWithApp(<Page initial={initial ?? null} channels={channels} />, {
    namespace: '@nocobase/app-plugin-notification',
    ...(locale ? { locale } : {}),
    namespaces: {
      '@nocobase/app-plugin-notification': {
        'en-US': () => Promise.resolve(enUS),
        'zh-CN': () => Promise.resolve(zhCN),
      },
      '@nocobase/example': {
        'en-US': async () => ({
          assigned: 'Task assigned',
          document: 'Document',
          documentTitle: 'Document title',
          category: 'Tasks',
          contributor: 'Examples',
          inbox: 'Task inbox',
        }),
        'zh-CN': async () => ({
          assigned: '任务已分配',
          document: '文档',
          documentTitle: '文档标题',
          category: '任务',
          contributor: '示例',
          inbox: '任务收件箱',
        }),
      },
    },
    services: (app) => {
      app.container.instance(
        authorizationClientToken,
        new AuthorizationClient(app.container.resolve(apiClientToken)),
      );
    },
    fetch: answerApi(async ({ path, method, json }) => {
      calls.push(
        method === 'POST'
          ? `${method} ${path} ${(json as { locale: string }).locale}`
          : `${method} ${path}`,
      );
      if (method !== 'GET') bodies.push(json);
      if (path === 'authorization/permissions')
        return { data: { unrestricted: true, permissions: [] } };
      if (path === 'notifications/templates') return list;
      if (path === 'notifications/templates/approval.requested') {
        if (method === 'GET')
          return {
            data: {
              ...editable,
              ...(byChannel ? { templateByChannel: true } : {}),
              ...kind,
            },
          };
        return revision &&
          revision() !== (json as { revision: number }).revision
          ? Response.json(
              { error: { status: 'ABORTED', reason: 'TEMPLATE_CHANGED' } },
              { status: 409 },
            )
          : { data: true };
      }
      if (path === 'notifications/templates/approval.requested/preview') {
        if (previewReady) await previewReady;
        const { draft, channelType } = json as {
          draft?: { body?: string };
          channelType?: string;
        };
        return {
          data: {
            synthetic: true,
            requestedLocale: (json as { locale: string }).locale,
            effectiveLocale: (json as { locale: string }).locale,
            channelType,
            edition: {
              ...(channelType === 'email'
                ? { ...edition({ title: 'Email title' }), revision: 5 }
                : revision && revision() !== 2
                  ? { ...edition({ title: 'Theirs' }), revision: revision() }
                  : edition(saved)),
              ...editionOf?.(channelType),
            },
            definition: { title: 'Review {{title}}', body: 'Please review' },
            content: {
              title: 'Review Budget',
              body:
                draft?.body?.replace('{{title}}', 'Budget') || 'Please review',
            },
          },
        };
      }
      for (const template of templates) {
        if (path === `notifications/templates/${template.id}`)
          return {
            data: template === item ? { ...template, ...detail } : template,
          };
        if (path === `notifications/templates/${template.id}/preview`)
          return {
            data: {
              synthetic: true,
              requestedLocale: (json as { locale: string }).locale,
              effectiveLocale: 'en-US',
              definition: { title: '{{title}}', body: 'Template' },
              content: {
                title: 'Sample task',
                body: 'Synthetic example',
                html: '<img src="https://example.invalid/track"><script>alert(1)</script>',
              },
            },
          };
      }
      return new Response(null, { status: 404 });
    }),
  });
  return Object.assign(calls, { bodies });
}

describe('notification template directory', () => {
  it('marks ordinary edited templates without an empty channel text column', async () => {
    await renderPage({
      list: {
        data: [
          {
            ...editable,
            templateSummary: {
              customized: true,
              channels: [],
              customizedLocales: ['en-US'],
            },
          },
          {
            ...editable,
            id: 'approval.unchanged',
            name: 'Unchanged',
            templateSummary: {
              customized: false,
              channels: [],
              customizedLocales: [],
            },
          },
        ],
      },
    });
    expect(await screen.findByText(enUS.templates.modifiedBadge)).toBeVisible();
    expect(screen.queryByText(enUS.templates.templateMode)).toBeNull();
    fireEvent.click(screen.getByRole('combobox', { name: 'Template status' }));
    const only = await screen.findByRole('option', { name: 'Customized only' });
    expect(
      screen.queryByRole('option', { name: 'With channel overrides' }),
    ).toBeNull();
    fireEvent.pointerDown(only, { pointerType: 'mouse' });
    fireEvent.click(only);
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Unchanged' })).toBeNull(),
    );
    expect(
      screen.getByRole('button', { name: 'Approval requested' }),
    ).toBeVisible();
  });
  it('groups notifications by category with a column per message family and opens details in a drawer', async () => {
    const calls = await renderPage();
    const group = await screen.findByRole('rowgroup', { name: 'Tasks' });
    expect(screen.getByRole('rowgroup', { name: 'Accounts' })).toBeVisible();
    expect(
      screen.getAllByRole('columnheader').map((header) => header.textContent),
    ).toEqual([
      'Notification template',
      'In-app messages',
      'Email',
      'Last 7 days',
    ]);
    expect(
      within(screen.getByRole('rowgroup', { name: 'Accounts' })).getByText(
        /The sender selects the channels/u,
      ),
    ).toBeVisible();
    const card = within(group).getByRole('button', { name: /Task assigned/u });
    fireEvent.click(card);
    const drawer = await screen.findByRole('dialog');
    expect(await within(drawer).findByText('Sample task')).toBeVisible();
    expect(within(drawer).getByText('{{title}}')).toBeVisible();
    expect(drawer).toHaveTextContent('Provided by Examples');
    expect(drawer).toHaveTextContent('AlwaysPeople cannot change it');
    expect(within(drawer).getByText('task.assigned')).toBeVisible();
    expect(drawer.querySelector('img, iframe, script')).toBeNull();
    expect(calls.filter((call) => !call.includes('authorization'))).toEqual([
      'GET notifications/templates',
      'GET notifications/templates/task.assigned',
      'POST notifications/templates/task.assigned/preview en-US',
    ]);
    fireEvent.click(within(drawer).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('says in a tooltip, not in the heading, that a family has no channel set up', async () => {
    await renderPage({ channels: [] });
    const hint = 'No channel set up. Add or enable one on the Channels tab.';
    const header = await screen.findByRole('columnheader', { name: /Email/u });
    expect(header).toHaveTextContent(/^Email$/u);
    const icon = within(header).getByRole('button', { name: hint });
    expect(screen.queryByText(hint)).toBeNull();
    act(() => icon.focus());
    expect(await screen.findByText(hint)).toBeVisible();
  });

  it('aligns the channel cell under its header when no kind declares a message family', async () => {
    await renderPage({ list: { data: [invitation] } });
    const group = await screen.findByRole('rowgroup', { name: 'Accounts' });
    const headers = screen.getAllByRole('columnheader');
    expect(headers.map((header) => header.textContent)).toEqual([
      'Notification template',
      'Channel',
      'Last 7 days',
    ]);
    expect(
      within(group).getByRole('cell', { name: 'Accounts' }),
    ).toHaveAttribute('colspan', '3');
    const cells = within(group).getAllByRole('cell').slice(1);
    expect(cells).toHaveLength(headers.length);
    cells.forEach((cell, index) => {
      const align = (element: HTMLElement) =>
        /\btext-(center|right)\b/u.exec(element.className)?.[1] ?? 'left';
      expect(align(cell)).toBe(align(headers[index]!));
    });
  });

  it('previews a draft, keeps the drawer when a variable is unknown, and asks before discarding it', async () => {
    const calls = await renderPage({ initial: 'approval.requested' });
    const drawer = await screen.findByRole('dialog');
    const body = await within(drawer).findByRole('textbox', { name: 'Body' });
    fireEvent.change(body, { target: { value: 'Check {{owner}}' } });
    expect(within(drawer).getByRole('alert')).toHaveTextContent(
      'Unknown variables {{owner}}',
    );
    expect(within(drawer).getByRole('button', { name: 'Save' })).toBeDisabled();
    expect(within(drawer).getByText('Unsaved changes')).toBeVisible();
    fireEvent.change(body, { target: { value: 'Check {{document.title}}' } });
    // A declared dotted variable is known, so the draft can be saved.
    await waitFor(() => expect(within(drawer).queryByRole('alert')).toBeNull());
    expect(within(drawer).getByRole('button', { name: 'Save' })).toBeEnabled();
    fireEvent.change(body, { target: { value: 'Check {{title}}' } });
    expect(
      await within(drawer).findByText('Check Budget', {}, { timeout: 2000 }),
    ).toBeVisible();
    fireEvent.click(within(drawer).getByRole('button', { name: 'Close' }));
    const confirm = await screen.findByRole('alertdialog');
    fireEvent.click(
      within(confirm).getByRole('button', { name: 'Keep editing' }),
    );
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    fireEvent.click(within(drawer).getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(calls.bodies).toContainEqual({
        locale: 'en-US',
        revision: 2,
        overrides: { body: 'Check {{title}}' },
      }),
    );
    expect(calls.bodies).toContainEqual({
      locale: 'en-US',
      draft: { title: '', body: 'Check {{title}}' },
    });
  });

  it('keeps the read-only variable list hidden while loading the editor', async () => {
    const { promise, resolve } = Promise.withResolvers<void>();
    await renderPage({
      initial: editable.id,
      byChannel: true,
      previewReady: promise,
    });
    const drawer = within(await screen.findByRole('dialog'));
    await drawer.findByRole('combobox', { name: 'Channel' });
    expect(drawer.queryByText('{{document.title}}')).toBeNull();
    resolve();
    await drawer.findByRole('textbox', { name: 'Title' });
    expect(drawer.queryByText('{{document.title}}')).toBeNull();
  });

  it('guards unsaved text when switching channels and saves only the selected edition', async () => {
    const calls = await renderPage({ initial: editable.id, byChannel: true });
    const drawer = within(await screen.findByRole('dialog'));
    const body = await drawer.findByRole('textbox', { name: 'Body' });
    const channel = await drawer.findByRole('combobox', {
      name: 'Channel',
      expanded: false,
    });
    expect(channel).toHaveTextContent('In-app messages');
    fireEvent.change(body, { target: { value: 'Inbox draft' } });
    fireEvent.click(channel);
    const option = await screen.findByRole('option', { name: 'Email' });
    fireEvent.pointerDown(option, { pointerType: 'mouse' });
    fireEvent.click(option);
    const confirm = within(await screen.findByRole('alertdialog'));
    fireEvent.click(confirm.getByRole('button', { name: 'Discard changes' }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    expect(await drawer.findByDisplayValue('Email title')).toBeVisible();
    const email = drawer.getByRole<HTMLTextAreaElement>('textbox', {
      name: 'Body',
    });
    expect(email).toHaveValue('');
    const title = drawer.getByRole<HTMLInputElement>('textbox', {
      name: 'Title',
    });
    expect(drawer.queryByText('{{document.title}}')).toBeNull();
    expect(drawer.queryByText('Document title')).toBeNull();
    const insertTitle = await drawer.findByRole('button', {
      name: 'Insert variable (Title)',
      expanded: false,
    });
    title.focus();
    title.setSelectionRange(6, 11);
    email.focus();
    fireEvent.click(insertTitle);
    const documentSubmenu = await within(
      await screen.findByRole('menu'),
    ).findByRole('menuitem', {
      name: 'Document',
      expanded: false,
    });
    fireEvent.click(documentSubmenu);
    fireEvent.click(
      await screen.findByRole('menuitem', {
        name: /^Document title/,
      }),
    );
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
    expect(title).toHaveValue('Email {{document.title}}');
    expect(email).toHaveValue('');
    await waitFor(() => expect(title).toHaveFocus());
    expect(title.selectionStart).toBe(title.value.length);
    fireEvent.change(email, { target: { value: 'Read !' } });
    const insertBody = await drawer.findByRole('button', {
      name: 'Insert variable (Body)',
      expanded: false,
    });
    email.focus();
    email.setSelectionRange(5, 5);
    title.focus();
    fireEvent.click(insertBody);
    fireEvent.click(
      await within(await screen.findByRole('menu')).findByRole('menuitem', {
        name: /^Task title/,
      }),
    );
    await waitFor(() => expect(email).toHaveFocus());
    expect(email.selectionStart).toBe(14);
    expect(await drawer.findByText('Read Budget!')).toBeVisible();
    expect(calls.bodies).toContainEqual({
      locale: 'en-US',
      channelType: 'email',
      draft: { title: 'Email {{document.title}}', body: 'Read {{title}}!' },
    });
    fireEvent.click(drawer.getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(calls.bodies).toContainEqual({
        locale: 'en-US',
        channelType: 'email',
        revision: 5,
        overrides: {
          title: 'Email {{document.title}}',
          body: 'Read {{title}}!',
        },
      }),
    );
  });

  it('restores the built-in text after confirming', async () => {
    const calls = await renderPage({
      initial: 'approval.requested',
      saved: { title: 'Custom' },
    });
    const drawer = await screen.findByRole('dialog');
    expect(await within(drawer).findByText('Using custom text')).toBeVisible();
    fireEvent.click(
      within(drawer).getByRole('button', { name: 'Restore built-in text' }),
    );
    const confirm = await screen.findByRole('alertdialog');
    fireEvent.click(
      within(confirm).getByRole('button', { name: 'Restore built-in text' }),
    );
    await waitFor(() =>
      expect(calls).toContain(
        'DELETE notifications/templates/approval.requested',
      ),
    );
    expect(calls.bodies).toContainEqual({ locale: 'en-US', revision: 2 });
    expect(calls.some((call) => call.startsWith('PUT'))).toBe(false);
  });

  it('keeps the draft when somebody else saved first, until the latest text is loaded', async () => {
    let current = 2;
    const calls = await renderPage({
      initial: 'approval.requested',
      revision: () => current,
    });
    const drawer = within(await screen.findByRole('dialog'));
    const title = await drawer.findByRole('textbox', { name: 'Title' });
    fireEvent.change(title, { target: { value: 'Mine' } });
    current = 3;
    fireEvent.click(drawer.getByRole('button', { name: 'Save' }));
    const notice = await drawer.findByRole('alert');
    expect(notice).toHaveTextContent(enUS.templates.conflictTitle);
    // Typing on neither hides the notice nor offers to save over the newer text.
    fireEvent.change(title, { target: { value: 'Mine too' } });
    expect(drawer.getByRole('alert')).toBeVisible();
    expect(title).toHaveValue('Mine too');
    expect(drawer.getByRole('button', { name: 'Save' })).toBeDisabled();
    expect(calls.filter((call) => call.startsWith('PUT'))).toHaveLength(1);
    fireEvent.click(
      drawer.getByRole('button', { name: enUS.templates.loadLatest }),
    );
    await waitFor(() => expect(title).toHaveValue('Theirs'));
    expect(drawer.queryByRole('alert')).toBeNull();
    await waitFor(() => expect(title).toHaveFocus());
    fireEvent.change(title, { target: { value: 'Mine again' } });
    fireEvent.click(drawer.getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(calls.bodies).toContainEqual({
        locale: 'en-US',
        revision: 3,
        overrides: { title: 'Mine again' },
      }),
    );
  });

  it('marks a direct-only template, without the policies and count that do not apply to it', async () => {
    await renderPage({
      list: {
        data: [{ ...item, deliveryMode: 'direct-only', sentLast7Days: 0 }],
      },
      initial: item.id,
      detail: { deliveryMode: 'direct-only' },
    });
    const drawer = await screen.findByRole('dialog');
    expect(
      await within(drawer).findByText(enUS.templates.directOnlyHint),
    ).toBeVisible();
    expect(drawer).not.toHaveTextContent('People cannot change it');
    const [, row] = await screen.findAllByRole('row', {
      name: /Task assigned|Tasks/u,
      hidden: true,
    });
    expect(row).toHaveTextContent(enUS.templates.directOnly);
    expect(row).toHaveTextContent(/—$/u);
    expect(row).not.toHaveTextContent('Always');
  });

  it('searches translated text', async () => {
    await renderPage();
    const search = await screen.findByLabelText(
      'Search notification templates',
    );
    fireEvent.change(search, { target: { value: 'missing' } });
    expect(screen.getByText('No templates match these filters')).toBeVisible();
    // The filters stay above, with the button that clears them under the message.
    expect(search).toBeVisible();
    expect(screen.queryByRole('table')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.getByRole('rowgroup', { name: 'Tasks' })).toBeVisible();
    await waitFor(() => expect(search).toHaveFocus());
    fireEvent.change(search, { target: { value: 'missing' } });
    fireEvent.change(search, { target: { value: 'invitation' } });
    expect(screen.queryByRole('rowgroup', { name: 'Tasks' })).toBeNull();
    expect(
      screen.getByRole('button', { name: /User invitation/u }),
    ).toBeVisible();
  });

  it('shows translated names and previews in the interface language', async () => {
    const calls = await renderPage({
      locale: 'zh-CN',
      initial: 'task.assigned',
    });
    const drawer = await screen.findByRole('dialog');
    expect(
      await within(drawer).findByRole('heading', { name: '任务已分配' }),
    ).toBeVisible();
    expect(
      await within(drawer).findByRole('combobox', { name: /语言/u }),
    ).toHaveTextContent('简体中文');
    expect(calls).toContain(
      'POST notifications/templates/task.assigned/preview zh-CN',
    );
    expect(
      screen.getByRole('rowgroup', { name: '任务', hidden: true }),
    ).toBeInTheDocument();
  });

  it('hides the language choice for a message that combines every language', async () => {
    await renderPage({ initial: 'users.invitation' });
    const drawer = await screen.findByRole('dialog');
    expect(
      await within(drawer).findByText(
        /Every recipient receives the same content/u,
      ),
    ).toHaveTextContent(
      `${getLocaleDisplayName('en-US', 'en-US')} and Simplified Chinese`,
    );
    await within(drawer).findByText('Sample task');
    expect(within(drawer).queryByRole('combobox')).toBeNull();
    expect(
      within(drawer).getByText(/comes from its plugin's code/u),
    ).toBeVisible();
  });

  it('distinguishes an empty registry from denied access and a retryable failure', async () => {
    await renderPage({ list: { data: [] } });
    expect(
      await screen.findByText('No notification templates yet'),
    ).toBeVisible();
    expect(screen.queryByRole('toolbar')).toBeNull();
  });

  it('does not offer retry on a permission denial', async () => {
    await renderPage({
      list: new Response(
        JSON.stringify({
          error: {
            reason: 'NOTIFICATION_TEMPLATES_FORBIDDEN',
            message: 'Forbidden',
          },
        }),
        { status: 403, headers: { 'content-type': 'application/json' } },
      ),
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You do not have permission',
    );
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
  });

  it('offers retry after a server error', async () => {
    await renderPage({ list: new Response(null, { status: 500 }) });
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Retry' })).toBeVisible(),
    );
  });

  it('supports shared default + dynamic channel override tabs and status filtering', async () => {
    const approvalKind: NotificationTemplateView = {
      ...editable,
      id: 'approvalFlows.todo',
      name: 'Approval: New task',
      category: 'Approvals',
      contributorLabel: 'Approvals',
      variables: [
        { name: 'document.title', description: 'Document title' },
        { name: 'document.url', description: 'Link', appendedTo: ['email'] },
      ],
      channelOverrides: true,
      channels: [
        { name: 'inbox', type: 'in-app', configured: true, enabled: true },
        { name: 'mail', type: 'email', configured: true, enabled: true },
      ],
      templateSummary: {
        customized: true,
        customizedLocales: ['en-US'],
        channels: ['email'],
      },
      policies: [
        { type: 'in-app', policy: 'sender', adjustable: false },
        { type: 'email', policy: 'sender', adjustable: false },
        { type: 'web-push', policy: 'sender', adjustable: false },
      ],
    };
    const unmodifiedKind: NotificationTemplateView = {
      ...approvalKind,
      id: 'approvalFlows.cc',
      name: 'Approval: Copy',
      templateSummary: {
        customized: false,
        customizedLocales: [],
        channels: [],
      },
    };
    const calls: { path: string; method: string; json?: unknown }[] = [];
    await renderWithApp(<Page initial={null} />, {
      namespace: '@nocobase/app-plugin-notification',
      namespaces: {
        '@nocobase/app-plugin-notification': {
          'en-US': () => Promise.resolve(enUS),
          'zh-CN': () => Promise.resolve(zhCN),
        },
      },
      services: (app) => {
        app.container.instance(
          authorizationClientToken,
          new AuthorizationClient(app.container.resolve(apiClientToken)),
        );
      },
      fetch: answerApi(async ({ path, method, json }) => {
        calls.push({ path, method, json });
        if (path === 'authorization/permissions')
          return { data: { unrestricted: true, permissions: [] } };
        if (path === 'notifications/templates')
          return { data: [approvalKind, unmodifiedKind] };
        if (path === `notifications/templates/${approvalKind.id}`)
          return { data: method === 'DELETE' ? true : approvalKind };
        if (path === `notifications/templates/${approvalKind.id}/preview`) {
          const body = json as {
            locale: string;
            channelType?: string;
            previewChannelType?: string;
          };
          return {
            data: {
              synthetic: true,
              requestedLocale: body.locale,
              effectiveLocale: body.locale,
              channelType: body.channelType ?? body.previewChannelType,
              edition:
                body.channelType === 'email'
                  ? {
                      revision: 3,
                      defaults: { title: 'Shared title', body: 'Shared body' },
                      overrides: { title: 'Email custom title' },
                      customizedChannels: ['email'],
                    }
                  : {
                      revision: 1,
                      defaults: {
                        title: 'Default title',
                        body: 'Default body',
                      },
                      overrides: { title: 'Shared title' },
                      customizedChannels: ['email'],
                    },
              definition: { title: 'Shared title', body: 'Shared body' },
              content: {
                title:
                  body.channelType === 'email'
                    ? 'Email custom title'
                    : 'Shared title',
                body:
                  body.previewChannelType === 'email'
                    ? 'Shared body\n\nhttps://app.example.test/1'
                    : 'Shared body',
              },
            },
          };
        }
        return new Response(null, { status: 404 });
      }),
    });

    expect(await screen.findByText('Modified')).toBeVisible();
    expect(screen.getByText('Shared across channels')).toBeVisible();
    expect(screen.getByText('+Email')).toBeVisible();

    // Click row to open drawer in shared default tab with collapsed policy summary
    fireEvent.click(screen.getByRole('button', { name: 'Approval: New task' }));
    const drawer = within(await screen.findByRole('dialog'));
    expect(
      await drawer.findByRole('tab', {
        name: 'Shared (default)',
        selected: true,
      }),
    ).toBeVisible();
    expect(
      await drawer.findByRole('tab', { name: 'Email', selected: false }),
    ).toBeVisible();
    // Policy summary is collapsed by default
    const policyToggle = drawer.getByRole('button', {
      name: /Default policy and channels/u,
      expanded: false,
    });
    expect(policyToggle).toBeVisible();

    // The email preview explains the added link, unless the text already has it.
    const appended = /automatically append the link/u;
    const preview = drawer.getByRole('region', { name: 'Preview' });
    expect(drawer.queryByText(appended)).toBeNull();
    fireEvent.click(within(preview).getByRole('button', { name: 'Email' }));
    expect(await drawer.findByText(appended)).toBeVisible();
    fireEvent.change(drawer.getByLabelText('Body'), {
      target: { value: 'See {{document.url}}' },
    });
    await waitFor(() => expect(drawer.queryByText(appended)).toBeNull());
    fireEvent.change(drawer.getByLabelText('Body'), { target: { value: '' } });

    // Dirtying shared default then cancelling adding a channel override does not leave a ghost tab
    fireEvent.change(await drawer.findByLabelText('Title'), {
      target: { value: 'Unsaved shared title' },
    });
    fireEvent.click(
      drawer.getByRole('button', { name: /Add channel template/u }),
    );
    fireEvent.click(
      await within(await screen.findByRole('menu')).findByRole('menuitem', {
        name: 'In-app messages',
      }),
    );
    const discardCancel = within(await screen.findByRole('alertdialog'));
    fireEvent.click(
      discardCancel.getByRole('button', { name: 'Keep editing' }),
    );
    expect(drawer.queryByRole('tab', { name: 'In-app messages' })).toBeNull();
    // Restore original value before switching to Email tab
    fireEvent.change(drawer.getByLabelText('Title'), {
      target: { value: 'Shared title' },
    });

    // Switch to Email override tab and remove it
    fireEvent.click(drawer.getByRole('tab', { name: 'Email' }));
    expect(await drawer.findByDisplayValue('Email custom title')).toBeVisible();
    fireEvent.click(
      drawer.getByRole('button', { name: 'Remove channel override' }),
    );
    const confirm = within(await screen.findByRole('alertdialog'));
    fireEvent.click(
      confirm.getByRole('button', { name: 'Remove channel override' }),
    );
    await waitFor(() =>
      expect(calls).toContainEqual({
        path: 'notifications/templates/approvalFlows.todo',
        method: 'DELETE',
        json: {
          locale: 'en-US',
          channelType: 'email',
          revision: 3,
        },
      }),
    );
  });
});

describe('template draft', () => {
  const variables = [{ name: 'title' }, { name: 'document.ref-no' }];
  const invalid = (title: string, body = '') =>
    invalidPlaceholders({ title, body }, variables);

  it('refuses the placeholders the server refuses', () => {
    expect(invalid('{{title}} {{ document.ref-no }}')).toEqual([]);
    expect(invalid('{{title.owner}} {{document}} {{own-er}}')).toEqual([
      '{{title.owner}}',
      '{{document}}',
      '{{own-er}}',
    ]);
    expect(invalid('Open {{title', 'and }} close')).toEqual(['{{', '}}']);
    // Braces left open in the title do not pair with the ones in the body.
    expect(invalid('Open {{', 'title}}')).toEqual(['{{', '}}']);
  });

  it('refuses a part with only spaces, while an empty one uses the default', () => {
    expect(isValidDraft({ title: '', body: '' }, variables)).toBe(true);
    expect(isValidDraft({ title: ' ', body: '' }, variables)).toBe(false);
    expect(isValidDraft({ title: '', body: '\n' }, variables)).toBe(false);
  });
});

describe('template editor', () => {
  const open = async (options: Parameters<typeof renderPage>[0]) => {
    const calls = await renderPage({ initial: editable.id, ...options });
    const drawer = within(await screen.findByRole('dialog'));
    const title = await drawer.findByRole<HTMLInputElement>('textbox', {
      name: 'Title',
    });
    const body = drawer.getByRole<HTMLTextAreaElement>('textbox', {
      name: 'Body',
    });
    return { calls, drawer, title, body };
  };

  it('reports a text of only spaces beside its field, and clearing it restores the default', async () => {
    const { calls, drawer, title } = await open({ saved: { title: 'Mine' } });
    const save = drawer.getByRole('button', { name: 'Save' });
    fireEvent.change(title, { target: { value: '   ' } });
    expect(title).toHaveAccessibleDescription(enUS.templates.blankText);
    expect(save).toBeDisabled();
    fireEvent.change(title, { target: { value: 'Open {{title' } });
    expect(title).toBeValid();
    expect(drawer.getByRole('alert')).toHaveTextContent(
      'Unmatched braces {{. Write a variable as {{name}}.',
    );
    expect(save).toBeDisabled();
    fireEvent.change(title, { target: { value: '' } });
    expect(drawer.queryByRole('alert')).toBeNull();
    fireEvent.click(save);
    await waitFor(() =>
      expect(calls.bodies).toContainEqual({
        locale: 'en-US',
        revision: 2,
        overrides: {},
      }),
    );
  });

  it('fills an empty field with the default text without saving it', async () => {
    const { calls, drawer, title, body } = await open({ byChannel: true });
    fireEvent.click(
      drawer.getByRole('button', { name: 'Use default text (Title)' }),
    );
    expect(title).toHaveValue('Review {{title}}');
    expect(body).toHaveValue('');
    await waitFor(() => expect(title).toHaveFocus());
    expect(title.selectionStart).toBe(title.value.length);
    expect(
      drawer.queryByRole('button', { name: 'Use default text (Title)' }),
    ).toBeNull();
    expect(
      drawer.getByRole('button', { name: 'Use default text (Body)' }),
    ).toBeVisible();
    expect(calls.some((call) => call.startsWith('PUT'))).toBe(false);
  });

  it('offers the shared text only on the tab of one channel', async () => {
    const { drawer } = await open({
      kind: { channelOverrides: true },
      editionOf: () => ({ customizedChannels: ['email'] }),
    });
    expect(
      drawer.getByRole('button', { name: 'Use default text (Body)' }),
    ).toBeVisible();
    fireEvent.click(drawer.getByRole('tab', { name: 'Email' }));
    fireEvent.click(
      await drawer.findByRole('button', { name: 'Use shared text (Body)' }),
    );
    expect(drawer.getByRole('textbox', { name: 'Body' })).toHaveValue(
      'Please review',
    );
  });

  it('marks the languages with changed text and says who changed this one, until it is restored', async () => {
    let customized = true;
    const { drawer } = await open({
      kind: {
        // As old as the drawer: the list each preview brings wins.
        templateSummary: {
          customized: true,
          channels: [],
          customizedLocales: ['zh-CN'],
        },
      },
      editionOf: () =>
        customized
          ? {
              overrides: { title: 'Mine' },
              customizedLocales: ['en-US'],
              updatedById: 'u1',
              updatedByName: 'Alice',
              updatedAt: '2026-12-01T08:00:00.000Z',
            }
          : { customizedLocales: [] },
    });
    const marked = async () => {
      fireEvent.click(drawer.getByRole('combobox', { name: 'Language' }));
      const list = await screen.findByRole('listbox');
      const options = within(list)
        .getAllByRole('option')
        .filter((option) => option.textContent.includes('Modified'))
        .map((option) => option.textContent);
      fireEvent.keyDown(list, { key: 'Escape' });
      await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
      return options;
    };
    expect(
      drawer.getByText(/^Last changed by Alice, Dec 1, 2026/),
    ).toBeVisible();
    expect(await marked()).toEqual([
      expect.stringMatching(/English.*Modified$/) as string,
    ]);
    customized = false;
    fireEvent.click(
      drawer.getByRole('button', { name: 'Restore built-in text' }),
    );
    fireEvent.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', {
        name: 'Restore built-in text',
      }),
    );
    expect(await drawer.findByText('Using the built-in text')).toBeVisible();
    expect(drawer.queryByText(/Last changed/)).toBeNull();
    expect(await marked()).toEqual([]);
  });

  it('searches many variables in one flat list, and offers no search for ten', async () => {
    const fields = (count: number) =>
      Array.from({ length: count }, (_, index) => ({
        name: `values.field-${index}`,
        group: 'Fields',
        description: `Field number ${index}`,
      }));
    const { drawer, body } = await open({ kind: { variables: fields(11) } });
    fireEvent.change(body, { target: { value: 'A B' } });
    body.setSelectionRange(2, 2);
    fireEvent.click(
      drawer.getByRole('button', { name: 'Insert variable (Body)' }),
    );
    const search = await screen.findByRole('searchbox', {
      name: 'Search variables',
    });
    expect(screen.getByRole('menuitem', { name: 'Fields' })).toBeVisible();
    fireEvent.change(search, { target: { value: 'FIELD-7' } });
    expect(
      screen.getAllByRole('menuitem').map((item) => item.textContent),
    ).toEqual(['Field number 7{{values.field-7}}']);
    fireEvent.change(search, { target: { value: 'nothing' } });
    expect(screen.getByText('No matching variables')).toBeVisible();
    fireEvent.change(search, { target: { value: 'number 7' } });
    fireEvent.keyDown(search, { key: 'ArrowDown' });
    expect(screen.getByRole('menuitem')).toHaveFocus();
    fireEvent.keyDown(screen.getByRole('menuitem'), { key: 'Enter' });
    expect(body).toHaveValue('A {{values.field-7}}B');
    await waitFor(() => expect(body).toHaveFocus());
  });

  it('offers no search for ten variables', async () => {
    const { drawer } = await open({
      kind: {
        variables: Array.from({ length: 10 }, (_, index) => ({
          name: `field-${index}`,
          description: `Field ${index}`,
        })),
      },
    });
    fireEvent.click(
      drawer.getByRole('button', { name: 'Insert variable (Title)' }),
    );
    expect(await screen.findAllByRole('menuitem')).toHaveLength(10);
    expect(screen.queryByRole('searchbox')).toBeNull();
  });
});

describe('preview language', () => {
  it('prefers the interface language, then its base language, then the first locale', () => {
    expect(pickPreviewLocale(['en-US', 'zh-CN'], 'zh-CN')).toBe('zh-CN');
    expect(pickPreviewLocale(['en-US', 'zh-TW'], 'zh-CN')).toBe('zh-TW');
    expect(pickPreviewLocale(['en-US', 'de-DE'], 'ja-JP')).toBe('en-US');
  });
});

describe('sheet', () => {
  it('names its close button in the interface language', async () => {
    await renderWithApp(
      <Sheet open>
        <SheetContent aria-describedby={undefined}>Details</SheetContent>
      </Sheet>,
      {
        namespace: '@nocobase/app-plugin-notification',
        locale: 'zh-CN',
        namespaces: {
          '@nocobase/app-plugin-notification': {
            'en-US': () => Promise.resolve(enUS),
            'zh-CN': () => Promise.resolve(zhCN),
          },
        },
      },
    );

    expect(
      await within(await screen.findByRole('dialog')).findByRole('button', {
        name: '关闭',
      }),
    ).toBeInTheDocument();
  });
});
