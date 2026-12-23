import { validateHttpUrl } from '../http.js';

/** A group robot's webhook on one of the provider's hosts, and its signing secret as text when it has one. */
export function validateWebhookConfig(
  config: { readonly webhookUrl?: unknown; readonly secret?: unknown },
  allowedHosts: readonly string[],
): void {
  if (typeof config.webhookUrl !== 'string' || !config.webhookUrl.trim())
    throw new Error('webhookUrl is required.');
  validateHttpUrl(config.webhookUrl, { allowedHosts });
  // A numeric secret in YAML would fail only when the first message is signed.
  if (
    config.secret !== undefined &&
    (typeof config.secret !== 'string' || !config.secret.trim())
  )
    throw new Error('secret must be a non-empty string.');
}

/** A Feishu or Lark custom robot's webhook and signing secret. */
export function validateFeishuWebhookConfig(config: {
  readonly webhookUrl?: unknown;
  readonly secret?: unknown;
}): void {
  validateWebhookConfig(config, ['open.feishu.cn', 'open.larksuite.com']);
}

/** A DingTalk custom robot's webhook and signing secret. */
export function validateDingTalkWebhookConfig(config: {
  readonly webhookUrl?: unknown;
  readonly secret?: unknown;
}): void {
  validateWebhookConfig(config, ['oapi.dingtalk.com']);
}

/** A WeCom group bot's webhook. Its key is in the address, and there is no signing secret. */
export function validateWeComWebhookConfig(config: {
  readonly webhookUrl?: unknown;
}): void {
  validateWebhookConfig({ webhookUrl: config.webhookUrl }, [
    'qyapi.weixin.qq.com',
  ]);
}
