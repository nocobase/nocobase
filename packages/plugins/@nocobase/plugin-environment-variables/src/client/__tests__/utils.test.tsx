/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { renderHook } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { EnvAndSecretsContext } from '../EnvironmentVariablesAndSecretsProvider';
import { useGetEnvironmentVariables, useGetEnvironmentVariablesCtx } from '../utils';

vi.mock('@nocobase/client', () => ({
  useApp: () => ({ i18n: { t: (key: string) => key } }),
}));

function renderVariables(data: { name: string; value: string; type: string }[], loading = false) {
  const variablesRequest = { data: { data }, loading };
  const { result } = renderHook(
    () => ({ scope: useGetEnvironmentVariablesCtx(), options: useGetEnvironmentVariables() }),
    {
      wrapper: ({ children }) => (
        <EnvAndSecretsContext.Provider value={{ variablesRequest }}>{children}</EnvAndSecretsContext.Provider>
      ),
    },
  );
  return result.current;
}

describe('environment variables in the classic client', () => {
  it('keeps an empty runtime scope without showing a picker group when no variables are visible', () => {
    expect(renderVariables([])).toEqual({ scope: { name: '$env', ctx: {} }, options: null });
  });

  it('still exposes visible variables in the runtime and picker', () => {
    expect(renderVariables([{ name: 'COLOR', value: 'blue', type: 'default' }])).toMatchObject({
      scope: { name: '$env', ctx: { COLOR: 'blue' } },
      options: { name: '$env', children: [{ name: 'COLOR' }] },
    });
  });

  it('waits for the request to finish', () => {
    expect(renderVariables([], true)).toEqual({ scope: null, options: null });
  });
});
