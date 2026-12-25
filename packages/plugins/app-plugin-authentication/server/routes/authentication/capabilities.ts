import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  authenticationToken,
  PasswordResetCapabilitySchema,
} from '@nocobase/app-plugin-authentication/server/route-kit';
import {
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

const authenticationGetCapabilities: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const auth = container.resolve(authenticationToken);

    return new Hono().get(
      '/authentication/capabilities',
      describeRoute({
        ...cliRoute(false),
        operationId: 'authenticationGetCapabilities',
        security: [],
        summary: 'Read public authentication capabilities',
        description:
          'Returns whether people can sign in with a password, and whether password reset by email is configured.',
        tags: ['Authentication'],
        responses: {
          200: dataResponse(
            PasswordResetCapabilitySchema,
            'Public authentication capabilities.',
          ),
        },
      }),
      (context) =>
        context.json({
          data: {
            passwordResetAvailable: auth.passwordResetAvailable(),
            passwordSignInAvailable: auth.passwordSignInAvailable(),
          },
        }),
    );
  });

export default authenticationGetCapabilities;
