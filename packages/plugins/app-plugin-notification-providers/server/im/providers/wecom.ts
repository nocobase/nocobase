import type {
  ChannelConfigSummaryItem,
  ChannelErrorGuidance,
  ChannelErrorInput,
  ChannelContext,
  ChannelInstance,
  ChannelPreparationInput,
  ChannelSendInput,
  NotificationContent,
  NotificationI18nText,
  NotificationSettingField,
  ProviderSendResult,
  ValidatedChannelMessage,
} from '@nocobase/app-plugin-notification';

import { webhookChannelFields } from '../../fields.js';
import { postJson } from '../../http.js';
import { notificationProviderText } from '../../i18n.js';
import {
  PROVIDERS_CONTRIBUTOR,
  settingItem,
  webhookOrigin,
} from '../../summary.js';
import {
  composeImMessage,
  formatImMarkdown,
  formatImText,
  prepareImMessage,
  validateImMessage,
  type ImMessage,
  type ImRecipient,
  type PreparedImMessage,
} from '../channel.js';
import { validateWeComWebhookConfig } from '../config.js';
import { describeWeComError } from '../guidance.js';
import { evaluateJsonResult } from '../result.js';

export interface WeComWebhookChannelConfig {
  readonly type: 'wecom-webhook';
  readonly enabled?: boolean;
  readonly webhookUrl: string;
}

/** A WeCom group bot, which posts to the group it was added to. */
export class WeComWebhookChannel implements ChannelInstance<
  ImMessage,
  ImRecipient,
  PreparedImMessage
> {
  static readonly type = 'wecom-webhook';
  static readonly fields: readonly NotificationSettingField[] =
    webhookChannelFields(
      'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=…',
      null,
    );
  static readonly contributor: string = PROVIDERS_CONTRIBUTOR;
  static readonly label: NotificationI18nText = notificationProviderText(
    'providers.wecomWebhook',
    'WeCom group bot',
  );
  static describeError(
    error: ChannelErrorInput,
  ): ChannelErrorGuidance | undefined {
    return describeWeComError(error);
  }
  /** The webhook's host only: its query carries the key. */
  static summarize(
    config: WeComWebhookChannelConfig,
  ): readonly ChannelConfigSummaryItem[] {
    return [settingItem('webhook', webhookOrigin(config.webhookUrl))];
  }
  static validateConfig(config: WeComWebhookChannelConfig): void {
    validateWeComWebhookConfig(config);
  }
  constructor(
    _context: ChannelContext,
    private readonly config: WeComWebhookChannelConfig,
  ) {
    WeComWebhookChannel.validateConfig(config);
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
  send({
    message,
    signal,
    deliveryId,
  }: ChannelSendInput<PreparedImMessage>): Promise<ProviderSendResult> {
    return postJson(
      this.config.webhookUrl,
      message.content.payloads?.wecom ?? weComBody(message.content),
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
}

/** A text message, or a Markdown one, whose title is its heading. */
function weComBody(content: ImMessage): object {
  if (content.format !== 'markdown')
    return { msgtype: 'text', text: { content: formatImText(content) } };
  const title = content.title?.trim();
  return {
    msgtype: 'markdown',
    markdown: {
      content: title
        ? `### ${title}\n\n${formatImMarkdown(content)}`
        : formatImMarkdown(content),
    },
  };
}
