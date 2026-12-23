import {
  resolveAppClientContributions,
  type AppClientRegisteredRoute,
} from '@nocobase/app-client/plugins';
import { describe, expect, it } from 'vitest';

import agents from '../../client/plugin.js';

const resolve = (registration: ReturnType<typeof agents>) =>
  resolveAppClientContributions([
    {
      packageName: registration.packageName,
      source: 'plugin',
      routes: registration.routes,
    },
  ]).routes;

const pages = (
  routes: readonly AppClientRegisteredRoute[],
): AppClientRegisteredRoute[] =>
  routes.flatMap((route) => [
    ...(route.componentLoader ? [route] : []),
    ...pages(route.children ?? []),
  ]);

describe('what registering the plugin brings', () => {
  it('mounts seven pages under System settings › AI, MCP and CLI access between Skills and Usage, each behind reading its settings item', () => {
    const routes = resolve(agents());
    const ai = routes.find((route) => route.name === 'systemSettings.ai');
    expect(ai).toBeDefined();
    // MCP access has no category of its own any more: the AI submenu holds it.
    expect(routes.some((route) => route.name === 'systemSettings.mcp')).toBe(
      false,
    );
    const mounted = pages(ai!.children ?? []).filter(
      (route) => route.navigation,
    );
    expect(
      mounted.map((route) => [
        route.path,
        route.navigation?.title,
        route.authz,
      ]),
    ).toEqual(
      [
        ['/settings/agents', 'agents.title', 'settings.agents'],
        ['/settings/models', 'models.title', 'settings.models'],
        ['/settings/runtimes', 'runtimes.title', 'settings.runtimes'],
        ['/settings/skills', 'skills.title', 'settings.skills'],
        ['/settings/mcp', 'mcp.menu', 'settings.mcp'],
        ['/settings/cli', 'cliSettings.menu', 'settings.cli'],
        ['/settings/usage', 'usage.title', 'settings.usage'],
      ].map(([path, title, id]) => [
        path,
        title,
        { resource: { type: 'page', id }, action: 'access' },
      ]),
    );
    expect(
      mounted.find((route) => route.path === '/settings/mcp')?.breadcrumb
        ?.title,
    ).toBe('mcp.title');
    expect(
      mounted.find((route) => route.path === '/settings/cli')?.breadcrumb
        ?.title,
    ).toBe('cliSettings.title');
  });

  it('adds Personal settings › Preferences › Agent and the conversation page, for anyone signed in', () => {
    const names = pages(resolve(agents({ chatRoutes: false }))).map(
      (page) => page.name,
    );
    expect(names).not.toContain('agentChat');
    expect(names).not.toContain('agentConversations');
    const routes = pages(resolve(agents()));
    const conversations = routes.find(
      (route) => route.name === 'agentConversations',
    );
    expect(conversations).toMatchObject({
      path: '/chat',
      auth: 'required',
      authz: 'skip',
    });
    expect(conversations?.navigation).toMatchObject({
      title: 'myConversations',
      visibility: 'optional',
    });
    expect(conversations?.navigation?.icon).toBeDefined();
    const personal = routes.find((route) => route.name === 'agentPreferences');
    expect(personal).toMatchObject({ path: '/me/agent', auth: 'required' });
    expect(personal?.authz).toBe('skip');
    expect(routes.find((route) => route.name === 'agentChat')).toMatchObject({
      path: '/chat/:conversationId',
      auth: 'required',
      authz: 'skip',
    });
    expect(
      pages(resolve(agents({ chatPath: 'assistant/' }))).find(
        (route) => route.name === 'agentChat',
      )?.path,
    ).toBe('/assistant/:conversationId');
  });

  it('puts ✦ in the header with its badge, and the panel beside the content, as the options say', () => {
    const plain = agents();
    expect(plain.headerActions).toMatchObject([{ name: 'agent', order: 900 }]);
    expect(typeof plain.headerActions[0]?.badge).toBe('function');
    expect(plain.layoutExtensions).toHaveLength(1);
    expect(plain.layoutExtensions[0]).toMatchObject({ name: 'agents' });
    expect(plain.layoutExtensions[0]?.aside).toBeTypeOf('function');

    expect(agents({ headerAction: false }).headerActions).toEqual([]);
    // Without the plugin's panel the provider stays, for an application's own copy of the panel.
    const copied = agents({ headerAction: false, panel: false });
    expect(copied.layoutExtensions[0]?.provider).toBeTypeOf('function');
    expect(copied.layoutExtensions[0]?.aside).toBeUndefined();
    expect(() => agents({ chatPath: '/' })).toThrow(/chatPath/u);
  });

  it('carries the extension points on the registration factory', () => {
    expect(agents.toolRenderers.add).toBeTypeOf('function');
    expect(agents.slots.composerActions.add).toBeTypeOf('function');
    expect(agents.components.replace).toBeTypeOf('function');
    expect(agents.preferenceSections.add).toBeTypeOf('function');
  });
});
