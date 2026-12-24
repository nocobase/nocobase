import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { describeAudit } from '@nocobase/audit';
import { Hono } from 'hono';
import {
  apiErrorHandler,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';

import {
  agentsGuards,
  cliAccessRoutes,
  errorHandler,
  personOrRunSecurity,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { cliAccessServiceToken } from '@nocobase/app-plugin-agents/server/tokens';

const {
  CliSettingsInput,
  CliSettingsUpdateSchema,
  cliBinNotEditableError,
  cliChangesOf,
  cliSettingsView,
  tags,
} = cliAccessRoutes;

/** PATCH /api/agents/cli/settings. */
const agentsUpdateCliSettings: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const { container } = app;
    const cliAccess = container.resolve(cliAccessServiceToken);
    const config = app.config as cliAccessRoutes.CliConfigAccess;

    return new Hono()
      .onError(async (error, context) => {
        const translated = await config.toApiError?.(error);
        return translated
          ? apiErrorHandler(translated, context)
          : errorHandler(error, context);
      })
      .patch(
        '/agents/cli/settings',
        agentsGuards(container).settings('agents.cliAccess', 'manage'),
        describeRoute({
          security: personOrRunSecurity,
          tags,
          summary: 'Change the CLI access settings',
          operationId: 'agentsUpdateCliSettings',
          ...cliRoute({
            action: 'agents.cliAccess/manage',
            command: 'cli settings update',
          }),
          description:
            'Stores the given CLI access fields and leaves the others as they are; changes apply at once on every instance. `excludedModules` lists the modules switched off, business and system alike; every other module is open. Needs `agents.cliAccess` manage.',
          responses: {
            200: dataResponse(CliSettingsUpdateSchema),
            400: apiErrorResponse(
              400,
              'A value is not valid (`CONFIG_INVALID`, `CLI_BIN_NOT_EDITABLE`), a setting cannot be changed here (`CONFIG_PATH_NOT_WRITABLE`) or the application has no configuration store (`CONFIG_STORE_DISABLED`).',
            ),
            409: apiErrorResponse(
              409,
              'Someone else changed the configuration first (`CONFIG_REVISION_CONFLICT`).',
            ),
            ...apiErrorResponses,
          },
        }),
        // The configuration store records who changed what.
        describeAudit(false),
        apiValidator('json', CliSettingsInput),
        async (context) => {
          const { revision, ...change } = context.req.valid('json');
          if (change.bin !== undefined) {
            const trimmedBin = change.bin.trim();
            const brand = cliAccess.brand();
            const artifact = await cliAccess.artifactInfo();
            if (
              !artifact.binEditable &&
              trimmedBin !== '' &&
              trimmedBin !== brand.defaultBin
            ) {
              throw cliBinNotEditableError();
            }
          }
          const changes = cliChangesOf(change);
          const { takesEffect, hint } =
            changes.length === 0
              ? { takesEffect: 'now' as const, hint: 'Nothing changed.' }
              : await config.update(changes, {
                  expectedRevision: revision ?? config.revisions().store,
                  actor: context.get('caller').userId,
                });
          return context.json({
            data: {
              settings: await cliSettingsView(
                cliAccess,
                config,
                app.publicBasePath,
                true,
              ),
              takesEffect,
              ...(hint ? { hint } : {}),
            },
          });
        },
      );
  });

export default agentsUpdateCliSettings;
