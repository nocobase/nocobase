/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Application } from '@nocobase/server';
import { afterEach, describe, expect, it } from 'vitest';
import { SupportedModel } from '../../manager/ai-manager';
import { AtlasCloudProvider, atlascloudProviderOptions } from '../atlascloud';

function createApp(): Application {
  return {
    environment: {
      renderJsonTemplate: (value: Record<string, unknown>) => value,
    },
  } as unknown as Application;
}

const originalWhitelist = process.env.SERVER_REQUEST_WHITELIST;

describe('AtlasCloudProvider', () => {
  afterEach(() => {
    process.env.SERVER_REQUEST_WHITELIST = originalWhitelist;
  });

  it('uses the Atlas Cloud OpenAI-compatible API base URL', () => {
    const provider = new AtlasCloudProvider({
      app: createApp(),
      serviceOptions: { apiKey: 'test-key' },
    });

    expect(provider.baseURL).toBe('https://api.atlascloud.ai/v1');
  });

  it('sends chat requests for the default preset to Atlas Cloud', () => {
    process.env.SERVER_REQUEST_WHITELIST = 'api.atlascloud.ai';
    const [model] = atlascloudProviderOptions.models[SupportedModel.LLM];
    const provider = new AtlasCloudProvider({
      app: createApp(),
      serviceOptions: { apiKey: 'test-key' },
      modelOptions: { model },
    });

    expect(model).toBe('deepseek-ai/deepseek-v4-flash');
    expect(provider.chatModel.clientConfig).toMatchObject({ baseURL: 'https://api.atlascloud.ai/v1' });
  });
});
