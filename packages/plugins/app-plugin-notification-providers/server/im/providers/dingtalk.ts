import type { NotificationProviderDefinition } from '@nocobase/app-plugin-notification';
import type { NotificationSettingField } from '@nocobase/notification';
import { webhookChannelFields } from '../../fields.js';
import type {
  ChannelConfigSummaryItem,
  ChannelErrorGuidance,
  ChannelErrorInput,
  ChannelIssue,
  ChannelContext,
  ChannelInstance,
  NotificationContent,
  ChannelPreparationInput,
  ChannelSendInput,
  NotificationI18nText,
  ValidatedChannelMessage,
} from '@nocobase/notification';
import { createHmac } from 'node:crypto';
import {
  prepareImMessage,
  validateImMessage,
  type ImMessage,
  type ImRecipient,
} from '../channel.js';

import { type ProviderSendResult } from '@nocobase/notification';
import { notificationProviderText } from '../../i18n.js';

import { postJson } from '../../http.js';
import type { PreparedImMessage } from '../channel.js';
import { formatImMarkdown, formatImText } from '../channel.js';
import { describeDingTalkError } from '../guidance.js';
import { evaluateJsonResult } from '../result.js';
import { validateDingTalkWebhookConfig } from '../config.js';
import {
  PROVIDERS_CONTRIBUTOR,
  secretItem,
  settingItem,
  webhookOrigin,
} from '../../summary.js';
import { composeImMessage } from '../channel.js';

export interface DingTalkWebhookProviderConfig {
  readonly provider: 'dingtalk-webhook';
  readonly enabled?: boolean;
  readonly webhookUrl: string;
  readonly secret?: string;
}

export function defineDingTalkWebhookProviderConfig(
  input: Omit<DingTalkWebhookProviderConfig, 'provider'>,
): DingTalkWebhookProviderConfig {
  return { provider: 'dingtalk-webhook', ...input };
}

/** @deprecated Use registerChannelType(DingTalkWebhookChannel) instead. */
export function createDingTalkWebhookProviderDefinition(): NotificationProviderDefinition<
  DingTalkWebhookProviderConfig,
  PreparedImMessage
> {
  return {
    type: 'dingtalk-webhook',
    messageType: 'im',
    label: notificationProviderText(
      'providers.dingtalkWebhook',
      'DingTalk webhook',
    ),
    validateConfig: validateDingTalkWebhookConfig,
    async createProvider(_context, config) {
      validateDingTalkWebhookConfig(config);
      return {
        type: 'dingtalk-webhook',
        send: (input) => sendDingTalk(config, input),
      };
    },
  };
}

function sendDingTalk(
  config: DingTalkWebhookProviderConfig | DingTalkWebhookChannelConfig,
  { message, signal, deliveryId }: ChannelSendInput<PreparedImMessage>,
): Promise<ProviderSendResult> {
  const timestamp = Date.now().toString();
  const url = new URL(config.webhookUrl);
  if (config.secret) {
    url.searchParams.set('timestamp', timestamp);
    url.searchParams.set(
      'sign',
      createHmac('sha256', config.secret)
        .update(`${timestamp}\n${config.secret}`)
        .digest('base64'),
    );
  }
  return postJson(
    url.toString(),
    message.content.payloads?.dingtalk ?? dingTalkBody(message.content),
    { signal },
    {
      headers: { 'x-nocobase-delivery-id': deliveryId },
      evaluateSuccess: (response) =>
        evaluateJsonResult(response, {
          code: [['errcode']],
          message: [['errmsg']],
          success: (code) => code === 0,
        }),
    },
  );
}

/**
 * A text message, or a Markdown one. DingTalk shows a Markdown message's title only in the conversation list, so the
 * body repeats it as a heading.
 */
function dingTalkBody(content: ImMessage): object {
  if (content.format !== 'markdown')
    return { msgtype: 'text', text: { content: formatImText(content) } };
  const title = content.title?.trim() || content.text.trim().split('\n')[0];
  return {
    msgtype: 'markdown',
    markdown: {
      title: title.slice(0, 64),
      text: content.title?.trim()
        ? `### ${content.title.trim()}\n\n${formatImMarkdown(content)}`
        : formatImMarkdown(content),
    },
  };
}

export interface DingTalkWebhookChannelConfig extends Omit<
  DingTalkWebhookProviderConfig,
  'provider'
> {
  readonly type: 'dingtalk-webhook';
}

export class DingTalkWebhookChannel implements ChannelInstance<
  ImMessage,
  ImRecipient,
  PreparedImMessage
> {
  static readonly type = 'dingtalk-webhook';
  static readonly fields: readonly NotificationSettingField[] =
    webhookChannelFields('https://oapi.dingtalk.com/robot/send?access_token=…');
  static readonly contributor: string = PROVIDERS_CONTRIBUTOR;
  /** The webhook's host only: its path and query carry the token. */
  static summarize(
    config: DingTalkWebhookChannelConfig,
  ): readonly ChannelConfigSummaryItem[] {
    return [
      settingItem('webhook', webhookOrigin(config.webhookUrl)),
      secretItem('signingSecret', config.secret),
    ];
  }
  static readonly label: NotificationI18nText = notificationProviderText(
    'providers.dingtalkWebhook',
    'DingTalk webhook',
  );
  static describeError(
    error: ChannelErrorInput,
  ): ChannelErrorGuidance | undefined {
    return describeDingTalkError(error);
  }
  static validateConfig(config: DingTalkWebhookChannelConfig): void {
    validateDingTalkWebhookConfig(config);
  }
  constructor(
    _context: ChannelContext,
    private readonly config: DingTalkWebhookChannelConfig,
  ) {
    DingTalkWebhookChannel.validateConfig(config);
  }
  validateMessage(
    input: unknown,
  ): ValidatedChannelMessage<ImMessage, ImRecipient> {
    return validateImMessage(input);
  }
  prepare(
    input: ChannelPreparationInput<ImMessage, ImRecipient>,
  ): Promise<PreparedImMessage> {
    return prepareImMessage(input);
  }
  /** DingTalk refuses unsigned messages to a robot that has signing on, the usual security setting. */
  diagnose(): readonly ChannelIssue[] {
    return this.config.secret
      ? []
      : [
          {
            message: notificationProviderText(
              'issues.dingtalkSecret',
              "No signing secret is set. A DingTalk robot with signing turned on rejects every message without it: set secret to the robot's signing secret, or protect the robot with keywords or an IP allowlist instead.",
            ),
          },
        ];
  }
  /** A group webhook reaches no user; a test send posts the text to its group. */
  compose(content: NotificationContent): ImMessage {
    return composeImMessage(content);
  }
  send(
    input: ChannelSendInput<PreparedImMessage>,
  ): Promise<ProviderSendResult> {
    return sendDingTalk(this.config, input);
  }
}
