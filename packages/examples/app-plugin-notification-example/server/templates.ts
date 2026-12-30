import { ServiceProvider } from '@nocobase/service-provider';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  notificationServiceToken,
  type NotificationI18nText,
} from '@nocobase/notification';

const TASK_LOCALE = 'en-US';

/** Administrator-facing text, translated in the browser from this plugin's client locales. */
function text(key: string, defaultValue: string): NotificationI18nText {
  return {
    ns: '@nocobase/app-plugin-notification-example',
    key: `notificationTemplates.${key}`,
    defaultValue,
  };
}

export class TaskTemplateProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name = 'notification-example.templates';
  private readonly releases: (() => void)[] = [];
  public override boot(): Promise<void> {
    if (this.releases.length) return Promise.resolve();
    const notifications = this.app.container.resolve(notificationServiceToken);
    for (const event of ['assigned', 'updated'] as const) {
      this.releases.push(
        notifications.templates.register({
          id: `notification-example.task-${event}`,
          contributor: '@nocobase/app-plugin-notification-example',
          contributorLabel: text('contributor', 'Notification examples'),
          category: text('category', 'Tasks'),
          name:
            event === 'assigned'
              ? text('assigned.name', 'Task assigned')
              : text('updated.name', 'Task updated'),
          trigger:
            event === 'assigned'
              ? text('assigned.trigger', 'A task is created.')
              : text(
                  'updated.trigger',
                  'A task is changed, including when it is reassigned.',
                ),
          recipients:
            event === 'assigned'
              ? text(
                  'assigned.recipients',
                  'The assignee, even when they assigned the task to themselves.',
                )
              : text(
                  'updated.recipients',
                  'The creator, the previous assignee and the new assignee, each once. The person who made the change is not notified.',
                ),
          businessRule: text(
            'businessRule',
            'Sent whenever the task action happens. There is no separate switch to turn it off.',
          ),
          locales: [TASK_LOCALE],
          languagePolicy: text(
            'languagePolicy',
            "Always in English, whatever the recipient's language.",
          ),
          variables: [
            {
              name: 'title',
              description: text('variables.title', 'Task title'),
            },
            {
              name: 'description',
              description: text('variables.description', 'Task description'),
            },
            {
              name: 'status',
              description: text('variables.status', 'Task status'),
            },
          ],
          // Sent with `send()`: always in the inbox, on a person's devices unless they turn push off, never by email unless they turn it on.
          channels: { 'in-app': 'required', 'web-push': 'on', email: 'off' },
          defaults: {
            [TASK_LOCALE]: {
              title:
                event === 'assigned'
                  ? 'New task: {{title}}'
                  : 'Task updated: {{title}}',
              body: 'Task: {{title}}\nDescription: {{description}}\nStatus: {{status}}',
            },
          },
          content: ({ template, channelType, targetUrl }) => {
            if (!template) throw new Error('Task template is missing.');
            return channelType === 'email' && targetUrl
              ? {
                  ...template,
                  body: `${template.body}\nOpen task: ${targetUrl}`,
                }
              : template;
          },
          sample: {
            title: 'Review the sample proposal',
            description: 'Synthetic task for preview only.',
            status: 'open',
          },
        }),
      );
    }
    return Promise.resolve();
  }
  public override shutdown(): Promise<void> {
    this.releases.splice(0).forEach((release) => release());
    return Promise.resolve();
  }
}
