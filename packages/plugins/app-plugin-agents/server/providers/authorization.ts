import {
  authorizationToken,
  type AppAuthorization,
} from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

import { ServiceProvider } from '@nocobase/service-provider';

import {
  ACCESS_NAMESPACE,
  SETTINGS_PAGES,
  BUSINESS_ACTIONS,
  BUSINESS_KEYS,
  ACTION_RISKS,
  SETTINGS_ACTIONS,
  accessText,
  actionText,
  businessText,
  levelActionsOf,
  type Business,
} from '../../shared/access.js';

const riskOf = (key: string) =>
  ACTION_RISKS[key] ? { risk: ACTION_RISKS[key] } : {};

export function registerSettings(authz: AppAuthorization): void {
  for (const [item, actions] of Object.entries(SETTINGS_ACTIONS)) {
    const id = item as keyof typeof SETTINGS_PAGES;
    authz.resources.define({
      id,
      surface: 'settings',
      usedOn: [SETTINGS_PAGES[id]],
      title: accessText('settings.' + id),
      legacyAliases: [{ type: 'settings', id }],
      actions: Object.fromEntries(
        actions.map((name) => [
          name,
          {
            title: accessText(
              id === 'agents.mcp'
                ? 'mcpSettings.' + name
                : id === 'agents.cliAccess'
                  ? 'cliSettings.' + name
                  : 'actions.' + name,
            ),
            ...riskOf(`${id}/${name}`),
          },
        ]),
      ),
    });
  }
}

export function registerBusinesses(authz: AppAuthorization): void {
  for (const business of Object.keys(BUSINESS_ACTIONS) as Business[]) {
    authz.resources.define({
      id: business,
      ...(business === 'agents.workspace'
        ? {
            usedOn: ['settings.skills'],
            legacyAliases: [{ type: 'agents', id: 'agents.agents' }],
          }
        : {}),
      ...(business === 'agents.mcpClient'
        ? {
            legacyAliases: [
              { type: 'settings', id: 'agents.mcp', actions: { use: 'use' } },
            ],
          }
        : {}),
      title: businessText(business, 'title'),
      description: businessText(business, 'description'),
      actions: Object.fromEntries(
        BUSINESS_KEYS.filter((entry) => entry.business === business).flatMap(
          ({ key }) =>
            levelActionsOf(key).map(({ level, name }) => [
              name,
              {
                title: actionText(key, level),
                description: actionText(
                  key,
                  level === 'related' ? 'relatedDescription' : 'description',
                ),
                ...riskOf(`${business}/${name}`),
              },
            ]),
        ),
      ),
    });
  }
}

export class AgentsAuthorizationProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = `${ACCESS_NAMESPACE}/authorization`;

  public override boot(): Promise<void> {
    const authz = this.app.container.resolve(authorizationToken);
    registerSettings(authz);
    registerBusinesses(authz);
    return Promise.resolve();
  }
}
