import { createTestNotificationRuntime } from '@nocobase/notification/testing';
import { notificationServiceToken } from '@nocobase/notification';
import { describe, expect, it, vi } from 'vitest';
import { ServiceContainer } from '@nocobase/service-provider';
import {
  authenticationToken,
  type Auth,
} from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type Authorization,
} from '@nocobase/app-plugin-authorization';
import { ApiError, findUndeclaredApiRoutes } from '@nocobase/app-server/router';
import {
  NotificationTemplateInvalidError,
  NotificationTemplateRegistry,
  describeNotificationTemplateChannel,
  type NotificationTemplateDefinition,
  type NotificationTemplateKey,
  type NotificationTemplateOverride,
  type NotificationTemplateStore,
} from '../server/templates.js';
import { Hono } from 'hono';
import listKinds from '../server/routes/settings/kinds/list.js';
import getKind from '../server/routes/settings/kinds/get.js';
import { taskReminder } from './fixtures/task-reminder.js';
import updateTemplate from '../server/routes/settings/kinds/update-template.js';
import previewKind from '../server/routes/settings/kinds/preview.js';
import {
  notificationRuntimeToken,
  type NotificationRuntime,
} from '../server/runtime.js';

function definition(
  overrides: Partial<NotificationTemplateDefinition> = {},
): NotificationTemplateDefinition {
  return {
    id: 'example.assigned',
    contributor: 'example',
    category: 'Tasks',
    name: 'Task assigned',
    trigger: 'Task created',
    recipients: 'Assignee',
    businessRule: 'Business triggered',
    locales: ['en-US'],
    languagePolicy: 'English only',
    variables: [{ name: 'title', description: 'Task title' }],
    channels: () => [
      { name: 'inbox', type: 'in-app', configured: true, enabled: true },
    ],
    render: (_locale, example) => ({
      title: example === 'sample' ? 'New task: Sample' : 'New task: {{title}}',
      body: 'Synthetic content',
    }),
    ...overrides,
  };
}

