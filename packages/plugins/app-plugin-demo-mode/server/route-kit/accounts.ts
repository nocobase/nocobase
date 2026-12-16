import { authorizationToken } from '@nocobase/app-plugin-authorization';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { databaseManagerToken } from '@nocobase/db';
import { DemoAccountSignIn } from '../accounts.js';
import { resolveDemoModeSettings } from '../config.js';
import { demoDataToken, demoModeServiceToken } from '../tokens.js';
/** Reusable tags for this plugin's API routes. */
export const tags: string[] = ['DemoMode'];
/** Resolve quick sign-in and its demo settings. */
export function createAccountSignIn(
  app: AppPluginApplication,
): DemoAccountSignIn {
  const { container } = app;
  const auth = container.resolve(authenticationToken);
  const settings = resolveDemoModeSettings(app.config);
  return new DemoAccountSignIn({
    auth,
    database: container.resolve(databaseManagerToken),
    authorization: () =>
      container.has(authorizationToken)
        ? container.resolve(authorizationToken)
        : undefined,
    enabled: () =>
      settings.quickSignIn && container.resolve(demoModeServiceToken).enabled,
    accounts: async () => {
      const status = await container.resolve(demoDataToken).status();
      return status.accounts;
    },
  });
}
/** Reusable DemoSignInAccountSchema for this plugin's API routes. */
export { DemoSignInAccountSchema } from '../routes/schemas.js';

/** Reusable DemoDefaultSignInSchema for this plugin's API routes. */
export { DemoDefaultSignInSchema } from '../routes/schemas.js';

/** Reusable UsernameParam for this plugin's API routes. */
export { UsernameParam } from '../routes/schemas.js';
