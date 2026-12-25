import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  authenticationToken,
  authenticatorAdministrationToken,
  requestText,
  SignInEntriesMetaSchema,
  SignInEntrySchema,
} from '@nocobase/app-plugin-authentication/server/route-kit';
import {
  cliRoute,
  defineApiRoutes,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

const authenticationListSignIn: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    // The authenticators are compiled with Better Auth, which the first request would otherwise find missing.
    container.resolve(authenticationToken);
    const authenticators = container.resolve(authenticatorAdministrationToken);
    return new Hono().get(
      '/authentication/signIn',
      describeRoute({
        ...cliRoute(false),
        operationId: 'authenticationListSignIn',
        security: [],
        summary: 'List the entries of the sign-in page',
        description:
          'Lists the authenticators people can sign in with now, besides a password, with their names in the request language and the public values the sign-in page needs. Reads memory only, and never tells about an authenticator that is off or broken.',
        tags: ['Authentication'],
        responses: {
          200: listResponse(SignInEntrySchema, SignInEntriesMetaSchema),
        },
      }),
      (context) => {
        const entries = authenticators.signIn(requestText(context));
        return context.json({ data: entries, meta: { total: entries.length } });
      },
    );
  });

export default authenticationListSignIn;
