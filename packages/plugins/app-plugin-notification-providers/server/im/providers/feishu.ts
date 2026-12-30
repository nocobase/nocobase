import type { NotificationProviderDefinition } from '@nocobase/app-plugin-notification';
import type { NotificationSettingField } from '@nocobase/notification';
import { webhookChannelFields } from '../../fields.js';
import type {
  ChannelConfigSummaryItem,
  ChannelErrorGuidance,
  ChannelErrorInput,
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
import { describeFeishuError } from '../guidance.js';
import { evaluateJsonResult } from '../result.js';
import { validateFeishuWebhookConfig } from '../config.js';
import {
  PROVIDERS_CONTRIBUTOR,
  secretItem,
  settingItem,
  webhookOrigin,
} from '../../summary.js';
import { composeImMessage } from '../channel.js';

export interface FeishuWebhookProviderConfig {
  readonly provider: 'feishu-webhook';
  readonly enabled?: boolean;
  readonly webhookUrl: string;
  readonly secret?: string;
}

export function defineFeishuWebhookProviderConfig(
  input: Omit<FeishuWebhookProviderConfig, 'provider'>,
): FeishuWebhookProviderConfig {
  return { provider: 'feishu-webhook', ...input };
}

/** @deprecated Use registerChannelType(FeishuWebhookChannel) instead. */
export function createFeishuWebhookProviderDefinition(): NotificationProviderDefinition<
  FeishuWebhookProviderConfig,
  PreparedImMessage
> {
  return {
    type: 'feishu-webhook',
    messageType: 'im',
    label: notificationProviderText(
      'providers.feishuWebhook',
      'Feishu webhook',
    ),
    validateConfig: validateFeishuWebhookConfig,
    async createProvider(_context, config) {
      validateFeishuWebhookConfig(config);
      return {
        type: 'feishu-webhook',
        send: (input) => sendFeishu(config, input),
      };
    },
  };
}

function sendFeishu(
  config: FeishuWebhookProviderConfig | FeishuWebhookChannelConfig,
  { message, signal, deliveryId }: ChannelSendInput<PreparedImMessage>,
): Promise<ProviderSendResult> {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const body = message.content.payloads?.feishu ?? feishuBody(message.content);
  return postJson(
    config.webhookUrl,
    config.secret
      ? {
          ...body,
          timestamp,
          sign: createHmac('sha256', `${timestamp}\n${config.secret}`).digest(
            'base64',
          ),
        }
      : body,
    { signal },
    {
      headers: { 'x-nocobase-delivery-id': deliveryId },
      evaluateSuccess: (response) =>
        evaluateJsonResult(response, {
          code: [['StatusCode'], ['code']],
          message: [['StatusMessage'], ['msg']],
          success: (code) => code === 0,
        }),
    },
  );
}

/** A text message, or for Markdown a message card, whose header carries the title. */
function feishuBody(content: ImMessage): object {
  if (content.format !== 'markdown')
    return { msg_type: 'text', content: { text: formatImText(content) } };
  return {
    msg_type: 'interactive',
    card: {
      ...(content.title
        ? { header: { title: { tag: 'plain_text', content: content.title } } }
        : {}),
      elements: [{ tag: 'markdown', content: formatImMarkdown(content) }],
    },
  };
}

export interface FeishuWebhookChannelConfig extends Omit<
  FeishuWebhookProviderConfig,
  'provider'
> {
  readonly type: 'feishu-webhook';
}

export class FeishuWebhookChannel implements ChannelInstance<
  ImMessage,
  ImRecipient,
  PreparedImMessage
> {
  static readonly type = 'feishu-webhook';
  static readonly fields: readonly NotificationSettingField[] =
    webhookChannelFields(
      'https://open.feishu.cn/open-apis/bot/v2/hook/…',
      notificationProviderText(
        'summary.signatureVerificationSecret',
        'Signing secret',
      ),
    );
  static readonly contributor: string = PROVIDERS_CONTRIBUTOR;
  /** The webhook's host only: its path and query carry the token. */
  static summarize(
    config: FeishuWebhookChannelConfig,
  ): readonly ChannelConfigSummaryItem[] {
    return [
      settingItem('webhook', webhookOrigin(config.webhookUrl)),
      secretItem('signatureVerificationSecret', config.secret),
    ];
  }
  static readonly label: NotificationI18nText = notificationProviderText(
    'providers.feishuWebhook',
    'Feishu webhook',
  );
  static describeError(
    error: ChannelErrorInput,
  ): ChannelErrorGuidance | undefined {
    return describeFeishuError(error);
  }
  static validateConfig(config: FeishuWebhookChannelConfig): void {
    validateFeishuWebhookConfig(config);
  }
  constructor(
    _context: ChannelContext,
    private readonly config: FeishuWebhookChannelConfig,
  ) {
    FeishuWebhookChannel.validateConfig(config);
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
  /** A group webhook reaches no user; a test send posts the text to its group. */
  compose(content: NotificationContent): ImMessage {
    return composeImMessage(content);
  }
  send(
    input: ChannelSendInput<PreparedImMessage>,
  ): Promise<ProviderSendResult> {
    return sendFeishu(this.config, input);
  }
}