describe('source-owned template directory', () => {
  it('identifies conflicting legacy and core template stores', () => {
    const registry = new NotificationTemplateRegistry();
    expect(() =>
      registry.register(
        definition({
          store: { get: vi.fn(), save: vi.fn() },
          applicationTemplate: {
            read: vi.fn(),
            save: vi.fn(),
            sample: vi.fn(),
          },
        }),
      ),
    ).toThrow(
      expect.objectContaining({
        code: 'TEMPLATE_STORE_CONFLICT',
        message: expect.stringContaining('applicationTemplate'),
      }),
    );
  });
  it('reflects registration, replacement and removal, rejecting duplicate ids', async () => {
    const registry = new NotificationTemplateRegistry();
    expect(registry.list()).toEqual([]);
    const group = { ns: 'example', key: 'task', defaultValue: 'Task' };
    const remove = registry.register(
      definition({
        variables: [{ name: 'title', description: 'Task title', group }],
      }),
    );
    expect(registry.get('example.assigned')?.variables[0]?.group).toEqual(
      group,
    );
    expect(() => registry.register(definition())).toThrow('already registered');
    expect(registry.get('example.assigned')?.name).toBe('Task assigned');
    remove();
    expect(registry.get('example.assigned')).toBeUndefined();
    const release = registry.register(definition({ name: 'Changed task' }));
    remove();
    expect(registry.list()[0]?.name).toBe('Changed task');
    release();
    expect(await registry.preview('example.assigned', 'en-US')).toBeUndefined();
  });

  it('publishes sender-selectable channels and rejects invalid declarations', () => {
    const registry = new NotificationTemplateRegistry();
    const sender = {
      ...definition(),
      channelSelection: 'sender' as const,
      channels: ['in-app', 'email'],
      content: () => ({ title: 'A task', body: 'Please review.' }),
    };
    for (const channels of [[], [''], ['email', 'email']])
      expect(() => registry.register({ ...sender, channels })).toThrow(
        'distinct channel types',
      );
    registry.register(sender);
    expect(registry.get(sender.id)?.policies).toEqual([
      { type: 'in-app', policy: 'sender', adjustable: false },
      { type: 'email', policy: 'sender', adjustable: false },
    ]);
  });

  it('uses fixed synthetic inputs, reports fallback and allowlists returned fields', async () => {
    const registry = new NotificationTemplateRegistry();
    const render = vi.fn((locale: string, sample: string) => ({
      title: `${locale}:${sample}`,
      body: '<script>inert text</script>',
      to: 'must-not-escape',
      token: 'must-not-escape',
    }));
    registry.register(definition({ render }));
    const preview = await registry.preview('example.assigned', 'zh-CN');
    expect(preview).toMatchObject({
      synthetic: true,
      requestedLocale: 'zh-CN',
      effectiveLocale: 'en-US',
      content: { title: 'en-US:sample' },
      definition: { title: 'en-US:definition' },
    });
    expect(JSON.stringify(preview)).not.toContain('must-not-escape');
    expect(render.mock.calls).toEqual([
      ['en-US', 'sample'],
      ['en-US', 'definition'],
    ]);
  });

  it('previews a kind whose content expects numbers, dates or objects', async () => {
    const registry = new NotificationTemplateRegistry();
    registry.register({
      ...definition({ render: undefined }),
      channels: { 'in-app': 'required' },
      variables: [
        { name: 'title', description: 'Task title' },
        { name: 'hours', description: 'Estimate' },
        { name: 'due', description: 'Due date' },
        { name: 'project', description: 'Project' },
      ],
      sample: {
        title: 'Budget',
        hours: 2.5,
        due: new Date('2026-12-01T00:00:00.000Z'),
        project: { name: 'Apollo' },
      },
      content: ({ data }) => ({
        title: `${String(data.title)} (${(data.hours as number).toFixed(1)} h)`,
        body: `Due ${(data.due as Date).toISOString().slice(0, 10)} in ${(data.project as { name: string }).name.toUpperCase()}`,
      }),
    });

    await expect(
      registry.preview('example.assigned', 'en-US'),
    ).resolves.toMatchObject({
      content: { title: 'Budget (2.5 h)', body: 'Due 2026-12-01 in APOLLO' },
      // The string variable stays a placeholder; the others keep their sample value.
      definition: { title: '{{title}} (2.5 h)' },
    });
  });

  it('previews an unsaved draft of application defaults and refuses one that does not render', async () => {
    const registry = new NotificationTemplateRegistry();
    const render = (text: string) =>
      text.replace(/\{\{(\w+)\}\}/g, (_match, name: string) => {
        if (name !== 'title') throw new Error(`Unknown variable ${name}`);
        return 'Budget';
      });
    registry.register(
      definition({
        render: undefined,
        content: () => ({ title: 'Task', body: 'Body' }),
        sample: { title: 'Budget' },
        channels: { 'in-app': 'on' },
        applicationTemplate: {
          read: async () => ({
            revision: 1,
            defaults: { title: 'Review {{title}}', body: 'Please review' },
            overrides: { body: 'Saved body' },
          }),
          save: async () => 'saved',
          sample: (_locale, source) => ({
            title: render(source.title),
            body: render(source.body),
          }),
        },
      }),
    );
    await expect(
      registry.saveTemplate(
        'example.assigned',
        'en-US',
        {},
        1,
        undefined,
        'email',
      ),
    ).rejects.toMatchObject({ name: 'NotificationTemplateChannelError' });
    expect(
      (await registry.preview('example.assigned', 'en-US'))?.content,
    ).toEqual({ title: 'Review Budget', body: 'Saved body' });
    // An empty part of a draft previews the built-in text, as saving it would.
    expect(
      await registry.preview('example.assigned', 'en-US', {
        title: '',
        body: 'Due {{title}}',
      }),
    ).toMatchObject({
      content: { title: 'Review Budget', body: 'Due Budget' },
      edition: { overrides: { body: 'Saved body' } },
    });
    await expect(
      registry.preview('example.assigned', 'en-US', { body: '{{owner}}' }),
    ).rejects.toBeInstanceOf(NotificationTemplateInvalidError);
  });

  it('keeps translatable text as namespace, key and default only, and defaults the locale mode', () => {
    const registry = new NotificationTemplateRegistry();
    const name = {
      ns: 'example',
      key: 'templates.assigned',
      defaultValue: 'Task assigned',
      extra: 'must-not-escape',
    };
    registry.register(
      definition({
        name,
        contributorLabel: {
          ns: 'example',
          key: 'source',
          defaultValue: 'Tasks',
        },
        channels: () => [
          {
            name: 'inbox',
            type: 'in-app',
            typeLabel: {
              ns: 'n',
              key: 'inApp',
              defaultValue: 'In-app message',
            },
            configured: true,
            enabled: true,
          },
        ],
      }),
    );
    registry.register(
      definition({ id: 'example.combined', localeMode: 'combined' }),
    );
    const view = registry.get('example.assigned');
    expect(view).toMatchObject({
      name: {
        ns: 'example',
        key: 'templates.assigned',
        defaultValue: 'Task assigned',
      },
      contributorLabel: { defaultValue: 'Tasks' },
      localeMode: 'separate',
      channels: [{ typeLabel: { defaultValue: 'In-app message' } }],
    });
    expect(view?.channels[0]).not.toHaveProperty('label');
    expect(JSON.stringify(view)).not.toContain('must-not-escape');
    expect(registry.get('example.combined')?.localeMode).toBe('combined');
    expect(() =>
      registry.register(
        definition({ id: 'example.bad', localeMode: 'mixed' as never }),
      ),
    ).toThrow('unknown locale mode');
  });

  it('separates missing configuration from disabled channels without exposing transport fields', () => {
    expect(describeNotificationTemplateChannel(undefined, 'email')).toEqual({
      name: 'email',
      type: 'unknown',
      configured: false,
      enabled: null,
    });
    const config = {
      channels: {
        email: {
          type: 'smtp',
          enabled: false,
          auth: { pass: 'secret-not-returned' },
        },
      },
    };
    expect(describeNotificationTemplateChannel(config, 'email')).toEqual({
      name: 'email',
      type: 'smtp',
      configured: true,
      enabled: false,
    });
    expect(
      describeNotificationTemplateChannel(config, 'email', {
        label: 'Support mailbox',
        typeLabel: { ns: 'n', key: 'email', defaultValue: 'Email' },
      }),
    ).toEqual({
      name: 'email',
      label: 'Support mailbox',
      typeLabel: { ns: 'n', key: 'email', defaultValue: 'Email' },
      type: 'smtp',
      configured: true,
      enabled: false,
    });
  });
});

