import type {
  ChannelErrorGuidance,
  ChannelErrorInput,
} from '@nocobase/app-plugin-notification';

import {
  errorGuidance,
  errorGuidanceKey,
  type ErrorGuidanceMap,
} from '../error-guidance.js';

/** What a group bot's failure means when its code says nothing more precise. */
const categories: ErrorGuidanceMap['categories'] = {
  authentication: 'webhook.refused',
  configuration: 'webhook.webhookInvalid',
  content: 'webhook.messageInvalid',
  rate_limit: 'webhook.rateLimited',
  network: 'webhook.unreachable',
  timeout: 'webhook.unreachable',
  provider: 'webhook.rejected',
};

const feishuCodes: ErrorGuidanceMap['codes'] = {
  '9499': 'webhook.messageInvalid',
  '11232': 'webhook.rateLimited',
  '19001': 'webhook.webhookInvalid',
  '19002': 'webhook.messageInvalid',
  '19021': 'webhook.signatureInvalid',
  '19022': 'webhook.ipNotAllowed',
  '19024': 'webhook.keywordMissing',
};

const dingTalkCodes: ErrorGuidanceMap['codes'] = {
  '130101': 'webhook.rateLimited',
  '300001': 'webhook.webhookInvalid',
  '300005': 'webhook.webhookInvalid',
  '310000': 'webhook.securityCheck',
  '410100': 'webhook.rateLimited',
};

const weComCodes: ErrorGuidanceMap['codes'] = {
  '40058': 'webhook.messageInvalid',
  '45002': 'webhook.messageInvalid',
  '45009': 'webhook.rateLimited',
  '60020': 'webhook.ipNotAllowed',
  '93000': 'webhook.webhookInvalid',
  '93004': 'webhook.webhookInvalid',
  '93008': 'webhook.webhookInvalid',
  '93017': 'webhook.messageInvalid',
};

export function describeFeishuError(
  error: ChannelErrorInput,
): ChannelErrorGuidance | undefined {
  // Feishu also answers 9499 when a bot sends too often, which only the category tells apart.
  if (error.code === '9499' && error.category === 'rate_limit')
    return errorGuidance('webhook.rateLimited');
  return describe(error, feishuCodes);
}

export function describeDingTalkError(
  error: ChannelErrorInput,
): ChannelErrorGuidance | undefined {
  // DingTalk answers 310000 for each of a robot's security settings; `evaluateJsonResult()` keeps which in the category.
  if (error.code === '310000')
    switch (error.category) {
      case 'authentication':
        return errorGuidance('webhook.signatureInvalid');
      case 'content':
        return errorGuidance('webhook.keywordMissing');
      case 'configuration':
        return errorGuidance('webhook.ipNotAllowed');
    }
  return describe(error, dingTalkCodes);
}

export function describeWeComError(
  error: ChannelErrorInput,
): ChannelErrorGuidance | undefined {
  return describe(error, weComCodes);
}

function describe(
  error: ChannelErrorInput,
  codes: ErrorGuidanceMap['codes'],
): ChannelErrorGuidance | undefined {
  // The answer was no provider answer at all, so there is no code to look up in its documentation.
  if (error.code === 'INVALID_PROVIDER_RESPONSE') return undefined;
  return errorGuidance(errorGuidanceKey(error, { codes, categories }));
}
