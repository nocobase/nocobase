/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Schema } from '@formily/react';
import {
  FlowEngine,
  FlowRuntimeContext,
  FlowSettingsContextProvider,
  type PropertyMeta,
  resolveStepUiSchema,
} from '@nocobase/flow-engine';
import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { LinkActionModel } from '../../models/actions/LinkActionModel';
import { afterSuccess } from '../afterSuccess';
import { navigateToURL } from '../navigateToURL';

// registerEnvProperty exposes plain text as "default" and encrypted entries as "string".
const variables = {
  PUBLIC_URL: { title: 'Public URL', type: 'default' },
  PRIVATE_KEY: { title: 'Private key', type: 'string' },
};

function parameterValue({ items }: Schema) {
  const item = Array.isArray(items) ? items[0] : items;
  return item.properties.space.properties.value;
}

async function openPicker(action: string, target: string, properties: PropertyMeta['properties']) {
  const engine = new FlowEngine();
  engine.registerActions({ navigateToURL, afterSuccess });
  const model = new LinkActionModel({ uid: 'link', flowEngine: engine });
  model.context.defineProperty('$env', {
    meta: { title: 'Variables and secrets', type: 'object', properties },
  });
  model.context.defineProperty('other', { meta: { title: 'Other variable', type: 'string' } });

  model.context.defineProperty('collection', { value: { name: 'users', dataSourceKey: 'main' } });
  const flow =
    action === 'editLink'
      ? model.getFlow('linkButtonSettings')
      : model.registerFlow({
          key: 'redirectSettings',
          steps: {
            saveResource: { handler: () => undefined },
            navigateToURL: { use: 'navigateToURL' },
            afterSuccess: { use: 'afterSuccess' },
          },
        });
  const ctx = new FlowRuntimeContext(model, flow.key, 'settings');
  const schema = await resolveStepUiSchema(model, flow, flow.steps[action]);
  const fields = action === 'navigateToURL' ? new Schema(schema.value).properties : schema;
  const field = target === 'parameter' ? parameterValue(new Schema(fields.searchParams)) : fields[target];
  const Input = field['x-component'];
  const onChange = vi.fn();
  render(
    <FlowSettingsContextProvider value={ctx}>
      <Input {...field['x-component-props']} onChange={onChange} />
    </FlowSettingsContextProvider>,
  );

  fireEvent.click(screen.getByRole('button', { name: 'x' }));
  expect(await screen.findByText('Other variable')).toBeTruthy();
  if (action === 'afterSuccess') expect(screen.getByText('Response record')).toBeTruthy();
  return { ctx, onChange };
}

describe('URL variable pickers', () => {
  it.each([
    ['editLink', 'url'],
    ['editLink', 'parameter'],
    ['navigateToURL', 'url'],
    ['navigateToURL', 'parameter'],
    ['afterSuccess', 'redirectTo'],
  ])('only offers plain text environment variables for %s %s', async (action, target) => {
    const load = vi.fn(async () => variables);
    const { ctx, onChange } = await openPicker(action, target, load);
    expect(load).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Variables and secrets'));
    const plain = await screen.findByText('Public URL');
    expect(screen.queryByText('Private key')).toBeNull();
    fireEvent.click(plain);
    expect(onChange).toHaveBeenCalledWith('{{ ctx.$env.PUBLIC_URL }}');

    const env = ctx.getPropertyMetaTree().find((node) => node.name === '$env');
    const children = typeof env.children === 'function' ? await env.children() : env.children;
    expect(children.map((node) => node.name)).toEqual(['PUBLIC_URL', 'PRIVATE_KEY']);
  });

  it('does not insert the entire group when the loaded list only contains encrypted variables', async () => {
    const { onChange } = await openPicker('editLink', 'url', { PRIVATE_KEY: variables.PRIVATE_KEY });
    fireEvent.click(screen.getByText('Variables and secrets'));
    expect(screen.queryByText('Private key')).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });
});
