/**
 * The permissions about API keys a role grants, as settings items of the authorization plugin: `personalApiKeys`
 * `create` lets a person create keys of their own; `apiKeys` `read` lists system keys and
 * `manage` manages system keys there. Issuing a key is high risk: a key or an agent manages keys only when it was given
 * the action by name, and never issues one that reaches further than itself.
 */
import type { AppAuthorization } from '@nocobase/app-plugin-authorization';

import {
  API_KEYS_SETTINGS,
  PERSONAL_API_KEYS_SETTINGS,
} from './scoped-keys.js';

const NAMESPACE = '@nocobase/app-plugin-api-keys';
const text = (key: string) => ({ key, ns: NAMESPACE });

export function registerApiKeySettings(authz: AppAuthorization): void {
  authz.resources.define({
    id: API_KEYS_SETTINGS,
    surface: 'settings',
    usedOn: ['settings.apiKeys'],
    legacyAliases: [{ type: 'settings', id: API_KEYS_SETTINGS }],
    title: text('permissions.apiKeys'),
    actions: {
      read: {
        title: text('permissions.read'),
        description: text('permissions.readDescription'),
        defaultFor: ['settings.apiKeys'],
      },
      manage: {
        title: text('permissions.manage'),
        description: text('permissions.manageDescription'),
        risk: 'high',
        requires: ['read'],
      },
    },
  });
  authz.resources.define({
    id: PERSONAL_API_KEYS_SETTINGS,
    surface: 'settings',
    usedOn: [{ page: 'settings.apiKeys', linkPage: false }],
    legacyAliases: [{ type: 'settings', id: PERSONAL_API_KEYS_SETTINGS }],
    title: text('permissions.personalApiKeys'),
    actions: {
      create: {
        title: text('permissions.create'),
        description: text('permissions.createDescription'),
        risk: 'high',
      },
    },
  });
}
