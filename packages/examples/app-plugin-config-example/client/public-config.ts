import type { ClientApplication } from '@nocobase/app-client';

declare module '@nocobase/app-client' {
  interface PublicAppConfig {
    example: {
      enabled?: boolean;
      pageSize?: number;
    };
  }
}

export interface ExamplePublicView {
  readonly enabled: boolean;
  readonly pageSize: number;
}

/**
 * Reads the server-published subset of `example` via `app.config.public.get()`.
 * Server-only secrets such as `apiSecret` and provider keys never reach the browser.
 */
export function readExamplePublic(
  app: Pick<ClientApplication, 'config'>,
): ExamplePublicView {
  return {
    enabled: app.config.public.get('example.enabled', true),
    pageSize: app.config.public.get('example.pageSize', 20),
  };
}
