/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Application } from '@nocobase/server';
import { AIMessageChunk } from '@langchain/core/messages';
import { afterEach, describe, expect, it, vi } from 'vitest';

const serverRequestMock = vi.hoisted(() => vi.fn());

vi.mock('@nocobase/utils', async (importOriginal) => {
  const original = await importOriginal<typeof import('@nocobase/utils')>();
  return {
    ...original,
    serverRequest: serverRequestMock,
  };
});

import { MorseProvider, morseProviderOptions } from '../morse';

function createApp(): Application {
  return {
    environment: {
      renderJsonTemplate: (value: Record<string, unknown>) => value,
    },
  } as unknown as Application;
}

const originalWhitelist = process.env.SERVER_REQUEST_WHITELIST;

describe('MorseProvider', () => {
  afterEach(() => {
    process.env.SERVER_REQUEST_WHITELIST = originalWhitelist;
    serverRequestMock.mockReset();
  });

  it('uses the Morse OpenAI-compatible API base URL', () => {
    const provider = new MorseProvider({
      app: createApp(),
      serviceOptions: { apiKey: 'test-key' },
    });

    expect(provider.baseURL).toBe('https://inference.trymorse.ai/v1');
    expect(morseProviderOptions.title).toBe('Morse');
  });

  it('creates the chat model against the Morse base URL', () => {
    process.env.SERVER_REQUEST_WHITELIST = 'inference.trymorse.ai';
    const provider = new MorseProvider({
      app: createApp(),
      serviceOptions: { apiKey: 'test-key' },
      modelOptions: { model: 'deepseek/deepseek-v4.1-flash' },
    });

    expect(provider.chatModel.clientConfig).toMatchObject({
      baseURL: 'https://inference.trymorse.ai/v1',
    });
    expect(provider.chatModel.clientConfig.defaultHeaders).toEqual({});
  });

  it('streams reasoning_content as reasoning', () => {
    const provider = new MorseProvider({
      app: createApp(),
      serviceOptions: { apiKey: 'test-key' },
    });

    const chunk = new AIMessageChunk({ content: '', additional_kwargs: { reasoning_content: 'thinking' } });
    expect(provider.parseReasoningContent(chunk)).toEqual({ status: 'streaming', content: 'thinking' });
    expect(provider.parseReasoningContent(new AIMessageChunk({ content: 'answer' }))).toBeNull();
  });

  it('loads the model catalog from /models with the API key', async () => {
    process.env.SERVER_REQUEST_WHITELIST = 'inference.trymorse.ai';
    serverRequestMock.mockResolvedValue({
      data: {
        data: [{ id: 'deepseek/deepseek-v4.1-flash' }, { id: 'z-ai/glm-5.3' }],
      },
    });
    const provider = new MorseProvider({
      app: createApp(),
      serviceOptions: { apiKey: 'test-key' },
    });

    await expect(provider.listModels()).resolves.toEqual({
      models: [{ id: 'deepseek/deepseek-v4.1-flash' }, { id: 'z-ai/glm-5.3' }],
    });
    expect(serverRequestMock).toHaveBeenCalledWith({
      method: 'GET',
      url: 'https://inference.trymorse.ai/v1/models',
      headers: {
        Authorization: 'Bearer test-key',
      },
    });
  });

  it('requires an API key before loading models', async () => {
    process.env.SERVER_REQUEST_WHITELIST = 'inference.trymorse.ai';
    const provider = new MorseProvider({
      app: createApp(),
    });

    await expect(provider.listModels()).resolves.toEqual({
      code: 400,
      errMsg: 'API Key required',
    });
    expect(serverRequestMock).not.toHaveBeenCalled();
  });
});
