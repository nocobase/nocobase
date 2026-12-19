/**
 * The permissions about API keys a role grants, as settings items of the authorization plugin: `personalApiKeys`
 * `create` lets a person create keys of their own; `apiKeys` `read` lists system keys and
 * `manage` manages system keys there. No key may hold any of them: keys never manage keys.
 */
import type { AppAuthorization } from '@nocobase/app-plugin-authorization';

import {
  API_KEYS_SETTINGS,
  PERSONAL_API_KEYS_SETTINGS,
} from './scoped-keys.js';

const NAMESPACE = '@nocobase/app-plugin-api-keys';
const text = (key: string) => ({ key, ns: NAMESPACE });
const humanOnly = text('permissions.humanOnly');

export function registerApiKeySettings(authz: AppAuthorization): void {
  authz.resources.define({
    id: API_KEYS_SETTINGS,
    surface: 'settings',
    usedOn: ['settings.apiKeys'],
    legacyAliases: [{ type: 'settings', id: API_KEYS_SETTINGS }],
    title: text('permissions.apiKeys'),
    humanOnly,
    actions: {
      read: {
        title: text('permissions.read'),
        defaultFor: ['settings.apiKeys'],
      },
      manage: {
        title: text('permissions.manage'),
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
    humanOnly,
    actions: { create: { title: text('permissions.create') } },
  });
}
