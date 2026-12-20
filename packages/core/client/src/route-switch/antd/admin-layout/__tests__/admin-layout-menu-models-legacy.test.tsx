/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ADMIN_LAYOUT_MODEL_UID, observeAdminMenuRoutes } from '@nocobase/client-v2';
import { FlowEngine, FlowEngineProvider, resolveStepUiSchema } from '@nocobase/flow-engine';
import { MemoryRouter } from 'react-router-dom';
import { AdminLayoutMenuItemModel } from '../AdminLayoutMenuModels';
import { AdminLayoutModelV1 } from '../AdminLayoutModel';
import { hydrateLegacyActiveMenuPersistedStateForTest } from '../AdminLayoutComponentV1';
import {
  AdminLayoutMenuItemRenderer,
  buildMenuTitleWithIcon,
  getAdminLayoutMenuInitializerButton,
  resolveAdminLayoutMenuDragMoveOptions,
} from '../AdminLayoutMenuUtils';
import { NocoBaseDesktopRouteType } from '../route-types';

vi.mock('../../../../hooks/useParsedValue', () => ({
  useEvaluatedExpression: (value: unknown) => value,
}));

describe('AdminLayoutMenuItemModel legacy behavior', () => {
  let engine: FlowEngine;
  let api: {
    request: ReturnType<typeof vi.fn>;
    resource: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    engine = new FlowEngine();
    engine.registerModels({
      AdminLayoutModel: AdminLayoutModelV1,
      AdminLayoutMenuItemModel,
    });
    engine.context.defineProperty('routeRepository', {
      value: {
        listAccessible: () => [],
        createRoute: vi.fn(),
        updateRoute: vi.fn(),
        deleteRoute: vi.fn(),
        moveRoute: vi.fn(),
        refreshAccessible: vi.fn(),
      },
    });
    api = {
      request: vi.fn(),
      resource: vi.fn(() => ({})),
    };
    engine.context.defineProperty('api', { value: api });
    engine.context.defineProperty('router', {
      value: {
        navigate: vi.fn(),
      },
    });
    engine.context.defineProperty('location', {
      value: {
        pathname: '/admin/current-page',
      },
    });
    engine.context.defineProperty('app', {
      value: {
        components: {},
        scopes: {},
      },
    });
    engine.context.defineProperty('t', {
      value: (text) => text,
    });
  });

  const createRoute = (options?: Partial<import('../route-types').NocoBaseDesktopRoute>) => ({
    id: 1,
    title: 'Page 1',
    schemaUid: 'page-1',
    type: NocoBaseDesktopRouteType.page,
    ...options,
  });

  type MenuTitleOptions = {
    title: string;
    collapsed: boolean;
    name?: React.ReactNode;
    routeTitle?: string;
    renderType?: 'item' | 'group';
    tooltip?: string;
    badgeCount?: number;
    badgeIndicatorColor?: string;
    badgeTextColor?: string;
    depth?: number;
  };

  const createMenuTitle = (options: MenuTitleOptions) => {
    const {
      title,
      collapsed,
      name = title,
      routeTitle = title,
      renderType = 'item',
      tooltip,
      badgeCount,
      badgeIndicatorColor,
      badgeTextColor,
      depth = 1,
    } = options;

    return (
      <FlowEngineProvider engine={engine}>
        <MemoryRouter initialEntries={['/admin/current-page']}>
          <AdminLayoutMenuItemRenderer
            renderType={renderType}
            item={{
              name,
              path: '/admin/menu-title',
              _depth: depth,
              _route: {
                type: NocoBaseDesktopRouteType.page,
                title: routeTitle,
                tooltip,
                schemaUid: 'menu-title',
                options:
                  badgeCount == null
                    ? {}
                    : {
                        badge: {
                          count: badgeCount,
                          styles: badgeIndicatorColor ? { indicator: { color: badgeIndicatorColor } } : undefined,
                          textColor: badgeTextColor,
                        },
                      },
              },
            }}
            dom={<span className="ant-pro-base-menu-inline-item-text">{collapsed ? title.slice(0, 1) : title}</span>}
            options={{ isMobile: false, collapsed }}
          />
        </MemoryRouter>
      </FlowEngineProvider>
    );
  };

  const renderMenuTitle = (options: MenuTitleOptions) => render(createMenuTitle(options));

  it.each([false, true])(
    'should use a native title without an extra tooltip trigger in v1 when collapsed is %s',
    async (collapsed) => {
      vi.useFakeTimers();
      const title = 'A complete v1 menu title that may be truncated';

      try {
        const { container } = renderMenuTitle({ title, collapsed });
        const link = screen.getByRole('link', { name: title });
        const menuItem = link.closest<HTMLElement>('[role="none"]');

        expect(link).toHaveAttribute('title', title);
        expect(link.parentElement).toBe(menuItem);
        expect(menuItem).toHaveStyle({ width: '100%', minWidth: 0 });
        expect(link).toHaveStyle({ display: 'block', width: '100%', minWidth: 0, overflow: 'hidden' });
        expect(container.querySelector('.ant-tooltip')).not.toBeInTheDocument();

        await act(async () => {
          fireEvent.mouseEnter(link);
          await vi.advanceTimersByTimeAsync(500);
        });

        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      } finally {
        vi.clearAllTimers();
        vi.useRealTimers();
      }
    },
  );

  it('should use the translated native title for an icon-wrapped nested v1 menu name', () => {
    const title = 'A translated nested v1 menu title';
    const { name } = buildMenuTitleWithIcon(
      { title: 'menu.nested.title', icon: 'AppstoreOutlined' },
      () => title,
      true,
    );

    renderMenuTitle({ title, name, collapsed: true, depth: 2 });

    expect(screen.getByRole('link', { name: title })).toHaveAttribute('title', title);
  });

  it('should use the translated native title for an icon-wrapped nested v1 group name', () => {
    const title = 'A translated nested v1 group title';
    const { name } = buildMenuTitleWithIcon(
      { title: 'menu.nested.group', icon: 'AppstoreOutlined' },
      () => title,
      true,
    );
    const { container } = renderMenuTitle({
      title,
      name,
      routeTitle: 'menu.nested.group',
      renderType: 'group',
      collapsed: true,
      depth: 2,
    });
    const group = container.querySelector('[role="none"]');

    expect(group).toHaveAttribute('title', title);
    expect(group).toHaveAttribute('aria-label', title);
  });

  it('should preserve a numeric v1 group name as the native title', () => {
    const { container } = renderMenuTitle({
      title: '0',
      name: 0,
      routeTitle: 'menu.numeric.group',
      renderType: 'group',
      collapsed: true,
    });
    const group = container.querySelector('[role="none"]');

    expect(group).toHaveAttribute('title', '0');
    expect(group).toHaveAttribute('aria-label', '0');
  });

  it.each(['item', 'group'] as const)(
    'should let an explicit route tooltip own hover behavior for a v1 sider %s',
    (renderType) => {
      const title = 'A v1 menu title with an explicit description';
      const { container } = renderMenuTitle({
        title,
        renderType,
        collapsed: false,
        tooltip: 'An explicitly configured v1 menu description',
      });
      const titleTarget =
        renderType === 'item' ? screen.getByRole('link', { name: title }) : container.querySelector('[role="none"]');

      expect(titleTarget).not.toHaveAttribute('title');
      expect(screen.getByRole('img', { name: 'question-circle' })).toBeInTheDocument();
    },
  );

  it('should keep the same v1 menu link when the sider expands', async () => {
    vi.useFakeTimers();
    const title = 'A v1 title that fits after expanding';

    try {
      const { rerender } = renderMenuTitle({ title, collapsed: true });
      const link = screen.getByRole('link', { name: title });

      await act(async () => {
        rerender(createMenuTitle({ title, collapsed: false }));
        await vi.runOnlyPendingTimersAsync();
      });

      expect(screen.getByRole('link', { name: title })).toBe(link);
      expect(link).toHaveAttribute('title', title);
    } finally {
      vi.clearAllTimers();
      vi.useRealTimers();
    }
  });

  it('should preserve focus when an expanded v1 menu badge becomes visible', async () => {
    vi.useFakeTimers();
    const title = 'A focusable expanded v1 menu title';

    try {
      const { rerender } = renderMenuTitle({ title, collapsed: false });
      const link = screen.getByRole('link', { name: title });

      await act(async () => {
        link.focus();
        await vi.runOnlyPendingTimersAsync();
      });
      expect(link).toHaveFocus();

      await act(async () => {
        rerender(createMenuTitle({ title, collapsed: false, badgeCount: 7 }));
        await vi.runOnlyPendingTimersAsync();
      });

      expect(screen.getByRole('link', { name: title })).toBe(link);
      expect(link).toHaveFocus();
    } finally {
      vi.clearAllTimers();
      vi.useRealTimers();
    }
  });

  it.each([true, false])(
    'should render one badge indicator for a nested v1 menu title when collapsed is %s',
    (collapsed) => {
      const title = 'A nested v1 menu title with a badge';
      const { container } = renderMenuTitle({ title, collapsed, badgeCount: 7 });

      expect(container.querySelectorAll('.ant-badge-count')).toHaveLength(1);
    },
  );

  it('should render one badge indicator for a top-level collapsed v1 menu title', () => {
    const title = 'A top-level collapsed v1 menu title with a badge';
    const { container } = renderMenuTitle({
      title,
      collapsed: true,
      badgeCount: 7,
      badgeTextColor: 'rgb(1, 2, 3)',
      depth: 0,
    });
    const indicator = container.querySelector<HTMLElement>('.ant-badge-count');

    expect(container.querySelectorAll('.ant-badge-count')).toHaveLength(1);
    expect(indicator).toHaveStyle({ color: 'rgb(1, 2, 3)' });
  });

  it('should preserve the Ant Design indicator color when collapsed v1 badge textColor is unset', () => {
    const title = 'A top-level collapsed v1 menu title with an indicator color';
    const { container } = renderMenuTitle({
      title,
      collapsed: true,
      badgeCount: 7,
      badgeIndicatorColor: 'rgb(4, 5, 6)',
      depth: 0,
    });

    expect(container.querySelector('.ant-badge-count')).toHaveStyle({ color: 'rgb(4, 5, 6)' });
  });

  it.each(['header', 'sider'])('creates a flow page from the single Page item in the %s', async (source) => {
    await engine.flowSettings.forceEnable();
    const parentRoute = source === 'sider' ? createRoute({ id: 10, type: NocoBaseDesktopRouteType.group }) : undefined;
    const launcher = engine.createModel({ use: AdminLayoutModelV1, uid: ADMIN_LAYOUT_MODEL_UID });
    const button = getAdminLayoutMenuInitializerButton('add-menu-item', launcher, parentRoute);
    const createRouteMock = vi.fn().mockResolvedValue({ data: { data: { id: 99 } } });
    engine.context.routeRepository.createRoute = createRouteMock;
    api.request.mockResolvedValue(undefined);
    const openSettings = vi.spyOn(engine.flowSettings, 'open').mockResolvedValue(true);

    render(<FlowEngineProvider engine={engine}>{button.name}</FlowEngineProvider>);
    fireEvent.mouseEnter(screen.getByTestId('add-menu-item'));
    const page = await screen.findByRole('menuitem', { name: 'Page' });
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual(['Group', 'Page', 'Link']);
    fireEvent.click(page);

    await waitFor(() => expect(openSettings).toHaveBeenCalledOnce());
    const { model } = openSettings.mock.calls[0][0];
    model.setStepParams('menuCreation', 'basic', { title: 'New page' });
    await model.saveStepParams();
    expect(createRouteMock).toHaveBeenCalledWith(
      expect.objectContaining({
        type: NocoBaseDesktopRouteType.flowPage,
        parentId: parentRoute?.id,
        title: 'New page',
      }),
      undefined,
    );
    expect(api.request).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/uiSchemas:insert',
        data: expect.objectContaining({ 'x-component': 'FlowRoute' }),
      }),
    );
  });

  it('should offer only flow pages when inserting a page in client v1', async () => {
    const groupModel = engine.createModel<AdminLayoutMenuItemModel>({
      uid: 'legacy-menu-item-group',
      use: AdminLayoutMenuItemModel,
      props: {
        route: {
          id: 1,
          title: 'Group 1',
          schemaUid: 'group-1',
          type: NocoBaseDesktopRouteType.group,
        },
      },
    });

    const menuSettingsFlow = AdminLayoutMenuItemModel.globalFlowRegistry.getFlow('menuSettings');
    for (const key of ['insertBefore', 'insertAfter', 'insertInner']) {
      const schema = await resolveStepUiSchema(groupModel, menuSettingsFlow, menuSettingsFlow.steps[key]);
      expect(schema?.menuType?.enum).toEqual([
        { label: 'Group', value: 'group' },
        { label: 'Page', value: 'flowPage' },
        { label: 'Link', value: 'link' },
      ]);
    }
  });

  it('should still create flow page menus through uiSchemas insert in client v1', async () => {
    const createRoute = vi.fn().mockResolvedValue({
      data: {
        data: {
          id: 99,
        },
      },
    });
    const moveRoute = vi.fn().mockResolvedValue(undefined);
    const request = vi.fn().mockResolvedValue(undefined);

    engine.context.routeRepository.createRoute = createRoute;
    engine.context.routeRepository.moveRoute = moveRoute;
    api.request = request;

    const model = engine.createModel<AdminLayoutMenuItemModel>({
      uid: 'legacy-flow-page-create',
      use: AdminLayoutMenuItemModel,
      props: {
        creationMeta: {
          menuType: 'flowPage',
          source: 'insert',
          insertPosition: 'beforeBegin',
          targetRoute: {
            id: 1,
            parentId: 10,
            title: 'Current page',
            schemaUid: 'current-page',
            type: NocoBaseDesktopRouteType.page,
          },
        },
      },
    });

    model.setStepParams('menuCreation', 'basic', {
      title: 'New page',
      icon: 'AppstoreOutlined',
    });

    await model.save();

    expect(createRoute).toHaveBeenCalledWith(
      expect.objectContaining({
        parentId: 10,
        type: NocoBaseDesktopRouteType.flowPage,
        title: 'New page',
        icon: 'AppstoreOutlined',
      }),
      {
        refreshAfterMutation: false,
      },
    );
    expect(moveRoute).toHaveBeenCalledWith({
      sourceId: 99,
      targetId: 1,
      sortField: 'sort',
      method: 'insertBefore',
    });
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'POST',
        url: '/uiSchemas:insert',
      }),
    );
  });

  it('should still remove ui schema when deleting current route in client v1', async () => {
    const deleteRoute = vi.fn().mockResolvedValue(undefined);
    const removeSchema = vi.fn().mockResolvedValue(undefined);
    const navigate = vi.fn();

    engine.context.routeRepository.deleteRoute = deleteRoute;
    engine.context.routeRepository.listAccessible = () => [
      {
        id: 1,
        title: 'Current page',
        schemaUid: 'current-page',
        type: NocoBaseDesktopRouteType.page,
      },
      {
        id: 2,
        title: 'Next page',
        schemaUid: 'next-page',
        type: NocoBaseDesktopRouteType.page,
      },
    ];
    api.resource = vi.fn(() => ({
      'remove/current-page': removeSchema,
    }));
    engine.context.router.navigate = navigate;

    const model = engine.createModel<AdminLayoutMenuItemModel>({
      uid: 'legacy-menu-delete',
      use: AdminLayoutMenuItemModel,
      props: {
        route: {
          id: 1,
          title: 'Current page',
          schemaUid: 'current-page',
          type: NocoBaseDesktopRouteType.page,
        },
      },
    });

    await model.destroy();

    expect(deleteRoute).toHaveBeenCalledWith(1);
    expect(removeSchema).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith('/admin/next-page');
  });

  it('should keep page drag on group target as sibling reorder in client v1', () => {
    const activeModel = engine.createModel<AdminLayoutMenuItemModel>({
      uid: 'legacy-drag-source-page',
      use: AdminLayoutMenuItemModel,
      props: {
        route: {
          id: 1,
          title: 'Page 1',
          schemaUid: 'page-1',
          type: NocoBaseDesktopRouteType.page,
        },
      },
    });
    const overModel = engine.createModel<AdminLayoutMenuItemModel>({
      uid: 'legacy-drag-target-group',
      use: AdminLayoutMenuItemModel,
      props: {
        route: {
          id: 10,
          title: 'Group 1',
          schemaUid: 'group-1',
          type: NocoBaseDesktopRouteType.group,
        },
      },
    });

    expect(resolveAdminLayoutMenuDragMoveOptions(activeModel, overModel)).toEqual({
      sourceId: 1,
      targetId: 10,
      sortField: 'sort',
    });
  });

  it('should hydrate persisted instance flows in runtime mode when route is marked in client v1', async () => {
    const findOne = vi.fn().mockResolvedValue({
      uid: 'legacy-menu-item-runtime-marked',
      stepParams: {
        beforeRender: {
          edit: {
            title: 'Persisted flow',
          },
        },
      },
      flowRegistry: {
        beforeRender: {
          title: 'Before render',
          steps: {},
        },
      },
    });
    const rerenderSpy = vi.spyOn(AdminLayoutMenuItemModel.prototype, 'rerender').mockResolvedValue(undefined as any);

    engine.setModelRepository({ findOne } as any);

    const model = engine.createModel<AdminLayoutMenuItemModel>({
      uid: 'legacy-menu-item-runtime-marked',
      use: AdminLayoutMenuItemModel,
      props: {
        route: createRoute({
          options: {
            hasPersistedMenuInstanceFlow: true,
          },
        }),
      },
    });

    await waitFor(() => {
      expect(findOne).toHaveBeenCalledWith({ uid: 'legacy-menu-item-runtime-marked' });
      expect(model.getFlow('beforeRender')).toBeDefined();
      expect(model.getStepParams('beforeRender', 'edit')).toMatchObject({
        title: 'Persisted flow',
      });
    });

    expect(rerenderSpy).toHaveBeenCalledTimes(1);
  });

  it('should not hydrate unmarked menu flows in runtime mode in client v1', async () => {
    const findOne = vi.fn().mockResolvedValue({
      uid: 'legacy-menu-item-runtime-unmarked',
      flowRegistry: {
        beforeRender: {
          title: 'Before render',
          steps: {},
        },
      },
    });

    engine.setModelRepository({ findOne } as any);

    const model = engine.createModel<AdminLayoutMenuItemModel>({
      uid: 'legacy-menu-item-runtime-unmarked',
      use: AdminLayoutMenuItemModel,
      props: {
        route: createRoute(),
      },
    });

    await waitFor(() => {
      expect(findOne).not.toHaveBeenCalled();
      expect(model.getFlow('beforeRender')).toBeUndefined();
    });
  });

  it('should backfill route persisted flag after hydrating legacy persisted menu flow in client v1', async () => {
    const findOne = vi.fn().mockResolvedValue({
      uid: 'legacy-menu-item-backfill',
      stepParams: {
        beforeRender: {
          edit: {
            title: 'Persisted flow',
          },
        },
      },
      flowRegistry: {
        beforeRender: {
          title: 'Before render',
          steps: {},
        },
      },
    });
    const updateRoute = vi.fn().mockResolvedValue(undefined);

    engine.context.routeRepository.updateRoute = updateRoute;
    engine.setModelRepository({ findOne } as any);

    const model = engine.createModel<AdminLayoutMenuItemModel>({
      uid: 'legacy-menu-item-backfill',
      use: AdminLayoutMenuItemModel,
      props: {
        route: createRoute(),
      },
    });

    await model.hydrateLegacyPersistedStateIfCurrentPath('/admin/page-1');

    expect(findOne).toHaveBeenCalledWith({ uid: 'legacy-menu-item-backfill' });
    expect(model.getFlow('beforeRender')).toBeDefined();
    expect(updateRoute).toHaveBeenCalledWith(1, {
      options: {
        hasPersistedMenuInstanceFlow: true,
      },
    });
    expect(model.getRoute()?.options).toEqual({
      hasPersistedMenuInstanceFlow: true,
    });
  });

  it('should only hydrate legacy persisted state for current matched route in client v1', async () => {
    const findOne = vi.fn().mockImplementation(async ({ uid }) => {
      if (uid !== 'legacy-menu-item-current') {
        return null;
      }

      return {
        uid,
        flowRegistry: {
          beforeRender: {
            title: 'Before render',
            steps: {},
          },
        },
      };
    });
    const updateRoute = vi.fn().mockResolvedValue(undefined);

    engine.context.routeRepository.updateRoute = updateRoute;
    engine.setModelRepository({ findOne } as any);

    const currentModel = engine.createModel<AdminLayoutMenuItemModel>({
      uid: 'legacy-menu-item-current',
      use: AdminLayoutMenuItemModel,
      props: {
        route: createRoute({
          id: 1,
          schemaUid: 'page-1',
        }),
      },
    });
    const otherModel = engine.createModel<AdminLayoutMenuItemModel>({
      uid: 'legacy-menu-item-other',
      use: AdminLayoutMenuItemModel,
      props: {
        route: createRoute({
          id: 2,
          schemaUid: 'page-2',
        }),
      },
    });

    expect(findOne).not.toHaveBeenCalled();

    expect(await currentModel.hydrateLegacyPersistedStateIfCurrentPath('/admin/page-1')).toBe(true);
    expect(await otherModel.hydrateLegacyPersistedStateIfCurrentPath('/admin/page-1')).toBe(false);

    expect(findOne).toHaveBeenCalledTimes(1);
    expect(findOne).toHaveBeenCalledWith({ uid: 'legacy-menu-item-current' });
    expect(currentModel.getFlow('beforeRender')).toBeDefined();
    expect(otherModel.getFlow('beforeRender')).toBeUndefined();
    expect(updateRoute).toHaveBeenCalledTimes(1);
    expect(updateRoute).toHaveBeenCalledWith(1, {
      options: {
        hasPersistedMenuInstanceFlow: true,
      },
    });
  });

  it('should expose menu linkage rules only for existing menu items in client v1', async () => {
    const menuSettingsFlow = AdminLayoutMenuItemModel.globalFlowRegistry.getFlow('menuSettings');
    expect(menuSettingsFlow?.steps?.hidden).toBeUndefined();
    expect(menuSettingsFlow?.steps?.linkageRules?.use).toBe('menuLinkageRules');

    const model = engine.createModel<AdminLayoutMenuItemModel>({
      uid: 'legacy-menu-item-linkage-settings',
      use: AdminLayoutMenuItemModel,
      props: {
        route: createRoute(),
      },
    });
    const creationModel = engine.createModel<AdminLayoutMenuItemModel>({
      uid: 'legacy-menu-item-linkage-creation-settings',
      use: AdminLayoutMenuItemModel,
      props: {
        creationMeta: {
          menuType: 'link',
          source: 'header',
        },
      },
    });
    const hideInSettings = menuSettingsFlow?.steps?.linkageRules?.hideInSettings as
      | ((ctx: any) => Promise<boolean>)
      | undefined;

    await expect(hideInSettings?.({ model })).resolves.toBe(false);
    await expect(hideInSettings?.({ model: creationModel })).resolves.toBe(true);
  });

  it('should persist menu linkage rules through flowModels and route flag in client v1', async () => {
    const saveModel = vi.spyOn(engine, 'saveModel').mockResolvedValue(undefined as any);
    const updateRoute = vi.fn().mockResolvedValue(undefined);
    engine.context.routeRepository.updateRoute = updateRoute;

    const model = engine.createModel<AdminLayoutMenuItemModel>({
      uid: 'legacy-menu-item-linkage-persist',
      use: AdminLayoutMenuItemModel,
      props: {
        route: createRoute(),
      },
    });

    model.setStepParams('menuSettings', 'linkageRules', {
      value: [
        { key: 'r1', title: 'Hide menu item', enable: true, condition: { logic: '$and', items: [] }, actions: [] },
      ],
    });

    await model.saveStepParams();

    expect(saveModel).toHaveBeenCalledWith(model, { onlyStepParams: true });
    expect(updateRoute).toHaveBeenCalledWith(1, {
      options: {
        hasPersistedMenuInstanceFlow: true,
      },
    });
  });

  it('should save menu linkage rules without serializing runtime render props in client v1', async () => {
    type SerializedFlowModel = Record<string, unknown> & {
      props?: Record<string, unknown>;
      subModels?: unknown;
    };
    const save = vi.fn(
      async (targetModel: { serialize: () => SerializedFlowModel }, options?: { onlyStepParams?: boolean }) => {
        const data = targetModel.serialize();
        if (options?.onlyStepParams) {
          delete data.subModels;
        }

        expect(data.props?.item).toBeUndefined();
        expect(data.props?.dom).toBeUndefined();
        expect(data.props?.options).toBeUndefined();
        expect(data.props?.renderType).toBeUndefined();
        expect(() => JSON.stringify(data)).not.toThrow();
        return data;
      },
    );
    const updateRoute = vi.fn().mockResolvedValue(undefined);
    engine.setModelRepository({ save, findOne: vi.fn(), destroy: vi.fn(), move: vi.fn(), duplicate: vi.fn() });
    engine.context.routeRepository.updateRoute = updateRoute;

    const route = createRoute();
    const model = engine.createModel<AdminLayoutMenuItemModel>({
      uid: 'legacy-menu-item-linkage-runtime-props',
      use: AdminLayoutMenuItemModel,
      props: {
        route,
      },
    });
    const item = {
      name: 'Page 1',
      path: '/admin/page-1',
      _route: route,
      _model: model,
    };

    model.setProps({
      item,
      dom: React.createElement('span', null, 'Page 1'),
      renderType: 'item',
      options: { collapsed: false },
    });
    model.setStepParams('menuSettings', 'linkageRules', {
      value: [
        {
          key: 'r1',
          title: 'Hide menu item',
          enable: true,
          condition: { logic: '$and', items: [] },
          actions: [{ key: 'a1', name: 'linkageSetMenuItemProps', params: { value: 'hidden' } }],
        },
      ],
    });

    await model.saveStepParams();

    expect(save).toHaveBeenCalledWith(model, { onlyStepParams: true });
    expect(updateRoute).toHaveBeenCalledWith(1, {
      options: {
        hasPersistedMenuInstanceFlow: true,
      },
    });
  });

  it('should clear persisted menu linkage rules when no persisted state remains in client v1', async () => {
    const saveModel = vi.spyOn(engine, 'saveModel').mockResolvedValue(undefined as any);
    const destroy = vi.fn().mockResolvedValue(true);
    const updateRoute = vi.fn().mockResolvedValue(undefined);
    engine.setModelRepository({ destroy } as any);
    engine.context.routeRepository.updateRoute = updateRoute;

    const model = engine.createModel<AdminLayoutMenuItemModel>({
      uid: 'legacy-menu-item-linkage-clear',
      use: AdminLayoutMenuItemModel,
      props: {
        route: createRoute({
          options: {
            hasPersistedMenuInstanceFlow: true,
          },
        }),
      },
    });

    model.setStepParams('menuSettings', 'linkageRules', { value: [] });
    await model.saveStepParams();

    expect(saveModel).not.toHaveBeenCalled();
    expect(destroy).toHaveBeenCalledWith('legacy-menu-item-linkage-clear');
    expect(updateRoute).toHaveBeenCalledWith(1, {
      options: undefined,
    });
  });

  it('should restore menu linkage rules, rerender, and backfill route flag in client v1', async () => {
    const findOne = vi.fn().mockResolvedValue({
      uid: 'legacy-menu-item-linkage-hydrate',
      use: 'AdminLayoutMenuItemModel',
      stepParams: {
        menuSettings: {
          linkageRules: {
            value: [
              {
                key: 'r1',
                title: 'Persisted linkage',
                enable: true,
                condition: { logic: '$and', items: [] },
                actions: [],
              },
            ],
          },
        },
      },
    });
    const updateRoute = vi.fn().mockResolvedValue(undefined);
    const rerenderSpy = vi.spyOn(AdminLayoutMenuItemModel.prototype, 'rerender').mockResolvedValue(undefined as any);

    engine.context.routeRepository.updateRoute = updateRoute;
    engine.setModelRepository({ findOne } as any);

    const model = engine.createModel<AdminLayoutMenuItemModel>({
      uid: 'legacy-menu-item-linkage-hydrate',
      use: AdminLayoutMenuItemModel,
      props: {
        route: createRoute(),
      },
    });

    await model.hydrateLegacyPersistedStateIfCurrentPath('/admin/page-1');

    expect(model.getStepParams('menuSettings', 'linkageRules')).toMatchObject({
      value: [{ key: 'r1' }],
    });
    expect(rerenderSpy).toHaveBeenCalledTimes(1);
    expect(updateRoute).toHaveBeenCalledWith(1, {
      options: {
        hasPersistedMenuInstanceFlow: true,
      },
    });
  });

  it('should hide menu route dynamically in runtime mode and refresh layout route tree in client v1', () => {
    const adminLayoutModel = engine.createModel<AdminLayoutModelV1>({
      uid: ADMIN_LAYOUT_MODEL_UID,
      use: AdminLayoutModelV1,
    });
    const model = engine.createModel<AdminLayoutMenuItemModel>({
      uid: 'legacy-menu-item-dynamic-hidden',
      use: AdminLayoutMenuItemModel,
      props: {
        route: createRoute(),
      },
    });

    const refreshBefore = adminLayoutModel.menuRouteRefreshVersion;

    model.setHidden(true);
    const runtimeRoute = model.toProLayoutRoute({
      designable: false,
      isMobile: false,
      t: (title) => title,
    });
    const designableRoute = model.toProLayoutRoute({
      designable: true,
      isMobile: false,
      t: (title) => title,
    });

    expect(runtimeRoute).toBeNull();
    expect(designableRoute?.hideInMenu).toBeFalsy();
    expect(adminLayoutModel.menuRouteRefreshVersion).toBe(refreshBefore + 1);
  });

  it('should open the first visible page in a nested menu group', () => {
    const layout = engine.createModel<AdminLayoutModelV1>({
      uid: ADMIN_LAYOUT_MODEL_UID,
      use: AdminLayoutModelV1,
    });
    const { group, flowPage } = NocoBaseDesktopRouteType;
    layout.syncMenuRoutes([
      {
        id: 1,
        type: group,
        children: [
          {
            id: 2,
            type: group,
            children: [
              { id: 3, type: flowPage, schemaUid: 'first' },
              { id: 4, type: flowPage, schemaUid: 'second' },
            ],
          },
        ],
      },
    ]);
    const nested = layout.subModels.menuItems[0].subModels.menuItems[0];
    const [firstPage, secondPage] = nested.subModels.menuItems;
    const options = { designable: false, isMobile: false, t: (title: string) => title };
    const topGroup = () => layout.toProLayoutRoute(options).children[0];

    firstPage.setHidden(true);
    expect(topGroup()).toMatchObject({
      redirect: '/admin/second',
      routes: [{ redirect: '/admin/second', routes: [{ path: '/admin/second' }] }],
    });
    secondPage.setHidden(true);
    expect(topGroup()).toMatchObject({ redirect: '/admin/1' });
    firstPage.setHidden(false);
    expect(topGroup().redirect).toBe('/admin/first');
  });

  it('should wait for the first nested page visibility before publishing a group link on refresh', async () => {
    const findOne = vi.fn(async ({ uid }) => ({
      uid,
      stepParams: { menuSettings: { linkageRules: { value: [{ enable: true }] } } },
    }));
    engine.setModelRepository({ findOne, save: vi.fn(), destroy: vi.fn(), move: vi.fn(), duplicate: vi.fn() });
    const layout = engine.createModel<AdminLayoutModelV1>({ uid: ADMIN_LAYOUT_MODEL_UID, use: AdminLayoutModelV1 });
    const { group, flowPage } = NocoBaseDesktopRouteType;
    layout.syncMenuRoutes([
      { id: 1, type: flowPage, schemaUid: 'sibling' },
      {
        id: 2,
        type: group,
        children: [
          {
            id: 3,
            type: group,
            children: [
              { id: 4, type: flowPage, schemaUid: 'hidden', options: { hasPersistedMenuInstanceFlow: true } },
              { id: 5, type: flowPage, schemaUid: 'visible' },
            ],
          },
        ],
      },
    ]);
    const first = layout.subModels.menuItems[1].subModels.menuItems[0].subModels.menuItems[0];
    let finishRule!: () => void;
    const rule = new Promise<void>((resolve) => {
      finishRule = resolve;
    });
    const rerender = vi.spyOn(first, 'rerender').mockImplementation(async () => {
      await rule;
      first.setHidden(true);
    });
    const publish = vi.fn();
    const stop = observeAdminMenuRoutes(
      () => layout.toProLayoutRoute({ designable: false, isMobile: false, t: (title) => title }),
      publish,
      false,
    );
    await waitFor(() => expect(rerender).toHaveBeenCalled());
    expect(publish).toHaveBeenCalledTimes(1);
    expect(publish.mock.calls[0][0].children.map((item) => item.redirect)).toEqual(['/admin/sibling']);
    finishRule();
    await waitFor(() => expect(publish).toHaveBeenCalledTimes(2));
    expect(publish.mock.calls[1][0].children[1]).toMatchObject({
      redirect: '/admin/visible',
      routes: [{ redirect: '/admin/visible', routes: [{ path: '/admin/visible' }] }],
    });
    stop();
  });

  it('should render hidden menu item with opacity and keep original title in config mode in client v1', () => {
    const model = engine.createModel<AdminLayoutMenuItemModel>({
      uid: 'legacy-menu-item-hidden-in-config',
      use: AdminLayoutMenuItemModel,
      props: {
        route: createRoute(),
      },
    });

    model.setProps({
      item: {
        name: 'Page 1',
        path: '/admin/page-1',
        _route: createRoute(),
        _model: model,
      },
      dom: React.createElement('span', null, 'Page 1'),
      options: { isMobile: false, collapsed: false },
      renderType: 'item',
    });

    const rendered = (model as any).renderHiddenInConfig();

    expect(rendered?.props?.style).toMatchObject({ opacity: 0.3 });
    expect(rendered?.props?.children?.props?.dom?.props?.children).toBe('Page 1');
  });

  it('should preserve persisted flow flag when updating menu options in client v1', async () => {
    const updateRoute = vi.fn().mockResolvedValue(undefined);
    engine.context.routeRepository.updateRoute = updateRoute;

    const model = engine.createModel<AdminLayoutMenuItemModel>({
      uid: 'legacy-link-edit',
      use: AdminLayoutMenuItemModel,
      props: {
        route: createRoute({
          type: NocoBaseDesktopRouteType.link,
          options: {
            hasPersistedMenuInstanceFlow: true,
            href: 'https://old.example.com',
          },
        }),
      },
    });

    const menuSettingsFlow = AdminLayoutMenuItemModel.globalFlowRegistry.getFlow('menuSettings');
    await menuSettingsFlow?.steps?.edit?.beforeParamsSave?.(
      { model } as any,
      {
        title: 'Docs',
        href: 'https://www.nocobase.com',
        params: [{ name: 'from', value: 'admin' }],
        openInNewWindow: true,
      },
      {},
    );

    expect(updateRoute).toHaveBeenCalledWith(1, {
      title: 'Docs',
      icon: undefined,
      options: {
        hasPersistedMenuInstanceFlow: true,
        href: 'https://www.nocobase.com',
        params: [{ name: 'from', value: 'admin' }],
        openInNewWindow: true,
      },
    });
  });

  it('should clear route persisted flag and destroy persisted model after deleting last flow in client v1', async () => {
    const saveModel = vi.spyOn(engine, 'saveModel').mockResolvedValue(undefined as any);
    const updateRoute = vi.fn().mockResolvedValue(undefined);
    const destroy = vi.fn().mockResolvedValue(true);

    engine.context.routeRepository.updateRoute = updateRoute;
    engine.setModelRepository({ destroy } as any);

    const model = engine.createModel<AdminLayoutMenuItemModel>({
      uid: 'legacy-menu-item-last-flow',
      use: AdminLayoutMenuItemModel,
      props: {
        route: createRoute({
          options: {
            hasPersistedMenuInstanceFlow: true,
          },
        }),
      },
      flowRegistry: {
        beforeRender: {
          title: 'Before render',
          steps: {},
        },
      },
    });

    model.flowRegistry.removeFlow('beforeRender');
    await model.saveStepParams();

    expect(saveModel).not.toHaveBeenCalled();
    expect(destroy).toHaveBeenCalledWith('legacy-menu-item-last-flow');
    expect(updateRoute).toHaveBeenCalledWith(1, {
      options: undefined,
    });
  });

  it('should lazy hydrate persisted flows when opening settings for unmarked menu in client v1', async () => {
    const findOne = vi.fn().mockResolvedValue({
      uid: 'legacy-menu-item-open-settings',
      stepParams: {
        beforeRender: {
          edit: {
            title: 'Persisted flow',
          },
        },
      },
      flowRegistry: {
        beforeRender: {
          title: 'Before render',
          steps: {},
        },
      },
    });
    const open = vi.spyOn(engine.flowSettings, 'open').mockResolvedValue(true as any);
    const rerenderSpy = vi.spyOn(AdminLayoutMenuItemModel.prototype, 'rerender').mockResolvedValue(undefined as any);

    engine.setModelRepository({ findOne } as any);

    const model = engine.createModel<AdminLayoutMenuItemModel>({
      uid: 'legacy-menu-item-open-settings',
      use: AdminLayoutMenuItemModel,
      props: {
        route: createRoute(),
      },
    });

    expect(findOne).not.toHaveBeenCalled();

    await model.openFlowSettings({
      flowKey: 'menuSettings',
      stepKey: 'edit',
    });

    expect(findOne).toHaveBeenCalledWith({ uid: 'legacy-menu-item-open-settings' });
    expect(open).toHaveBeenCalledWith(
      expect.objectContaining({
        model,
        flowKey: 'menuSettings',
        stepKey: 'edit',
      }),
    );
    expect(model.getFlow('beforeRender')).toBeDefined();
    expect(model.getStepParams('beforeRender', 'edit')).toMatchObject({
      title: 'Persisted flow',
    });
    expect(rerenderSpy).toHaveBeenCalledTimes(1);
  });

  it('should hydrate both matched group and child on current legacy branch in client v1', async () => {
    const child = {
      subModels: {},
      hydrateLegacyPersistedStateIfCurrentPath: vi.fn().mockResolvedValue(true),
    };
    const group = {
      subModels: {
        menuItems: [child],
      },
      hydrateLegacyPersistedStateIfCurrentPath: vi.fn().mockResolvedValue(true),
    };
    const sibling = {
      subModels: {},
      hydrateLegacyPersistedStateIfCurrentPath: vi.fn().mockResolvedValue(false),
    };

    await expect(
      hydrateLegacyActiveMenuPersistedStateForTest(
        [group, sibling] as unknown as AdminLayoutMenuItemModel[],
        '/admin/page-1',
      ),
    ).resolves.toBe(true);

    expect(child.hydrateLegacyPersistedStateIfCurrentPath).toHaveBeenCalledWith('/admin/page-1', undefined);
    expect(group.hydrateLegacyPersistedStateIfCurrentPath).toHaveBeenCalledWith('/admin/page-1', undefined);
    expect(sibling.hydrateLegacyPersistedStateIfCurrentPath).not.toHaveBeenCalled();
  });
});