async function fixture(authenticated = true, allowed = true) {
  const container = new ServiceContainer();
  const runtime = createTestNotificationRuntime();
  const registry = new NotificationTemplateRegistry({}, runtime.templates);
  const render = vi.fn(definition().render);
  registry.register(definition({ render }));
  const require = vi.fn(async () => {
    if (!allowed)
      throw new ApiError({
        status: 'PERMISSION_DENIED',
        domain: 'authorization',
        reason: 'AUTHORIZATION_DENIED',
        message: 'Permission denied.',
      });
  });
  container.instance(notificationServiceToken, runtime);
  container.instance(notificationRuntimeToken, {
    store: {
      countSendsByKind: async () => new Map([['example.assigned', 3]]),
    },
  } as unknown as NotificationRuntime);
  const auth = {
    required: () => async (context, next) => {
      if (!authenticated)
        throw new ApiError({
          status: 'UNAUTHENTICATED',
          domain: 'auth',
          reason: 'AUTHENTICATION_REQUIRED',
          message: 'Authentication required.',
        });
      context.set('auth', { user: { id: 'editor' } });
      await next();
    },
  } as unknown as Auth;
  const authorization = {
    middleware: () => async (context, next) => {
      context.set('authz', { require });
      await next();
    },
  } as unknown as Authorization;
  container.instance(authenticationToken, auth);
  container.instance(authorizationToken, authorization);
  const router = new Hono();
  for (const route of [listKinds, getKind, previewKind, updateTemplate])
    router.route('/', await route.createRouter({ container } as never));
  return {
    router,
    require,
    render,
    registry,
  };
}

