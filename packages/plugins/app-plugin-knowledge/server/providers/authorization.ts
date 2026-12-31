import {
  authorizationToken,
  type AppAuthorization,
} from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

import { ServiceProvider } from '@nocobase/service-provider';

import { knowledgeIndexingToken } from '../tokens.js';

import {
  ACCESS_NAMESPACE,
  BUSINESS_ACTIONS,
  BUSINESS_KEYS,
  BUSINESS_SECTION,
  accessText,
  actionText,
  businessText,
  levelActionsOf,
  type Business,
} from '../../shared/access.js';

/** Editing changes what everyone reads; managing also changes who may read it. */
const RISKS: Readonly<Partial<Record<string, 'sensitive' | 'high'>>> = {
  edit: 'sensitive',
  manage: 'high',
};

export function registerBusinesses(authz: AppAuthorization): void {
  authz.ui.sections.add({
    name: BUSINESS_SECTION,
    title: accessText('businessSection'),
    parent: 'business',
  });
  for (const business of Object.keys(BUSINESS_ACTIONS) as Business[]) {
    const resource = authz.resources.define({
      id: business,
      title: businessText(business, 'title'),
      description: businessText(business, 'description'),
      usedOn: ['knowledge'],
      legacyAliases: [{ type: 'kb', id: business }],
      actions: Object.fromEntries(
        BUSINESS_KEYS.filter((entry) => entry.business === business).flatMap(
          ({ key, action }) =>
            levelActionsOf(key).map(({ level, name }) => [
              name,
              {
                title: actionText(key, level),
                description: actionText(
                  key,
                  level === 'all' ? 'allDescription' : 'description',
                ),
                ...(RISKS[action] ? { risk: RISKS[action] } : {}),
                ...(name === 'read.related' ? { agentDefault: true } : {}),
              },
            ]),
        ),
      ),
    });
    authz.ui.place(resource, { section: BUSINESS_SECTION });
  }
}

/** Index maintenance has no standalone settings page. */
export function registerSettings(authz: AppAuthorization): void {
  const id = 'kb.indexing';
  authz.resources.define({
    id,
    surface: 'settings',
    title: accessText('settings.indexing.title'),
    legacyAliases: [
      {
        type: 'settings',
        id,
        actions: { read: 'read', configure: 'manage', rebuild: 'rebuild' },
      },
    ],
    actions: {
      read: { title: accessText('settings.indexing.read') },
      manage: {
        title: accessText('settings.indexing.configure'),
        risk: 'sensitive',
      },
      rebuild: { title: accessText('settings.indexing.rebuild') },
    },
  });
}
export class KnowledgeAuthorizationProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = `${ACCESS_NAMESPACE}/authorization`;

  public override boot(): Promise<void> {
    const { container } = this.app;
    if (container.has(authorizationToken)) {
      const authorization = container.resolve(authorizationToken);
      registerBusinesses(authorization);
      // The indexing provider registers its service only when indexing is on; every provider registers before any boots.
      if (container.has(knowledgeIndexingToken))
        registerSettings(authorization);
    }
    return Promise.resolve();
  }
}
