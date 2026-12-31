import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  agentsGuards,
  canUseAppCli,
  cliAccessRoutes,
  distributionOpenapi,
  errorHandler,
} from '@nocobase/app-plugin-agents/server/route-kit';
import {
  agentsToken,
  cliAccessServiceToken,
} from '@nocobase/app-plugin-agents/server/tokens';

/** GET /api/agents/cli/info. */
const agentsGetCliInfo: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const services = app.container.resolve(agentsToken);
    const cliAccess = app.container.has(cliAccessServiceToken)
      ? app.container.resolve(cliAccessServiceToken)
      : undefined;
    const { personOrScopedKey } = agentsGuards(app.container);
    return new Hono()
      .onError(errorHandler)
      .get(
        '/agents/cli/info',
        personOrScopedKey,
        describeRoute(distributionOpenapi.cliInfo),
        async (context) => {
          const caller = context.get('caller');
          const [
            allowed,
            canManageCliAccess,
            canManageAgents,
            canManageRunners,
          ] = await Promise.all([
            canUseAppCli(caller),
            caller.can('agents.cliAccess', 'manage'),
            caller.can('agents.agents', 'manage'),
            caller.can('agents.runners', 'manage'),
          ]);
          const storeEnabled =
            (app.config as Partial<cliAccessRoutes.CliConfigAccess>).status?.()
              .store.name !== 'none';
          const canManageAccess = storeEnabled && canManageCliAccess;
          const canManage =
            canManageCliAccess || canManageAgents || canManageRunners;
          const settings = cliAccess?.settings() ?? {
            enabled: true,
            readOnly: false,
            excludedModules: [],
          };
          const brand = cliAccess?.brand();
          const bin = brand?.bin ?? services.cliBrand.bin;
          const displayName =
            brand?.displayName ?? services.cliBrand.displayName;
          const envPrefix = brand?.envPrefix ?? services.cliBrand.envPrefix;
          const hasSkills = brand?.hasSkills ?? services.cliBrand.hasSkills;
          let available = false;
          let source: 'tarball' | 'npm' | null = null;
          let version: string | null = null;
          if (allowed || canManage) {
            if (cliAccess) {
              const artifact = await cliAccess.artifactInfo();
              available = artifact.available;
              source = artifact.source;
              version = artifact.version;
            } else {
              const product = services.cli.name;
              const manifest = await services.dist.manifest();
              const tarball = manifest.products[product];
              if (tarball) {
                available = true;
                source = 'tarball';
                version = tarball.version;
              } else {
                const npm = await services.dist.npmPackage(product);
                if (npm) {
                  available = true;
                  source = 'npm';
                  version = npm.version;
                }
              }
            }
          }
          return context.json(
            {
              data: {
                enabled: settings.enabled,
                readOnly: settings.readOnly,
                allowed,
                available,
                source,
                bin,
                displayName,
                envPrefix: envPrefix ?? null,
                version,
                hasSkills,
                canManage,
                canManageAccess,
              },
            },
            200,
            { 'cache-control': 'no-store' },
          );
        },
      );
  });

export default agentsGetCliInfo;
