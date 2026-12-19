import { authenticationToken } from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import {
  configItemActions,
  matchesConfigPath,
  type AppConfigAccessor,
  type ConfigManifest,
} from '@nocobase/app-server/config';
import { i18nToken } from '@nocobase/app-server/i18n';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  ApiError,
  apiErrorHandler,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { describeAudit } from '@nocobase/audit';
import type { ConfigChange } from '@nocobase/config';
import { Hono, type MiddlewareHandler } from 'hono';

import { appearanceAccess } from '../../shared/access.js';
import {
  APPEARANCE_FIELDS,
  isAppearanceSetting,
  type AppearanceField,
} from '../../shared/settings.js';

import { appearanceDisk } from './assets.js';
import {
  AppearanceInput,
  ConfigAppearanceSchema,
  ConfigAppearanceUpdateSchema,
  type ConfigAppearanceView,
} from './schemas.js';

const FIELD_PATHS: readonly string[] = Object.values(APPEARANCE_FIELDS);

/**
 * Whether the application lets a configuration path change at runtime, whatever value it holds now: the section's
 * declared writable paths, less its read-only ones. An edition that does not offer a setting does not declare it.
 */
function declaresWritable(manifest: ConfigManifest, path: string): boolean {
  const [section = '', ...rest] = path.split('.');
  const rules = manifest.sections[section];
  const relative = rest.join('.');
  return (
    rules !== undefined &&
    rules.writable.some((pattern) => matchesConfigPath(pattern, relative)) &&
    !rules.readonly.some((pattern) => matchesConfigPath(pattern, relative))
  );
}

/**
 * The page offers a field the application declares writable, and a parent config.yml sets as one value only when the
 * application declares one of its fields, which that value then hides.
 */
function offeredOnPage(manifest: ConfigManifest, path: string): boolean {
  if (!isAppearanceSetting(path)) return false;
  return FIELD_PATHS.includes(path)
    ? declaresWritable(manifest, path)
    : FIELD_PATHS.some(
        (field) =>
          field.startsWith(`${path}.`) && declaresWritable(manifest, field),
      );
}

const tags = ['Config'];

type Config = AppConfigAccessor &
  Required<
    Pick<
      AppConfigAccessor,
      'items' | 'manifest' | 'revisions' | 'status' | 'update'
    >
  >;

const allow =
  (action: 'read' | 'manage'): MiddlewareHandler<AuthorizationEnv> =>
  async (context, next) => {
    await context.get('authz').require(appearanceAccess(action));
    await next();
  };

/**
 * `/api/config/appearance`: what System settings › Application & appearance › Interface and appearance reads and
 * changes. It accepts its own fields only, so it cannot write another setting.
 */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const { container } = app;
    if (
      !container.has(authenticationToken) ||
      !container.has(authorizationToken)
    )
      return new Hono();
    const config = app.config as Config;
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);

    /** The settings as the caller may use them: without `manage`, or with the store off, no change is offered. */
    const read = (canManage: boolean): ConfigAppearanceView => {
      const storeEnabled = config.status().store.name !== 'none';
      const manifest = config.manifest();
      return {
        revision: config.revisions().store,
        storeEnabled,
        canManage,
        uploadsEnabled: appearanceDisk(container) !== undefined,
        items: config
          .items()
          .filter((item) => offeredOnPage(manifest, item.path))
          .map(({ storeWritable, stored, ...item }) => ({
            ...item,
            actions: configItemActions(
              { storeWritable, stored },
              canManage && storeEnabled,
            ),
          })),
        locales: container.has(i18nToken)
          ? container
              .resolve(i18nToken)
              .getLocaleDefinitions()
              .map(({ locale, label }) => ({ locale, label }))
          : [],
      };
    };

    /** What a request changes: a value is stored, and `null` removes the stored one where there is one. */
    const changesOf = (values: Omit<AppearanceInput, 'revision'>) =>
      (
        Object.entries(values) as [
          AppearanceField,
          string | boolean | null | undefined,
        ][]
      ).flatMap(([field, value]): ConfigChange[] => {
        const path = APPEARANCE_FIELDS[field];
        if (value === undefined) return [];
        if (value !== null) return [{ op: 'set', path, value }];
        return config.isStored?.(path) === false ? [] : [{ op: 'unset', path }];
      });

    const router = new Hono<AuthorizationEnv>()
      .onError(async (error, context) =>
        apiErrorHandler((await config.toApiError?.(error)) ?? error, context),
      )
      .get(
        '/config/appearance',
        authentication.required({ scopedKeys: true }),
        authorization.middleware(),
        allow('read'),
        describeRoute({
          tags,
          summary: 'Read the interface and appearance settings',
          operationId: 'configGetAppearance',
          'x-agent-read-opt-out':
            'Application-wide presentation settings belong to administrators; the built-in Agent does not read them.',
          description:
            'Returns the application name, logos, color scheme, theme, layout and default language the application lets change at runtime, with where each value comes from, the languages the application offers, and the store `revision` to send back with a change. Requires `resource:config.appearance` `read`.',
          responses: {
            200: dataResponse(ConfigAppearanceSchema),
            ...apiErrorResponses,
          },
        }),
        async (context) =>
          context.json({
            data: read(
              await context.get('authz').can(appearanceAccess('manage')),
            ),
          }),
      )
      .patch(
        '/config/appearance',
        authentication.required({ scopedKeys: true }),
        authorization.middleware(),
        allow('manage'),
        describeRoute({
          tags,
          summary: 'Change the interface and appearance settings',
          operationId: 'configUpdateAppearance',
          description:
            'Stores the given fields and leaves the others as they are; `null` removes a stored value, returning to the one the deployment or the defaults give. The change reaches every page loaded afterwards. `defaultLocale` is what people who chose no language of their own see; a personal choice is never changed. Requires `resource:config.appearance` `manage`.',
          responses: {
            200: dataResponse(ConfigAppearanceUpdateSchema),
            400: apiErrorResponse(
              400,
              'A value is not valid (`CONFIG_INVALID`), the application does not offer the language (`CONFIG_LOCALE_UNSUPPORTED`), a setting cannot be changed here (`CONFIG_PATH_NOT_WRITABLE`) or the application has no configuration store (`CONFIG_STORE_DISABLED`).',
            ),
            409: apiErrorResponse(
              409,
              'Someone else changed the configuration first (`CONFIG_REVISION_CONFLICT`).',
            ),
            ...apiErrorResponses,
          },
        }),
        // The configuration records the change itself, without values.
        describeAudit(false),
        apiValidator('json', AppearanceInput),
        async (context) => {
          const { revision, ...values } = context.req.valid('json');
          const { locales } = read(true);
          if (
            typeof values.defaultLocale === 'string' &&
            !locales.some(({ locale }) => locale === values.defaultLocale)
          )
            throw new ApiError({
              status: 'INVALID_ARGUMENT',
              reason: 'CONFIG_LOCALE_UNSUPPORTED',
              domain: 'config',
              message: 'The application does not offer this language.',
              fieldViolations: [
                {
                  field: 'defaultLocale',
                  description: `Use one of ${locales.map(({ locale }) => locale).join(', ')}.`,
                },
              ],
            });
          const changes = changesOf(values);
          const { takesEffect, hint } =
            changes.length === 0
              ? { takesEffect: 'now' as const, hint: 'Nothing changed.' }
              : await config.update(changes, {
                  expectedRevision: revision,
                  actor: context.get('authz').identity.principal.id,
                });
          return context.json({ data: { ...read(true), takesEffect, hint } });
        },
      );
    return new Hono().route('/', router);
  });

export default route;
