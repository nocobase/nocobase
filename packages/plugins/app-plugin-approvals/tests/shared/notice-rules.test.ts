import { describe, expect, it } from 'vitest';
import {
  builtinTemplate,
  channelOptions,
  defaultNoticeRule,
  hasBuiltinDefaults,
  noticeTemplate,
  overrideChannels,
  sortNoticeChannels,
} from '../../shared/notifications/templates.js';

describe('notice channels', () => {
  it('uses the system-enabled channels and templates without an override provider', () => {
    const enabled = ['in-app', 'email', 'feishu'];
    expect(defaultNoticeRule('cc', enabled).channels).toEqual([
      'in-app',
      'email',
      'feishu',
    ]);
    expect(defaultNoticeRule('todo', enabled).channels).toEqual([
      'in-app',
      'email',
      'feishu',
    ]);
    expect(defaultNoticeRule('todo', []).channels).toEqual([]);
    expect(defaultNoticeRule('todo').channels).toEqual(['in-app']);
    const body = (type: string) =>
      noticeTemplate(
        'todo',
        'body',
        undefined,
        new Map(),
        'en-US',
        'en-US',
        undefined,
        undefined,
        type,
      );
    expect(body('sms')).toBe(body('in-app'));
    expect(body('web-push')).not.toContain('document.url');
    expect(body('email')).toBe(body('sms') + '\n\n{{document.url}}');
  });

  it('has no texts of its own for unassigned and renders registered ones', () => {
    const registered = {
      unassigned: {
        'en-US': { title: 'Assign {{document.title}}', body: 'Assign body' },
        'zh-CN': { title: '指派', body: '指派正文' },
      },
    };
    expect(hasBuiltinDefaults('unassigned', undefined)).toBe(false);
    for (const part of ['title', 'body'] as const)
      expect(
        builtinTemplate('unassigned', part, 'en-US', 'en-US', 'email'),
      ).toBe('');
    for (const event of ['todo', 'terminated'] as const)
      expect(hasBuiltinDefaults(event, undefined)).toBe(true);
    expect(builtinTemplate('terminated', 'title', 'en-US', 'en-US')).toBe(
      'Your {{approval.name}} “{{document.title}}” was terminated',
    );
    expect(hasBuiltinDefaults('unassigned', registered)).toBe(true);
    const unassigned = (
      part: 'title' | 'body',
      locale: string,
      channel?: string,
    ) =>
      noticeTemplate(
        'unassigned',
        part,
        undefined,
        new Map(),
        locale,
        'en-US',
        undefined,
        undefined,
        channel,
        registered,
      );
    expect(unassigned('title', 'zh-CN')).toBe('指派');
    expect(unassigned('title', 'fr-FR')).toBe('Assign {{document.title}}');
    expect(unassigned('body', 'en-US', 'email')).toBe(
      'Assign body\n\n{{document.url}}',
    );
  });

  it('removes duplicates and orders known types first, then others alphabetically', () => {
    expect(
      sortNoticeChannels([
        'team',
        'web-push',
        'email',
        'in-app',
        'email',
        'pager',
      ]),
    ).toEqual(['in-app', 'email', 'web-push', 'pager', 'team']);
  });

  it('keeps the text of an event turned off, on channels it never named too', () => {
    const rule = {
      enabled: false as const,
      default: { title: 'shared' },
      email: { enabled: true, title: 'mail' },
    };
    expect(overrideChannels(rule)).toEqual(['email']);
    expect(channelOptions(rule, 'added-later')).toEqual({ enabled: false });
    expect(channelOptions(rule, 'email')).toEqual({
      enabled: false,
      title: 'mail',
    });
    expect(channelOptions(rule, 'default')).toEqual({ title: 'shared' });
  });

  it('falls back from channel override to shared default application template with email auto-link', () => {
    const defaults = {
      todo: {
        default: {
          'en-US': {
            title: 'Shared: {{document.title}}',
            body: 'Shared body for {{document.title}}',
          },
        },
        email: {
          'en-US': {
            title: 'Email only: {{document.title}}',
          },
        },
      },
    };
    expect(
      noticeTemplate(
        'todo',
        'title',
        undefined,
        new Map(),
        'en-US',
        'en-US',
        defaults,
        undefined,
        'email',
      ),
    ).toBe('Email only: {{document.title}}');
    expect(
      noticeTemplate(
        'todo',
        'title',
        undefined,
        new Map(),
        'en-US',
        'en-US',
        defaults,
        undefined,
        'in-app',
      ),
    ).toBe('Shared: {{document.title}}');
    expect(
      noticeTemplate(
        'todo',
        'body',
        undefined,
        new Map(),
        'en-US',
        'en-US',
        defaults,
        undefined,
        'in-app',
      ),
    ).toBe('Shared body for {{document.title}}');
    expect(
      noticeTemplate(
        'todo',
        'body',
        undefined,
        new Map(),
        'en-US',
        'en-US',
        defaults,
        undefined,
        'email',
      ),
    ).toBe('Shared body for {{document.title}}\n\n{{document.url}}');
  });
});
