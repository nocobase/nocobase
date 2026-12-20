import { userScopeServiceToken } from '@nocobase/app-plugin-users/server/tokens';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import { databaseManagerToken } from '@nocobase/db';

import { USER_COLLECTION } from '../../shared/names.js';
import {
  approvalActionsToken,
  approvalExtensionsToken,
  approvalFunctionsToken,
  approvalNoticeExtensionsToken,
  approvalsConfigToken,
} from '../tokens.js';
import type { ApprovalCheckContext } from './check.js';

export async function loadCheckContext(
  app: AppPluginApplication,
): Promise<ApprovalCheckContext> {
  const { container } = app;
  const database = container.resolve(databaseManagerToken);
  const relationDatabase = database.connection();
  const users = await relationDatabase.collections.get(USER_COLLECTION);
  const roles = container.has(authorizationToken)
    ? new Set(
        (await container.resolve(authorizationToken).permissionSets.list()).map(
          (set) => set.key,
        ),
      )
    : undefined;
  const defaultLocale = app.config.get<{ readonly defaultLocale?: string }>(
    'i18n',
  )?.defaultLocale;
  const config = container.resolve(approvalsConfigToken);
  const extensions = container.has(approvalExtensionsToken)
    ? container.resolve(approvalExtensionsToken).checks()
    : [];
  return {
    ...(extensions.length ? { extensions } : {}),
    actionExtensions: container.has(approvalActionsToken)
      ? container.resolve(approvalActionsToken).options()
      : [],
    noticeExtensions: container.has(approvalNoticeExtensionsToken)
      ? container.resolve(approvalNoticeExtensionsToken).list()
      : [],
    ...(container.has(approvalFunctionsToken)
      ? { functions: container.resolve(approvalFunctionsToken).list() }
      : {}),
    ...(container.has(userScopeServiceToken)
      ? { userScopes: container.resolve(userScopeServiceToken) }
      : {}),
    hookDatabase: database,
    relationDatabase,
    ...(defaultLocale ? { defaultLocale } : {}),
    ...(config.env.file === undefined ? {} : { envFile: config.env.file }),
    ...(users?.fields
      ? {
          applicantFields: new Map([
            ['nickname', 'string'],
            ...users.fields.map(
              (field) => [field.name, field.type] as [string, string],
            ),
          ]),
        }
      : {}),
    ...(roles ? { roles } : {}),
  };
}
