/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Application } from '@nocobase/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AnthropicProvider } from '../anthropic';

function getParams(modelOptions: Record<string, unknown>) {
  const app = {
    environment: { renderJsonTemplate: () => ({ apiKey: 'test-key' }) },
  } as unknown as Application;
  return new AnthropicProvider({ app, modelOptions }).chatModel.invocationParams();
}

describe('Anthropic request parameters', () => {
  beforeEach(() => {
    vi.stubEnv('SERVER_REQUEST_WHITELIST', 'api.anthropic.com');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    { model: 'claude-opus-5-5' },
    { model: 'claude-sonnet-5-5', temperature: 0.5, topP: 0.8, topK: 10 },
    { model: 'anthropic/claude-opus-5.5', topP: 0.8, thinking: { type: 'disabled' } },
    { model: 'claude-opus-5-5', thinking: { type: 'enabled', budget_tokens: 1024 } },
  ])('uses adaptive thinking without sampling parameters for $model', (modelOptions) => {
    const params = getParams(modelOptions);
    expect(params).toMatchObject({ model: modelOptions.model, thinking: { type: 'adaptive' } });
    expect(params.temperature).toBeUndefined();
    expect(params.top_p).toBeUndefined();
    expect(params.top_k).toBeUndefined();
  });

  it.each([
    { model: 'claude-opus-5-5', thinking: { type: 'adaptive', display: 'summarized' } },
    { model: 'claude-sonnet-5-5', thinking: { type: 'between_tools' } },
  ])('preserves supported thinking settings for $model', ({ model, thinking }) => {
    const params = getParams({ model, thinking, temperature: 0.5, outputConfig: { effort: 'low' } });
    expect(params.thinking).toEqual(thinking);
    expect(params.output_config).toEqual({ effort: 'low' });
    expect(params.temperature).toBeUndefined();
  });

  it.each([
    'claude-sonnet-4-5',
    'claude-haiku-5-5',
    'kimi-for-coding',
    'vendor/claude-opus-5-5',
    'claude-sonnet-5-5-custom',
  ])('keeps the default thinking mode and prioritizes temperature over top_p for %s', (model) => {
    const params = getParams({ model, temperature: 0.5, topP: 0.8 });
    expect(params).toMatchObject({ model, thinking: { type: 'disabled' }, temperature: 0.5 });
    expect(params.top_p).toBeUndefined();
  });

  it('keeps top_p when temperature is unset on earlier models', () => {
    expect(getParams({ model: 'claude-sonnet-4-5', topP: 0.8 }).top_p).toBe(0.8);
  });
});
