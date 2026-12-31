import { describe, expect, it } from 'vitest';

import {
  documentsInFolder,
  findFolder,
} from '../../client/pages/library/data.js';
import routes, { settingsRoutes } from '../../client/routes.js';

describe('client routes', () => {
  // Loading a page module transforms its whole import graph on first use, which can outlast the default 5 s timeout
  // when a release runner runs every package's tests at once.
  it('defines the App Route through one Client entry', async () => {
    expect(routes.parent).toBe('app');
    const [appRoute] = routes.routes;

    expect(appRoute).toMatchObject({
      name: 'index',
      path: '/routes-example',
      auth: 'required',
      authz: { resource: { type: 'page', id: 'index' }, action: 'access' },
      componentLoader: expect.any(Function),
    });
    await expect(appRoute?.componentLoader?.()).resolves.toHaveProperty(
      'default',
    );
  }, 30_000);

  it('declares the request desk with its own sidebar', async () => {
    const workspace = routes.routes.find((route) => route.name === 'workspace');
    expect(workspace).toMatchObject({
      path: '/routes-workspace',
      authz: { resource: { type: 'page', id: 'workspace' }, action: 'access' },
      sidebar: {
        primaryAction: { routeId: 'workspace-new' },
        footerItems: [{ routeId: 'exampleSettings', icon: expect.anything() }],
      },
    });
    const names = (workspace?.children ?? []).flatMap((child) => [
      child.name,
      ...(child.children ?? []).map((grandchild) => grandchild.name),
    ]);
    expect(names).toEqual([
      'workspace-requests',
      'workspace-inbox',
      'workspace-mine',
      'workspace-done',
      'workspace-new',
      'workspace-request',
    ]);
    await expect(workspace?.componentLoader?.()).resolves.toHaveProperty(
      'default',
    );
  }, 30_000);

  it('declares the document library with its own sidebar content, loaded only on demand', async () => {
    const library = routes.routes.find((route) => route.name === 'library');
    expect(library).toMatchObject({
      path: '/routes-library',
      authz: { resource: { type: 'page', id: 'library' }, action: 'access' },
      sidebar: {
        primaryAction: { routeId: 'library-new' },
        footerItems: [{ routeId: 'exampleSettings', icon: expect.anything() }],
        contentLoader: expect.any(Function),
      },
    });
    const sidebar =
      library && 'sidebar' in library ? library.sidebar : undefined;
    const content =
      typeof sidebar === 'object' ? await sidebar.contentLoader?.() : undefined;
    expect(content?.default).toEqual(expect.any(Function));
    expect((library?.children ?? []).map((child) => child.name)).toEqual([
      'library-new',
      'library-folder',
      'library-label',
    ]);
  }, 30_000);
});

describe('document library data', () => {
  it('finds nested and leaf folders and counts the documents below a folder', () => {
    expect(findFolder('contracts')?.id).toBe('contracts');
    expect(findFolder('mobile')?.id).toBe('mobile');
    expect(findFolder('missing')).toBeUndefined();
    expect(documentsInFolder(findFolder('projects')!)).toHaveLength(3);
  });
});

describe('client settings routes', () => {
  it('contributes a settings page to the System category', async () => {
    expect(settingsRoutes.parent).toBe('systemSettings');
    const [page] = settingsRoutes.routes;
    expect(page).toMatchObject({
      parent: 'system',
      name: 'exampleSettings',
      path: '/routes-example',
      navigation: { title: 'settingsTitle' },
    });
    expect(page?.authz).toEqual({
      resource: { type: 'page', id: 'settings.routesExample' },
      action: 'access',
    });
    await expect(page?.componentLoader?.()).resolves.toHaveProperty('default');
  }, 30_000);
});
