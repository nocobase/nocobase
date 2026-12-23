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
  distributionOpenapi,
  errorHandler,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';

/** GET /api/agents/cli/info. */
const agentsGetCliInfo: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => {
    const services = app.container.resolve(agentsToken);
    const { personOrScopedKey } = agentsGuards(app.container);
    return new Hono()
      .onError(errorHandler)
      .get(
        '/agents/cli/info',
        personOrScopedKey,
        describeRoute(distributionOpenapi.cliInfo),
        async (context) => {
          const caller = context.get('caller');
          const [allowed, canManageAgents, canManageRunners] =
            await Promise.all([
              canUseAppCli(caller),
              caller.can('agents.agents', 'manage'),
              caller.can('agents.runners', 'manage'),
            ]);
          const canManage = canManageAgents || canManageRunners;
          const { bin, displayName, envPrefix, hasSkills } = services.cliBrand;
          const product = services.cli.name;
          let available = false;
          let source: 'tarball' | 'npm' | null = null;
          let version: string | null = null;
          if (allowed || canManage) {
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
          return context.json(
            {
              data: {
                allowed,
                available,
                source,
                bin,
                displayName,
                envPrefix: envPrefix ?? null,
                version,
                hasSkills,
                canManage,
              },
            },
            200,
            { 'cache-control': 'no-store' },
          );
        },
      );
  });

export default agentsGetCliInfo;
