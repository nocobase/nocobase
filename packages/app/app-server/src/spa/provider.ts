import { Hono } from 'hono';
import type { AppDriveConfig, DriveUploadLimit } from '@nocobase/drive';
import type { ServiceContainer } from '@nocobase/service-provider';
import { driveManagerToken } from '../drive/token.js';
import {
  defineRootRoutes,
  type AppRootRouteContribution,
} from '../router/index.js';

import { registerSpaRoutes } from './routes.js';
import {
  type AppIdentityConfig,
  type AppConfigAccessor,
} from '../config/index.js';
import { type SpaConfig } from './config.js';
import { createMountedOriginProxyHandler } from '../proxy/index.js';
import { joinBasePath } from '../support/index.js';
import {
  readAppPackage,
  type AppPackageIdentity,
} from '../support/app-package.js';
import type { SpaClientConfigMap } from './types.js';

export interface SpaRoutesApplication {
  readonly container: Pick<ServiceContainer, 'resolve'>;
  readonly config: AppConfigAccessor;
  readonly mode: 'standalone' | 'embedded';
  readonly publicBasePath: string;
  /** Application root; embedded releases may keep the manifest under `dist/`. */
  readonly paths: { readonly rootDir: string };
}

export const spaRootRoutes: AppRootRouteContribution<SpaRoutesApplication> =
  defineRootRoutes(async (app: SpaRoutesApplication): Promise<Hono> => {
    const router = new Hono();
    const identity = app.config.get<AppIdentityConfig>('app')!;
    const spa = app.config.get<SpaConfig>('spa')!;
    const apiUrl = joinBasePath(app.publicBasePath, '/api');
    const appPackage = await readAppPackage(app.paths.rootDir);
    registerSpaRoutes(router, {
      basePath: identity.internalBasePath,
      publicBasePath: app.publicBasePath,
      publicOrigin: identity.publicOrigin,
      handler:
        app.mode === 'standalone' && spa.viteDevUrl
          ? createMountedOriginProxyHandler(new URL(spa.viteDevUrl), {
              publicBasePath: app.publicBasePath,
              unavailableMessage: 'Vite dev server is unavailable.',
            })
          : undefined,
      indexPath: spa.indexPath,
      clientConfig: () =>
        createClientConfig(app.config.get<SpaClientConfigMap>('client') ?? {}, {
          appBasePath: app.publicBasePath,
          apiUrl,
        }),
      // Computed per page so a configuration reload reaches the next page load.
      publicConfig: () =>
        createPublicConfig(
          (app.config.publicValues?.() ?? {}) as SpaClientConfigMap,
          // Read by path rather than through the definition, so these routes stay usable in an application composed
          // without the i18n config registered. The browser falls back to its own default when nothing is published.
          app.config.get<string>('i18n.defaultLocale'),
          appPackage,
          uploadLimitsOf(app),
        ),
    });
    return router;
  });

/**
 * The upload limits published to the page, read when a page is served. While the default disk cannot be used, such as an
 * S3 disk without a bucket, no limits are published and the page still loads, so an administrator can open the file
 * storage settings to see why.
 */
function uploadLimitsOf(
  app: SpaRoutesApplication,
):
  | { default: string; disks: Readonly<Record<string, DriveUploadLimit>> }
  | undefined {
  const drive = app.config.get<AppDriveConfig>('drive');
  if (!drive) return undefined;
  try {
    const disks = app.container.resolve(driveManagerToken).limits;
    return Object.hasOwn(disks, drive.default)
      ? { default: drive.default, disks }
      : undefined;
  } catch {
    return undefined;
  }
}

function createClientConfig(
  configured: SpaClientConfigMap,
  runtime: { readonly appBasePath: string; readonly apiUrl: string },
): SpaClientConfigMap {
  return {
    ...configured,
    app: {
      ...readConfigSection(configured.app),
      basePath: runtime.appBasePath,
    },
    api: {
      ...readConfigSection(configured.api),
      baseURL: runtime.apiUrl,
    },
  };
}

/**
 * What sections publish through `public`, plus what the runtime itself publishes. The browser starts in the same
 * `i18n.defaultLocale` the server does, rather than a separate client-side copy that could disagree with it, and shows
 * the application's `displayName` and `version` from its own `package.json` rather than values baked in at build time.
 */
function createPublicConfig(
  published: SpaClientConfigMap,
  defaultLocale: string | undefined,
  appPackage: AppPackageIdentity,
  uploadLimits:
    | {
        default: string;
        disks: Readonly<Record<string, DriveUploadLimit>>;
      }
    | undefined,
): SpaClientConfigMap {
  // Project named disks to numeric limits only; never serialize storage configuration.
  const withDrive: SpaClientConfigMap = uploadLimits
    ? {
        ...published,
        drive: {
          ...readConfigSection(published.drive),
          uploadLimits,
        },
      }
    : published;
  const withLocale: SpaClientConfigMap =
    defaultLocale === undefined
      ? withDrive
      : {
          ...withDrive,
          i18n: { ...readConfigSection(published.i18n), defaultLocale },
        };
  if (
    !appPackage.displayName &&
    !appPackage.version &&
    !appPackage.edition &&
    !appPackage.templateVersion
  )
    return withLocale;
  return {
    ...withLocale,
    app: {
      ...readConfigSection(withLocale.app),
      ...(appPackage.displayName
        ? { displayName: appPackage.displayName }
        : {}),
      ...(appPackage.version ? { version: appPackage.version } : {}),
      ...(appPackage.edition ? { edition: appPackage.edition } : {}),
      ...(appPackage.templateVersion
        ? { templateVersion: appPackage.templateVersion }
        : {}),
    },
  };
}

function readConfigSection(
  value: SpaClientConfigMap[string] | undefined,
): SpaClientConfigMap {
  return isClientConfigMap(value) ? value : {};
}

function isClientConfigMap(
  value: SpaClientConfigMap[string] | undefined,
): value is SpaClientConfigMap {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
