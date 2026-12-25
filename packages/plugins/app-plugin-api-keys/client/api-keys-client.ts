import type { ApiKey } from '@better-auth/api-key';
import type { apiKeyClient } from '@better-auth/api-key/client';
// Loads the module the declaration below augments: TypeScript only augments a module that is part of the program.
import type {} from '@nocobase/app-plugin-authentication/client';

/**
 * Better Auth's API Key client plugin, which adds `authClient.apiKey.*`. This package's client plugin adds it to the
 * application's authentication client by itself; an application that lists it in `plugins` in `client/config/auth.ts`
 * keeps its own.
 */
export { apiKeyClient } from '@better-auth/api-key/client';

// Tells the authentication client's type that this plugin is registered.
declare module '@nocobase/app-plugin-authentication/client' {
  interface AuthClientPluginRegistry {
    'api-key': ReturnType<typeof apiKeyClient>;
  }
}

/**
 * A key as the list endpoint returns it: Better Auth's own model, minus the
 * hash the endpoint strips before responding.
 */
export type ApiKeySummary = Omit<ApiKey, 'key'>;
