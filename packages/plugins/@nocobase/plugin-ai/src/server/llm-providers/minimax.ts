/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Context } from '@nocobase/actions';
import { Model } from '@nocobase/database';
import type { AttachmentModel } from '@nocobase/plugin-file-manager';
import _ from 'lodash';
import { LLMProviderMeta, SupportedModel } from '../manager/ai-manager';
import { AIMessageChunk } from '@langchain/core/messages';
import { ReasoningChatOpenAI } from './common/reasoning';
import { LLMProvider, ParsedAttachmentResult } from './provider';

const MINIMAX_FLASH = 'MiniMax-M3.1-Flash';
const MINIMAX_M4 = 'MiniMax-M4';
const MINIMAX_M3 = 'MiniMax-M3';

function isThinkingMode(value: unknown): value is 'adaptive' | 'disabled' {
  return value === 'adaptive' || value === 'disabled';
}

function isServiceTier(value: unknown): value is 'standard' | 'priority' {
  return value === 'standard' || value === 'priority';
}

export class MiniMaxProvider extends LLMProvider {
  declare chatModel: ReasoningChatOpenAI;

  get baseURL() {
    return 'https://api.minimax.io/v1';
  }

  createModel() {
    const { apiKey } = this.serviceOptions || {};
    const { thinking, serviceTier, reasoningEffort, ...modelOptions } = this.modelOptions || {};
    modelOptions.model ||= MINIMAX_FLASH;
    if (modelOptions.maxCompletionTokens === -1) {
      delete modelOptions.maxCompletionTokens;
    }

    const modelKwargs: Record<string, unknown> = {
      reasoning_split: true,
    };
    const requiresAdaptiveThinking = modelOptions.model === MINIMAX_FLASH || modelOptions.model === MINIMAX_M4;
    if (requiresAdaptiveThinking) {
      modelKwargs.thinking = { type: 'adaptive' };
      const chatEffort = this.modelReasoningOptions?.mode;
      const effort =
        chatEffort && ['low', 'medium', 'high', 'xhigh'].includes(chatEffort) ? chatEffort : reasoningEffort;
      if (['low', 'medium', 'high', 'xhigh', 'max'].includes(effort)) {
        modelKwargs.reasoning_effort = effort;
      }
    }
    if (!requiresAdaptiveThinking && modelOptions.model !== MINIMAX_M3 && reasoningEffort !== undefined) {
      modelOptions.reasoningEffort = reasoningEffort;
    }
    if (modelOptions.model === MINIMAX_M3 && isThinkingMode(thinking)) {
      modelKwargs.thinking = { type: thinking };
    }
    if (modelOptions.model === MINIMAX_M3 && isServiceTier(serviceTier)) {
      modelKwargs.service_tier = serviceTier;
    }

    return new ReasoningChatOpenAI({
      apiKey,
      ...modelOptions,
      modelKwargs,
      configuration: {
        baseURL: this.getResolvedBaseURL(),
        defaultHeaders: this.getDefaultHeaders(),
      },
      verbose: true,
    });
  }

  async listModels() {
    return { models: minimaxProviderOptions.models[SupportedModel.LLM].map((id) => ({ id })) };
  }

  protected isApiSupportedAttachment(attachment: AttachmentModel): boolean {
    if (![MINIMAX_M3, MINIMAX_M4].includes(this.modelOptions?.model)) {
      return false;
    }
    return ['image/', 'video/'].some((prefix) => attachment?.mimetype?.startsWith(prefix));
  }

  protected async convertToContent(ctx: Context, attachment: AttachmentModel): Promise<ParsedAttachmentResult> {
    if (!attachment.mimetype?.startsWith('video/')) {
      return super.convertToContent(ctx, attachment);
    }

    const data = await this.encodeAttachment(ctx, attachment);
    return {
      placement: 'contentBlocks',
      content: {
        type: 'video_url',
        video_url: {
          url: `data:${attachment.mimetype};base64,${data}`,
        },
      },
    };
  }

  parseResponseMessage(message: Model) {
    const result = super.parseResponseMessage(message);
    if (['user', 'tool'].includes(result?.role)) {
      return result;
    }
    const { metadata } = message?.toJSON() ?? {};
    if (!_.isEmpty(metadata?.additional_kwargs?.reasoning_content)) {
      result.content = {
        ...(result.content ?? {}),
        reasoning: {
          status: 'stop',
          content: metadata?.additional_kwargs.reasoning_content,
        },
      };
    }
    return result;
  }

  parseReasoningContent(chunk: AIMessageChunk): { status: string; content: string } | null {
    if (!_.isEmpty(chunk?.additional_kwargs?.reasoning_content)) {
      return {
        status: 'streaming',
        content: chunk.additional_kwargs.reasoning_content as string,
      };
    }
    return null;
  }
}

export const minimaxProviderOptions: LLMProviderMeta = {
  title: 'MiniMax',
  supportedModel: [SupportedModel.LLM],
  models: {
    [SupportedModel.LLM]: [MINIMAX_FLASH, MINIMAX_M4, MINIMAX_M3],
  },
  provider: MiniMaxProvider,
};
