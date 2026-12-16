import type {
  NotificationKindDefinition,
  NotificationTemplateContent,
  NotificationTemplateEdition,
} from '@nocobase/app-plugin-notification/server';

/** Synthetic, process-local editions for the settings fixture. */
export function taskReminder(): NotificationKindDefinition {
  const editions = new Map<string, NotificationTemplateEdition>();
  const key = (locale: string, channel?: string) =>
    JSON.stringify([locale, channel]);
  function read(locale: string, channel?: string): NotificationTemplateEdition {
    const email = channel === 'email';
    const defaults =
      locale === 'en-US'
        ? {
            title: 'Task reminder',
            body: email
              ? 'Please review {{title}} by Friday.'
              : '{{title}} is due soon.',
          }
        : {
            title: '任务提醒',
            body: email ? '请在周五前查看{{title}}。' : '{{title}}即将到期。',
          };
    return (
      editions.get(key(locale, channel)) ?? {
        revision: 0,
        defaults,
        overrides: {},
      }
    );
  }
  const render = (
    source: NotificationTemplateContent,
    title: string,
    channel?: string,
  ) => ({
    title: source.title.replaceAll('{{title}}', () => title),
    body: source.body.replaceAll('{{title}}', () => title),
    ...(channel === 'email' && { targetLinkMode: 'manual' as const }),
  });
  return {
    id: 'example.reminder',
    contributor: '@example/tasks',
    category: 'Tasks',
    name: 'Task reminder',
    trigger: 'A task is due soon.',
    recipients: 'The assignee',
    businessRule: 'One reminder per task',
    locales: ['en-US', 'zh-CN'],
    languagePolicy: 'Recipient language',
    variables: [{ name: 'title', description: 'Task title' }],
    channels: { 'in-app': 'required', email: 'on' },
    content: ({ locale, data, channelType }) => {
      const { defaults, overrides } = read(locale, channelType);
      return render(
        { ...defaults, ...overrides },
        String(data.title),
        channelType,
      );
    },
    applicationTemplate: {
      byChannel: true,
      read: async (locale, channel) => read(locale, channel),
      save: async (locale, overrides, revision, _actor, channel) => {
        const current = read(locale, channel);
        if (current.revision !== revision) return 'conflict';
        editions.set(key(locale, channel), {
          ...current,
          revision: revision + 1,
          overrides,
        });
        return 'saved';
      },
      sample: (locale, source, channel) =>
        render(
          source,
          locale === 'en-US' ? 'Quarterly report' : '季度报告',
          channel,
        ),
    },
  };
}
