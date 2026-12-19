import type { ReactElement } from 'react';
import { beforeEach } from 'vitest';
import { renderWithApp } from '@nocobase/app-testing/client';
import {
  AuthenticationProvider,
  authenticationClientToken,
  type AuthClient,
} from '@nocobase/app-plugin-authentication/client';

// Presentation tests keep their existing API doubles; native authentication is exercised separately against the server.
beforeEach(() => window.sessionStorage.clear());
/**
 * Renders `ui` signed in. The Users page also reads the pending invitations: unless `answerInvitations` is set, that
 * read is answered with none here, so a test's own API double only answers what the test is about.
 */
export function renderSettingsClient(
  ui: ReactElement,
  {
    answerInvitations = false,
    ...options
  }: Parameters<typeof renderWithApp>[1] & {
    readonly answerInvitations?: boolean;
  } = {},
): ReturnType<typeof renderWithApp> {
  const { fetch } = options;
  return renderWithApp(<AuthenticationProvider>{ui}</AuthenticationProvider>, {
    ...options,
    ...(fetch && !answerInvitations
      ? {
          fetch: (request: Request) =>
            request.method === 'GET' &&
            new URL(request.url).pathname.endsWith('/api/users/invitations')
              ? Response.json({ data: [], meta: { total: 0 } })
              : fetch(request),
        }
      : {}),
    services: (app) => {
      options.services?.(app);
      app.container.instance(authenticationClientToken, {
        getSession: async () => ({
          data: {
            user: { id: 'settings-test-user' },
            session: { id: 'settings-test-session' },
          },
          error: null,
        }),
      } as unknown as AuthClient);
    },
  });
}