describe('kind routes own their permission boundary', () => {
  it.each([
    ['GET', '/notifications/kinds'],
    ['GET', '/notifications/kinds/missing'],
    ['POST', '/notifications/kinds/missing/preview'],
    ['PUT', '/notifications/kinds/missing/template'],
  ])(
    '%s %s checks identity and permission before existence or input',
    async (method, path) => {
      const anonymous = await fixture(false);
      expect((await anonymous.router.request(path, { method })).status).toBe(
        401,
      );
      expect(anonymous.require).not.toHaveBeenCalled();
      const denied = await fixture(true, false);
      const response = await denied.router.request(path, { method });
      expect(response.status).toBe(403);
      expect(denied.render).not.toHaveBeenCalled();
      expect(denied.require).toHaveBeenCalledWith({
        resource: { type: 'resource', id: 'notification' },
        action: method === 'PUT' ? 'manage' : 'read',
      });
    },
  );

  it('isolates template drafts, revisions, delivery and restoration by channel and locale', async () => {
    const { router, registry } = await fixture();
    const reminder = taskReminder();
    registry.register(reminder);
    const path = '/notifications/kinds/example.reminder';
    const request = (action: 'preview' | 'template', input: object) =>
      router.request(path + '/' + action, {
        method: action === 'preview' ? 'POST' : 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ locale: 'en-US', ...input }),
      });
    const preview = async (channelType?: string, locale = 'en-US') =>
      (await (await request('preview', { channelType, locale })).json()).data;
    const save = (
      channelType: string,
      revision: number,
      overrides: object,
      locale = 'en-US',
    ) => request('template', { channelType, revision, overrides, locale });
    expect(
      await (await router.request(path + '?channelType=email')).json(),
    ).toMatchObject({
      data: { templateByChannel: true, policies: [{ type: 'email' }] },
    });
    for (const channelType of ['sms', 'constructor', '', ' email']) {
      expect(
        (
          await router.request(
            path + '?channelType=' + encodeURIComponent(channelType),
          )
        ).status,
      ).toBe(400);
      expect((await request('preview', { channelType })).status).toBe(400);
      expect((await save(channelType, 0, {})).status).toBe(400);
    }
    expect(await preview()).toMatchObject({
      channelType: 'in-app',
      edition: { revision: 0 },
      content: { body: 'Quarterly report is due soon.' },
    });
    const draft = { body: 'Read {{title}}' };
    const sample = await request('preview', { channelType: 'email', draft });
    expect(await sample.json()).toMatchObject({
      data: {
        channelType: 'email',
        content: { body: 'Read Quarterly report' },
        edition: { revision: 0, overrides: {} },
      },
    });
    expect((await save('email', 0, draft)).status).toBe(200);
    expect((await save('email', 0, {})).status).toBe(409);
    expect((await save('in-app', 0, { body: 'Due soon' })).status).toBe(200);
    expect((await save('email', 0, { title: '提醒' }, 'zh-CN')).status).toBe(
      200,
    );
    expect(
      await registry
        .kind(reminder.id)!
        .render('en-US', { title: 'Budget' }, { channelType: 'email' }),
    ).toMatchObject({ body: 'Read Budget' });
    expect((await save('email', 1, {})).status).toBe(200);
    expect(await preview('email')).toMatchObject({
      edition: { revision: 2 },
      content: { body: 'Please review Quarterly report by Friday.' },
    });
    expect(await preview('email', 'zh-CN')).toMatchObject({
      edition: { revision: 1, overrides: { title: '提醒' } },
    });
    expect(await preview('in-app')).toMatchObject({
      edition: { revision: 1 },
      content: { body: 'Due soon' },
    });
  });

  it('supports shared default templates with optional per-channel overrides and summary metadata', async () => {
    const { router, registry } = await fixture();
    const rows = new Map<
      string,
      NotificationTemplateKey & NotificationTemplateOverride
    >();
    const slotKey = ({ channelType, locale }: NotificationTemplateKey) =>
      channelType + ':' + locale;
    const store: NotificationTemplateStore = {
      async get(key) {
        const row = rows.get(slotKey(key));
        const shared = rows.get(slotKey({ ...key, channelType: '*' }));
        const inherits = key.channelType !== '*';
        return {
          revision: row?.revision ?? 0,
          title: row?.title ?? null,
          body: row?.body ?? null,
          defaults: {
            title: (inherits && shared?.title) || 'Default title',
            body: (inherits && shared?.body) || 'Default body',
          },
        };
      },
      async save(key, { title, body, expectedRevision }) {
        if ((rows.get(slotKey(key))?.revision ?? 0) !== expectedRevision)
          return 'conflict';
        rows.set(slotKey(key), {
          ...key,
          title,
          body,
          revision: expectedRevision + 1,
        });
        return 'saved';
      },
      list: async () => [...rows.values()],
    };
    registry.register({
      id: 'approvalFlows.todo',
      contributor: '@nocobase/app-plugin-approvals',
      category: 'Approvals',
      name: 'New task',
      trigger: 'Task assigned',
      recipients: 'Assignee',
      businessRule: 'Selected by approval administrator',
      locales: ['en-US', 'zh-CN'],
      languagePolicy: 'Recipient language',
      variables: [
        { name: 'document.title', description: 'Title' },
        { name: 'document.url', description: 'Link', appendedTo: ['email'] },
      ],
      channelSelection: 'sender',
      channels: ['in-app', 'email', 'web-push'],
      content: () => ({ title: 'Built-in', body: 'Built-in body' }),
      channelOverrides: true,
      store,
      sampleText(_locale, source, channelType) {
        return {
          title: source.title,
          body:
            channelType === 'email' && !source.body.includes('https://')
              ? `${source.body}\n\nhttps://app.example.test/1`
              : source.body,
        };
      },
    });

    const previewRes = await router.request(
      '/notifications/kinds/approvalFlows.todo/preview',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ locale: 'en-US', previewChannelType: 'email' }),
      },
    );
    expect(previewRes.status).toBe(200);
    expect(await previewRes.json()).toMatchObject({
      data: {
        channelType: 'email',
        edition: { revision: 0, customizedChannels: [] },
        content: { body: 'Default body\n\nhttps://app.example.test/1' },
      },
    });

    const saveShared = await router.request(
      '/notifications/kinds/approvalFlows.todo/template',
      {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          locale: 'en-US',
          revision: 0,
          overrides: { title: 'Shared custom title' },
        }),
      },
    );
    expect(saveShared.status).toBe(200);

    const saveEmail = await router.request(
      '/notifications/kinds/approvalFlows.todo/template',
      {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          locale: 'en-US',
          channelType: 'email',
          revision: 0,
          overrides: { title: 'Email only title' },
        }),
      },
    );
    expect(saveEmail.status).toBe(200);

    const listJson = await (
      await router.request('/notifications/kinds?search=approvalFlows.todo')
    ).json();
    expect(listJson.data[0]).toMatchObject({
      channelOverrides: true,
      templateSummary: { customized: true, channels: ['email'] },
    });

    const emailPreview = await (
      await router.request('/notifications/kinds/approvalFlows.todo/preview', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ locale: 'en-US', channelType: 'email' }),
      })
    ).json();
    expect(emailPreview.data.edition).toMatchObject({
      revision: 1,
      defaults: { title: 'Shared custom title' },
      overrides: { title: 'Email only title' },
      customizedChannels: ['email'],
    });

    // Restoring keeps the row and its revision, but is no longer an override.
    const restored = await router.request(
      '/notifications/kinds/approvalFlows.todo/template',
      {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          locale: 'en-US',
          channelType: 'email',
          revision: 1,
          overrides: {},
        }),
      },
    );
    expect(restored.status).toBe(200);
    expect(await registry.templateSummary('approvalFlows.todo')).toEqual({
      customized: true,
      channels: [],
    });
  });

  it('supports filters, detail, missing/empty results and strict synthetic-only preview', async () => {
    const { router, render, registry } = await fixture();
    expect(findUndeclaredApiRoutes(router)).toEqual([]);
    expect(
      await (
        await router.request(
          '/notifications/kinds?search=assigned&category=Tasks&channel=in-app',
        )
      ).json(),
    ).toMatchObject({ data: [{ sentLast7Days: 3 }], meta: { total: 1 } });
    expect(
      await (
        await router.request('/notifications/kinds?search=missing')
      ).json(),
    ).toEqual({ data: [], meta: { total: 0 } });
    expect(
      (await router.request('/notifications/kinds/example.assigned')).status,
    ).toBe(200);
    expect((await router.request('/notifications/kinds/missing')).status).toBe(
      404,
    );
    const response = await router.request(
      '/notifications/kinds/example.assigned/preview',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ locale: 'zh-CN' }),
      },
    );
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toMatchObject({
      data: {
        synthetic: true,
        effectiveLocale: 'en-US',
        content: { title: 'New task: Sample' },
      },
    });
    expect(render).toHaveBeenCalledTimes(2);
    expect(
      (
        await router.request('/notifications/kinds/example.assigned/preview', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ locale: 'en-US', recipientId: 'real-user' }),
        })
      ).status,
    ).toBe(400);
    expect(render).toHaveBeenCalledTimes(2);
    registry.register(
      definition({
        id: 'example.editable',
        render: undefined,
        content: () => ({ title: 'Task', body: 'Body' }),
        sample: { title: 'Budget' },
        channels: { 'in-app': 'on' },
        applicationTemplate: {
          read: async () => ({
            revision: 0,
            defaults: { title: 'Task', body: 'Body' },
            overrides: {},
          }),
          save: async () => 'saved',
          sample: () => {
            throw new Error('Unknown variable owner');
          },
        },
      }),
    );
    const draft = await router.request(
      '/notifications/kinds/example.editable/preview',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ locale: 'en-US', draft: { body: '{{owner}}' } }),
      },
    );
    expect(draft.status).toBe(400);
    expect(await draft.json()).toMatchObject({
      error: { reason: 'INVALID_TEMPLATE' },
    });
  });
});
