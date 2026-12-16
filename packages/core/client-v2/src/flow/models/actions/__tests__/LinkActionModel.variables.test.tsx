/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Schema } from '@formily/react';
import { FlowContextProvider, FlowEngine, type PropertyMeta, resolveStepUiSchema } from '@nocobase/flow-engine';
import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { LinkActionModel } from '../LinkActionModel';

// registerEnvProperty exposes plain text as "default" and encrypted entries as "string".
const variables = {
  PUBLIC_URL: { title: 'Public URL', type: 'default' },
  PRIVATE_KEY: { title: 'Private key', type: 'string' },
};

async function openPicker(target: string, properties: PropertyMeta['properties']) {
  const model = new LinkActionModel({ uid: 'link', flowEngine: new FlowEngine() });
  model.context.defineProperty('$env', {
    meta: { title: 'Variables and secrets', type: 'object', properties },
  });
  model.context.defineProperty('other', { meta: { title: 'Other variable', type: 'string' } });

  const flow = model.getFlow('linkButtonSettings');
  const schema = await resolveStepUiSchema(model, flow, flow.steps.editLink);
  const items = new Schema(schema.searchParams).items;
  const item = Array.isArray(items) ? items[0] : items;
  const field = target === 'URL' ? schema.url : item.properties.space.properties.value;
  const Input = field['x-component'];
  const onChange = vi.fn();
  render(
    <FlowContextProvider context={model.context}>
      <Input {...field['x-component-props']} onChange={onChange} />
    </FlowContextProvider>,
  );

  fireEvent.click(screen.getByRole('button', { name: 'x' }));
  expect(await screen.findByText('Other variable')).toBeTruthy();
  return { model, onChange };
}

describe('Link action variable pickers', () => {
  it.each(['URL', 'query parameter'])('only offers plain text environment variables in the %s', async (target) => {
    const load = vi.fn(async () => variables);
    const { model, onChange } = await openPicker(target, load);
    expect(load).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Variables and secrets'));
    const plain = await screen.findByText('Public URL');
    expect(screen.queryByText('Private key')).toBeNull();
    fireEvent.click(plain);
    expect(onChange).toHaveBeenCalledWith('{{ ctx.$env.PUBLIC_URL }}');

    const env = model.context.getPropertyMetaTree().find((node) => node.name === '$env');
    const children = typeof env.children === 'function' ? await env.children() : env.children;
    expect(children.map((node) => node.name)).toEqual(['PUBLIC_URL', 'PRIVATE_KEY']);
  });

  it('does not insert the entire group when the loaded list only contains encrypted variables', async () => {
    const { onChange } = await openPicker('URL', { PRIVATE_KEY: variables.PRIVATE_KEY });
    fireEvent.click(screen.getByText('Variables and secrets'));
    expect(screen.queryByText('Private key')).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });
});
