/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { BlockModel, UserCenterItemModel } from '@nocobase/client-v2';
import { buildSubModelItems, FlowEngine, FlowEngineProvider } from '@nocobase/flow-engine';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import SwitchRoleItemModel from '../../../../plugin-acl/src/client-v2/models/user-center/SwitchRoleItemModel';
import SignOutItemModel from '../../../../plugin-users/src/client-v2/user-center/SignOutItemModel';
import { MobileUserMenuBlockModel } from '../models/MobileUserMenuBlockModel';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function setup(roleMode = 'default', roles = ['member', 'editor']) {
  const engine = new FlowEngine();
  engine.registerModels({
    BlockModel,
    MobileUserMenuBlockModel,
    UserCenterItemModel,
    SwitchRoleItemModel,
    SignOutItemModel,
  });
  const block = engine.createModel<MobileUserMenuBlockModel>({ use: 'MobileUserMenuBlockModel' });
  block.context.defineProperty('user', { value: { roles: roles.map((name) => ({ name })) } });
  block.context.defineProperty('acl', { value: { data: { roleMode } } });
  const setDefaultRole = vi.fn().mockResolvedValue({});
  const auth = { role: 'member', setRole: vi.fn(), signOut: vi.fn().mockResolvedValue({}) };
  block.context.defineProperty('api', { value: { auth, resource: () => ({ setDefaultRole }) } });
  block.context.defineProperty('app', {
    value: { getPublicPath: () => '/v/', router: { matchRoutes: () => [] } },
  });
  return { block, engine, setDefaultRole, auth };
}

describe('mobile user menu block', () => {
  it('offers a persistable block in the mobile page block picker only', async () => {
    const { block, engine } = setup();
    const ctx = block.context;
    const getItems = buildSubModelItems('BlockModel');
    ctx.defineProperty('layout', { value: { layoutModelClass: 'AdminLayoutModel' } });
    expect(await getItems(ctx)).not.toContainEqual(expect.objectContaining({ useModel: 'MobileUserMenuBlockModel' }));
    ctx.defineProperty('layout', { value: { layoutModelClass: 'MobileLayoutModel' } });
    const item = (await getItems(ctx)).find((entry) => entry.useModel === 'MobileUserMenuBlockModel');
    expect(item?.createModelOptions).toEqual({ use: 'MobileUserMenuBlockModel' });
    expect(engine.createModel({ use: item.useModel }).serialize().use).toBe('MobileUserMenuBlockModel');
  });

  it('renders registered actions inline and dispatches sign-out and role selection', async () => {
    const { block, engine, setDefaultRole, auth } = setup();
    const location = { ...window.location, pathname: '/v/mobile/account', reload: vi.fn(), replace: vi.fn() };
    vi.stubGlobal('location', location);
    render(<FlowEngineProvider engine={engine}>{block.renderComponent()}</FlowEngineProvider>);
    const roleSelect = await screen.findByRole('combobox', { name: 'Switch role' });
    fireEvent.mouseDown(screen.getByText('member'));
    expect(roleSelect).toHaveAttribute('aria-expanded', 'true');
    fireEvent.keyDown(roleSelect, { key: 'Escape', keyCode: 27 });
    expect(roleSelect).toHaveAttribute('aria-expanded', 'false');
    fireEvent.mouseDown(screen.getByText('Switch role'));
    fireEvent.click(await screen.findByText('editor'));
    await waitFor(() => expect(location.reload).toHaveBeenCalledOnce());
    expect(auth.setRole).toHaveBeenCalledWith('editor');
    expect(setDefaultRole).toHaveBeenCalledWith({ values: { roleName: 'editor' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    await waitFor(() => expect(location.replace).toHaveBeenCalled());
    expect(auth.signOut).toHaveBeenCalledOnce();
  });

  it('releases only the item models owned by the unmounted menu', async () => {
    const { block, engine } = setup();
    const menu = <FlowEngineProvider engine={engine}>{block.renderComponent()}</FlowEngineProvider>;
    const first = render(menu);
    const second = render(menu);
    await waitFor(() => expect(screen.getAllByRole('button', { name: 'Sign out' })).toHaveLength(2));
    const signOutItems: SignOutItemModel[] = [];
    engine.forEachModel((item) => {
      if (item instanceof SignOutItemModel) signOutItems.push(item);
    });
    expect(signOutItems).toHaveLength(2);
    first.unmount();
    expect(signOutItems.filter((item) => engine.getModel(item.uid))).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeVisible();
    second.unmount();
    expect(signOutItems.filter((item) => engine.getModel(item.uid))).toHaveLength(0);
  });

  it.each([
    ['only-use-union', ['member', 'editor']],
    ['default', ['member']],
  ] as const)('keeps sign-out available when role selection is hidden (%s)', async (mode, roles) => {
    const { block, engine } = setup(mode, [...roles]);
    render(<FlowEngineProvider engine={engine}>{block.renderComponent()}</FlowEngineProvider>);
    expect(await screen.findByRole('button', { name: 'Sign out' })).toBeVisible();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  });
});
