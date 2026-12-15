/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createSystemLogger, getLoggerFilePath, SystemLogger } from '@nocobase/logger';
import { Registry, storagePathJoin, Toposort, ToposortOptions, uid } from '@nocobase/utils';
import { lockdownSes } from '@nocobase/utils';
import { syncPluginSymlinks } from '@nocobase/utils/plugin-symlink';
import { Command } from 'commander';
import compression from 'compression';
import { randomUUID } from 'crypto';
import { EventEmitter } from 'events';
import fs from 'fs';
import http, { IncomingMessage, ServerResponse } from 'http';
import compose from 'koa-compose';
import { contentType } from 'mime-types';
import { promisify } from 'node:util';
import { homedir } from 'node:os';
import { basename, dirname, extname, isAbsolute, resolve } from 'path';
import qs from 'qs';
import handler from 'serve-handler';
import { parse } from 'url';
import { AppSupervisor } from '../app-supervisor';
import { ApplicationOptions, Application } from '../application';
import { resolvePluginPublicFile } from './plugin-public-file';
import { applyErrorWithArgs, getErrorWithCode, InvalidAppNameError } from './errors';
import { IPCSocketClient } from './ipc-socket-client';
import { IPCSocketServer } from './ipc-socket-server';
import {
  DEFAULT_PORTAL_APP_NAME,
  injectRuntimeScript,
  MODERN_CLIENT_DIST_DIR,
  PORTAL_CLIENT_PREFIX,
  normalizeModernClientPrefix,
  normalizePortalAppName,
  resolvePublicPath,
  resolveSettingsPublicPath,
  resolveV2PublicPath,
  rewriteSettingsAssetPublicPath,
  rewriteV2AssetPublicPath,
  SETTINGS_CLIENT_DIST_DIR,
} from './utils';
import { WSServer } from './ws-server';
import { isMainThread, workerData } from 'node:worker_threads';
import process from 'node:process';
import { Duplex } from 'node:stream';

export { getHost, getHostname } from './utils';

const compress = promisify(compression());
const APP_NAME_PATTERN = /^[A-Za-z0-9_][A-Za-z0-9_-]*$/;
const MAX_APP_NAME_LENGTH = 255;

function isValidAppName(name: unknown): name is string {
  if (typeof name !== 'string' || name.length > MAX_APP_NAME_LENGTH || !APP_NAME_PATTERN.test(name)) {
    return false;
  }
  // `__proto__`, `constructor`, `toString` and friends all match the pattern, and the supervisor adapters keep their
  // applications in plain objects, so `hasApp('__proto__')` answers true and the request gets treated as a known app.
  return !(name in Object.prototype);
}

export interface IncomingRequest {
  url: string;
  headers: any;
}

export interface GatewayRequestContext {
  req: IncomingMessage;
  res: ServerResponse;
  appName: string;
}
type GatewayMiddleware = (ctx: GatewayRequestContext, next: () => Promise<void>) => Promise<void> | void;

export type AppSelector = (req: IncomingRequest) => string | Promise<string>;
export type AppSelectorMiddleware = (ctx: AppSelectorMiddlewareContext, next: () => Promise<void>) => void;

interface StartHttpServerOptions {
  port: number;
  host: string;
  callback?: (server: http.Server) => void;
}

interface RunOptions {
  mainAppOptions: ApplicationOptions;
}

interface PortalMatch {
  appName: string;
  portalName: string;
  publicPath: string;
}

export interface AppSelectorMiddlewareContext {
  req: IncomingMessage | IncomingRequest;
  resolvedAppName: string | null;
}

function normalizeBasePath(path = '') {
  const normalized = path.replace(/\/+/g, '/').replace(/\/$/, '');
  return normalized || '/';
}

function getFilesPathPrefixes(appPublicPath = '/') {
  const normalizedPublicPath = normalizeBasePath(appPublicPath);
  const canonicalPrefix = `${normalizedPublicPath === '/' ? '' : normalizedPublicPath}/files/`;
  return canonicalPrefix === '/files/' ? ['/files/'] : [canonicalPrefix, '/files/'];
}

function getFileAccessRestPath(pathname: string, appPublicPath = '/') {
  const prefix = getFilesPathPrefixes(appPublicPath).find((prefix) => pathname.startsWith(prefix));
  return prefix ? pathname.slice(prefix.length) : null;
}

/** Align with cli-v1 `generateGatewayPath()` / `process.env.SOCKET_PATH` after initEnv. */
function getSocketPath() {
  const socketPath = process.env.SOCKET_PATH;
  if (socketPath) {
    return isAbsolute(socketPath) ? socketPath : resolve(process.cwd(), socketPath);
  }
  if (process.env.NOCOBASE_RUNNING_IN_DOCKER === 'true') {
    return resolve(homedir(), '.nocobase', 'gateway.sock');
  }
  return storagePathJoin('gateway.sock');
}

export class Gateway extends EventEmitter {
  private static instance: Gateway;
  middlewares: Toposort<GatewayMiddleware>;
  /**
   * use main app as default app to handle request
   */
  selectorMiddlewares: Toposort<AppSelectorMiddleware> = new Toposort<AppSelectorMiddleware>();

  public server: http.Server | null = null;
  public ipcSocketServer: IPCSocketServer | null = null;
  public wsServer: WSServer;
  loggers = new Registry<SystemLogger>();
  private port: number = process.env.APP_PORT ? parseInt(process.env.APP_PORT) : null;
  private host = '0.0.0.0';
  private socketPath = getSocketPath();
  private v2IndexTemplateCache: { file: string; mtimeMs: number; html: string } | null = null;
  private settingsIndexTemplateCache: { file: string; mtimeMs: number; html: string } | null = null;
  private terminating = false;

  private getOriginalRequestUrl(req: IncomingMessage) {
    return ((req as any).originalUrl as string | undefined) || req.url;
  }

  private async proxyRequestToSubApp(
    supervisor: AppSupervisor,
    appName: string,
    req: IncomingMessage,
    res: ServerResponse,
  ) {
    const internalUrl = req.url;
    req.url = this.getOriginalRequestUrl(req);
    try {
      const proxied = await supervisor.proxyWeb(appName, req, res);
      const adapter = supervisor.getDiscoveryAdapter();
      if (!proxied && process.env.APP_MODE === 'supervisor' && typeof adapter.proxyWeb === 'function') {
        let code = 'APP_ENVIRONMENT_UNAVAILABLE';
        if (typeof adapter.getAppModel === 'function' && !(await supervisor.getAppModel(appName))) {
          code = 'APP_NOT_FOUND';
        }
        this.responseErrorWithCode(code, res, { appName });
        return true;
      }
      return proxied;
    } finally {
      req.url = internalUrl;
    }
  }

  private onTerminate = async (signal?: NodeJS.Signals) => {
    if (this.terminating) {
      return;
    }

    this.terminating = true;

    const supervisor = AppSupervisor.getInstance();
    const apps = Object.values(supervisor.apps || {});

    try {
      for (const app of apps) {
        try {
          if (!app) {
            continue;
          }
          await app.destroy({ signal });
        } catch (error) {
          const logger = app?.log ?? console;
          logger.error?.(error);
        }
      }

      await supervisor.destroy();
    } catch (error) {
      console.error('Failed to shutdown applications gracefully', error);
    } finally {
      this.destroy();
    }
  };

  private constructor() {
    super();
    normalizeModernClientPrefix(process.env.APP_MODERN_CLIENT_PREFIX);
    this.reset();
    process.once('SIGTERM', this.onTerminate);
    process.once('SIGINT', this.onTerminate);
  }

  public static getInstance(options: any = {}): Gateway {
    if (!Gateway.instance) {
      Gateway.instance = new Gateway();
    }

    return Gateway.instance;
  }

  use(middleware: GatewayMiddleware, options?: ToposortOptions) {
    this.middlewares.add(middleware, options);
  }

  static async getIPCSocketClient() {
    const socketPath = getSocketPath();
    try {
      return await IPCSocketClient.getConnection(socketPath);
    } catch (error) {
      return false;
    }
  }

  destroy() {
    process.off('SIGTERM', this.onTerminate);
    process.off('SIGINT', this.onTerminate);
    this.reset();
    Gateway.instance = null;
  }

  public reset() {
    this.middlewares = new Toposort<GatewayMiddleware>();
    this.selectorMiddlewares = new Toposort<AppSelectorMiddleware>();

    this.addAppSelectorMiddleware(
      async (ctx: AppSelectorMiddlewareContext, next) => {
        const { req } = ctx;
        const parsedUrl = parse(req.url);
        const appName = qs.parse(parsedUrl.query)?.__appName as string | null;
        const apiBasePath = normalizeBasePath(process.env.API_BASE_PATH || '/api');
        const appPathPrefix = `${apiBasePath}/__app/`;
        const appPublicPath = resolvePublicPath(process.env.APP_PUBLIC_PATH || '/');
        const portalAppsPathPrefix = `${appPublicPath.replace(/\/$/, '')}/${PORTAL_CLIENT_PREFIX}/apps/`;

        if (req.headers['x-app']) {
          ctx.resolvedAppName = req.headers['x-app'] as string;
        }

        if (appName) {
          ctx.resolvedAppName = appName;
        }

        if (parsedUrl.pathname?.startsWith(portalAppsPathPrefix)) {
          const restPath = parsedUrl.pathname.slice(portalAppsPathPrefix.length);
          const [pathAppName] = restPath.split('/');

          if (pathAppName) {
            ctx.resolvedAppName = normalizePortalAppName(pathAppName);
          }
        }

        if (parsedUrl.pathname?.startsWith(appPathPrefix)) {
          const restPath = parsedUrl.pathname.slice(appPathPrefix.length);
          const [pathAppName, ...segments] = restPath.split('/');

          if (pathAppName) {
            ctx.resolvedAppName = pathAppName;

            const rewrittenPath = `${apiBasePath}${segments.length ? `/${segments.join('/')}` : ''}`;
            const rewrittenUrl = `${rewrittenPath}${parsedUrl.search || ''}`;

            if (!(req as any).originalUrl) {
              (req as any).originalUrl = req.url;
            }

            req.url = rewrittenUrl;
          }
        }

        const fileAccessRestPath = parsedUrl.pathname
          ? getFileAccessRestPath(parsedUrl.pathname, process.env.APP_PUBLIC_PATH || '/')
          : null;
        if (fileAccessRestPath) {
          const restPath = fileAccessRestPath;
          const [pathAppName] = restPath.split('/');
          if (pathAppName) {
            try {
              ctx.resolvedAppName = decodeURIComponent(pathAppName);
            } catch (error) {
              // Ignore malformed percent-encoding and keep the previously resolved app.
            }
          }
        }

        await next();
      },
      {
        tag: 'core',
        group: 'core',
      },
    );

    if (this.server) {
      this.server.close();
      this.server = null;
    }

    if (this.ipcSocketServer) {
      this.ipcSocketServer.close();
      this.ipcSocketServer = null;
    }

    if (this.wsServer) {
      this.wsServer.close();
      this.wsServer = null;
    }
  }

  addAppSelectorMiddleware(middleware: AppSelectorMiddleware, options?: ToposortOptions) {
    if (this.selectorMiddlewares.nodes.some((existingFunc) => existingFunc.toString() === middleware.toString())) {
      return;
    }

    this.selectorMiddlewares.add(middleware, options);
    this.emit('appSelectorChanged');
  }

  getLogger(appName: string, res: ServerResponse) {
    if (!isValidAppName(appName)) {
      throw new Error('Invalid app name');
    }
    const reqId = randomUUID();
    res.setHeader('X-Request-Id', reqId);
    let logger = this.loggers.get(appName);
    if (logger) {
      return logger.child({ reqId });
    }
    logger = createSystemLogger({
      dirname: getLoggerFilePath(appName),
      filename: 'system',
      defaultMeta: {
        app: appName,
        module: 'gateway',
      },
    });
    this.loggers.register(appName, logger);
    return logger.child({ reqId });
  }

  responseError(
    res: ServerResponse,
    error: {
      status: number;
      maintaining: boolean;
      message: string;
      code: string;
    },
  ) {
    res.setHeader('Content-Type', 'application/json');
    res.statusCode = error.status;
    res.end(JSON.stringify({ error }));
  }

  responseErrorWithCode(code, res, options) {
    // Log under the application the error is about so sub application errors stay in that application's log
    // directory, but only once the supervisor actually has it: `options.appName` reaches here straight from the
    // request, and a name that resolves to nothing must not become a logger cache key or a log directory.
    const appName = options?.appName;
    const loggerName = isValidAppName(appName) && AppSupervisor.getInstance().hasApp(appName) ? appName : 'main';
    const log = this.getLogger(loggerName, res);
    const error = applyErrorWithArgs(getErrorWithCode(code), options);
    log.error(error.message, {
      method: 'responseErrorWithCode',
      code,
      error,
      statusCode: res.statusCode,
      appName: options.appName,
    });
    this.responseError(res, error);
  }

  private getV2PublicPath() {
    return resolveV2PublicPath(process.env.APP_PUBLIC_PATH || '/');
  }

  private getAppPublicPath() {
    return resolvePublicPath(process.env.APP_PUBLIC_PATH || '/');
  }

  private getSettingsPublicPath() {
    return resolveSettingsPublicPath(process.env.APP_PUBLIC_PATH || '/');
  }

  private getPathWithinAppPublicPath(pathname: string) {
    const appPublicPath = this.getAppPublicPath();
    if (appPublicPath === '/') {
      return pathname;
    }

    const appPublicPathWithoutSlash = appPublicPath.slice(0, -1);
    if (pathname === appPublicPathWithoutSlash) {
      return '/';
    }
    if (!pathname.startsWith(appPublicPath)) {
      return null;
    }
    return pathname.slice(appPublicPath.length - 1);
  }

  private isSettingsRequest(pathname: string) {
    const appPath = this.getPathWithinAppPublicPath(pathname);
    if (!appPath) {
      return false;
    }
    return /^\/settings(?:\/|$)/.test(appPath);
  }

  private isSettingsIndexRequest(pathname: string) {
    if (!this.isSettingsRequest(pathname)) {
      return false;
    }
    if (pathname.endsWith('/index.html')) {
      return true;
    }
    return !extname(pathname);
  }

  private isSettingsAssetsRequest(pathname: string) {
    const appPath = this.getPathWithinAppPublicPath(pathname);
    return appPath ? /^\/settings\/assets\//.test(appPath) : false;
  }

  private resolveLegacyV2SettingsRedirect(pathname: string) {
    const appPath = this.getPathWithinAppPublicPath(pathname);
    if (!appPath) {
      return null;
    }

    const modernPrefix = normalizeModernClientPrefix(process.env.APP_MODERN_CLIENT_PREFIX);
    const escapedModernPrefix = modernPrefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const match = appPath.match(new RegExp(`^/${escapedModernPrefix}((?:/(?:apps|_app)/[^/]+)?)(/admin(?:/.*)?)$`));
    if (!match) {
      return null;
    }

    const appScope = match[1] || '';
    const legacyPath = match[2];
    const mappings = [
      {
        from: '/admin/settings/mail/oauth2',
        to: '/admin/settings/mail/oauth2',
      },
      {
        from: '/admin/workflow/executions',
        to: '/settings/workflow/executions',
      },
      {
        from: '/admin/workflow/workflows',
        to: '/settings/workflow/workflows',
      },
      {
        from: '/admin/settings',
        to: '/settings',
      },
    ];

    for (const { from, to } of mappings) {
      if (legacyPath !== from && !legacyPath.startsWith(`${from}/`)) {
        continue;
      }
      const appPublicPath = this.getAppPublicPath().replace(/\/$/, '');
      const targetPath =
        from === '/admin/settings/mail/oauth2'
          ? `${appScope}${to}`
          : appScope
            ? `/settings${appScope}${to.replace(/^\/settings(?=\/|$)/, '')}`
            : to;
      return `${appPublicPath}${targetPath}${legacyPath.slice(from.length)}`;
    }

    return null;
  }

  private getPortalRootPublicPath() {
    return `${this.getAppPublicPath().replace(/\/$/, '')}/${PORTAL_CLIENT_PREFIX}/`;
  }

  private getPortalAppPublicPath(appName: string) {
    if (appName === DEFAULT_PORTAL_APP_NAME) {
      return this.getPortalRootPublicPath();
    }
    return `${this.getPortalRootPublicPath()}apps/${normalizePortalAppName(appName)}/`;
  }

  private resolvePortalRootEntryRedirect(pathname: string) {
    const portalRootPublicPath = this.getPortalRootPublicPath();
    const v2PublicPath = this.getV2PublicPath();
    if (v2PublicPath === portalRootPublicPath) {
      return null;
    }

    if (pathname === portalRootPublicPath || pathname === portalRootPublicPath.slice(0, -1)) {
      return v2PublicPath;
    }

    const portalAppsPublicPath = `${portalRootPublicPath}apps/`;
    if (!pathname.startsWith(portalAppsPublicPath)) {
      return null;
    }
    const match = /^([A-Za-z0-9_-]+)\/?$/.exec(pathname.slice(portalAppsPublicPath.length));
    return match ? `${v2PublicPath}apps/${match[1]}/` : null;
  }

  private getPortalMatch(pathname: string): PortalMatch | null {
    const portalRootPublicPath = this.getPortalRootPublicPath();
    if (!pathname.startsWith(portalRootPublicPath)) {
      return null;
    }

    let appName = DEFAULT_PORTAL_APP_NAME;
    let publicRoot = portalRootPublicPath;
    let restPath = pathname.slice(portalRootPublicPath.length).replace(/^\/+/, '');
    const [firstSegment, secondSegment, ...remainingSegments] = restPath.split('/');

    if (firstSegment === 'apps') {
      if (!secondSegment || !/^[A-Za-z0-9_-]+$/.test(secondSegment)) {
        return null;
      }
      appName = normalizePortalAppName(secondSegment);
      publicRoot = this.getPortalAppPublicPath(appName);
      if (!pathname.startsWith(publicRoot)) {
        return null;
      }
      restPath = remainingSegments.join('/').replace(/^\/+/, '');
    }

    const [portalName] = restPath.split('/');
    if (!portalName || !/^[A-Za-z0-9_-]+$/.test(portalName)) {
      return null;
    }

    return {
      appName,
      portalName,
      publicPath: `${publicRoot}${portalName}/`,
    };
  }

  private isPortalIndexRequest(pathname: string, portalPublicPath: string) {
    if (
      pathname === portalPublicPath ||
      pathname === portalPublicPath.slice(0, -1) ||
      pathname === `${portalPublicPath}index.html`
    ) {
      return true;
    }
    return !extname(pathname);
  }

  private getPortalDistRoot(portalMatch: PortalMatch) {
    const scopedRoot = storagePathJoin('portals', portalMatch.appName, portalMatch.portalName, 'dist');
    if (portalMatch.appName !== DEFAULT_PORTAL_APP_NAME) {
      return scopedRoot;
    }

    const legacyRoot = storagePathJoin('portals', portalMatch.portalName, 'dist');
    if (!fs.existsSync(resolve(scopedRoot, 'index.html')) && fs.existsSync(resolve(legacyRoot, 'index.html'))) {
      return legacyRoot;
    }

    return scopedRoot;
  }

  private isV2Request(pathname: string) {
    const v2PublicPath = this.getV2PublicPath();
    return pathname === v2PublicPath.slice(0, -1) || pathname.startsWith(v2PublicPath);
  }

  private isV2IndexRequest(pathname: string) {
    if (!this.isV2Request(pathname)) {
      return false;
    }
    const v2PublicPath = this.getV2PublicPath();
    if (
      pathname === v2PublicPath ||
      pathname === v2PublicPath.slice(0, -1) ||
      pathname === `${v2PublicPath}index.html`
    ) {
      return true;
    }
    return !extname(pathname);
  }

  private getV2RuntimeConfig() {
    return {
      __nocobase_public_path__: this.getV2PublicPath(),
      __nocobase_modern_client_prefix__: normalizeModernClientPrefix(process.env.APP_MODERN_CLIENT_PREFIX),
      __webpack_public_path__: process.env.CDN_BASE_URL ? `${process.env.CDN_BASE_URL.replace(/\/+$/, '')}/` : '',
      __nocobase_api_base_url__: process.env.API_BASE_URL || process.env.API_BASE_PATH,
      __nocobase_api_client_storage_prefix__: process.env.API_CLIENT_STORAGE_PREFIX,
      __nocobase_api_client_storage_type__: process.env.API_CLIENT_STORAGE_TYPE,
      __nocobase_api_client_share_token__: process.env.API_CLIENT_SHARE_TOKEN === 'true',
      __nocobase_ws_url__: process.env.WEBSOCKET_URL || '',
      __nocobase_ws_path__: process.env.WS_PATH,
      __nocobase_app_dev__: process.env.NOCOBASE_APP_DEV === 'true',
      __esm_cdn_base_url__: process.env.ESM_CDN_BASE_URL || 'https://esm.sh',
      __esm_cdn_suffix__: process.env.ESM_CDN_SUFFIX || '',
    };
  }

  private getV2RuntimeConfigScript() {
    const runtimeConfig = this.getV2RuntimeConfig();
    const scriptContent = Object.entries(runtimeConfig)
      .map(([key, value]) => `window['${key}'] = ${JSON.stringify(value)};`)
      .join('\n');

    return `<script>${scriptContent}</script>`;
  }

  private getV2AssetPublicPath() {
    if (process.env.CDN_BASE_URL) {
      // CDN hosts the assets under the fixed build-output directory name.
      return `${process.env.CDN_BASE_URL.replace(/\/+$/, '')}/${MODERN_CLIENT_DIST_DIR}/`;
    }

    return this.getV2PublicPath();
  }

  private getV2IndexTemplate() {
    const file = `${process.env.APP_PACKAGE_ROOT}/dist/client/${MODERN_CLIENT_DIST_DIR}/index.html`;
    if (!fs.existsSync(file)) {
      return null;
    }
    const stat = fs.statSync(file);
    if (
      this.v2IndexTemplateCache &&
      this.v2IndexTemplateCache.file === file &&
      this.v2IndexTemplateCache.mtimeMs === stat.mtimeMs
    ) {
      return this.v2IndexTemplateCache.html;
    }

    const html = fs.readFileSync(file, 'utf-8');
    this.v2IndexTemplateCache = {
      file,
      mtimeMs: stat.mtimeMs,
      html,
    };
    return html;
  }

  private renderV2IndexHtml() {
    const template = this.getV2IndexTemplate();
    if (!template) {
      return null;
    }
    const html = rewriteV2AssetPublicPath(template, this.getV2AssetPublicPath());
    return injectRuntimeScript(html, this.getV2RuntimeConfigScript());
  }

  private getSettingsRuntimeConfig() {
    return {
      __nocobase_public_path__: this.getAppPublicPath(),
      __nocobase_modern_client_prefix__: normalizeModernClientPrefix(process.env.APP_MODERN_CLIENT_PREFIX),
      __webpack_public_path__: process.env.CDN_BASE_URL ? `${process.env.CDN_BASE_URL.replace(/\/+$/, '')}/` : '',
      __nocobase_api_base_url__: process.env.API_BASE_URL || process.env.API_BASE_PATH,
      __nocobase_api_client_storage_prefix__: process.env.API_CLIENT_STORAGE_PREFIX,
      __nocobase_api_client_storage_type__: process.env.API_CLIENT_STORAGE_TYPE,
      __nocobase_api_client_share_token__: process.env.API_CLIENT_SHARE_TOKEN === 'true',
      __nocobase_ws_url__: process.env.WEBSOCKET_URL || '',
      __nocobase_ws_path__: process.env.WS_PATH,
      __nocobase_app_dev__: process.env.NOCOBASE_APP_DEV === 'true',
      __esm_cdn_base_url__: process.env.ESM_CDN_BASE_URL || 'https://esm.sh',
      __esm_cdn_suffix__: process.env.ESM_CDN_SUFFIX || '',
    };
  }

  private getSettingsRuntimeConfigScript() {
    const scriptContent = Object.entries(this.getSettingsRuntimeConfig())
      .map(([key, value]) => `window['${key}'] = ${JSON.stringify(value)};`)
      .join('\n');

    return `<script>${scriptContent}</script>`;
  }

  private getSettingsAssetPublicPath() {
    if (process.env.CDN_BASE_URL) {
      return `${process.env.CDN_BASE_URL.replace(/\/+$/, '')}/${SETTINGS_CLIENT_DIST_DIR}/`;
    }
    return this.getSettingsPublicPath();
  }

  private getSettingsIndexTemplate() {
    const file = `${process.env.APP_PACKAGE_ROOT}/dist/client/${SETTINGS_CLIENT_DIST_DIR}/index.html`;
    if (!fs.existsSync(file)) {
      return null;
    }
    const stat = fs.statSync(file);
    if (
      this.settingsIndexTemplateCache &&
      this.settingsIndexTemplateCache.file === file &&
      this.settingsIndexTemplateCache.mtimeMs === stat.mtimeMs
    ) {
      return this.settingsIndexTemplateCache.html;
    }

    const html = fs.readFileSync(file, 'utf-8');
    this.settingsIndexTemplateCache = {
      file,
      mtimeMs: stat.mtimeMs,
      html,
    };
    return html;
  }

  private renderSettingsIndexHtml() {
    const template = this.getSettingsIndexTemplate();
    if (!template) {
      return null;
    }
    const html = rewriteSettingsAssetPublicPath(template, this.getSettingsAssetPublicPath());
    return injectRuntimeScript(html, this.getSettingsRuntimeConfigScript());
  }

  async requestHandler(req: IncomingMessage, res: ServerResponse) {
    const { pathname, search } = parse(req.url);
    const { PLUGIN_STATICS_PATH } = process.env;
    const APP_PUBLIC_PATH = this.getAppPublicPath();

    if (pathname.endsWith('/__umi/api/bundle-status')) {
      res.statusCode = 200;
      res.end('ok');
      return;
    }

    if (APP_PUBLIC_PATH !== '/' && pathname.startsWith('/files/')) {
      res.statusCode = 302;
      res.setHeader('Location', `${APP_PUBLIC_PATH.replace(/\/$/, '')}${pathname}${search || ''}`);
      res.end();
      return;
    }

    const settingsRedirect = this.resolveLegacyV2SettingsRedirect(pathname);
    if (settingsRedirect) {
      res.statusCode = 302;
      res.setHeader('Location', `${settingsRedirect}${search || ''}`);
      res.end();
      return;
    }

    const portalRootEntryRedirect = this.resolvePortalRootEntryRedirect(pathname);
    if (portalRootEntryRedirect) {
      res.statusCode = 302;
      res.setHeader('Location', `${portalRootEntryRedirect}${search || ''}`);
      res.end();
      return;
    }

    const supervisor = AppSupervisor.getInstance();
    let handleApp = 'main';
    try {
      handleApp = await this.getRequestHandleAppName(req);
    } catch (error) {
      if (error instanceof InvalidAppNameError) {
        this.responseErrorWithCode('INVALID_APP_NAME', res, {});
        return;
      }
      this.getLogger('main', res).error('Failed to get handle app name', { error });
      this.responseErrorWithCode('APP_INITIALIZING', res, { appName: handleApp });
      return;
    }

    if (pathname.startsWith(APP_PUBLIC_PATH + 'dist/')) {
      if (handleApp !== 'main') {
        const isProxy = await this.proxyRequestToSubApp(supervisor, handleApp, req, res);
        if (isProxy) {
          return;
        }
      }
      req.url = req.url.substring(APP_PUBLIC_PATH.length + 'dist'.length);
      await compress(req, res);
      return handler(req, res, {
        public: storagePathJoin('dist-client'),
        directoryListing: false,
      });
    }

    if (PLUGIN_STATICS_PATH && pathname.startsWith(PLUGIN_STATICS_PATH)) {
      const rawPath = req.url.split('?', 1)[0];
      if (/\\|%5c/i.test(rawPath) || /(?:^|\/)(?:\.|%2e){1,2}(?:\/|$)/i.test(rawPath)) {
        res.statusCode = 404;
        res.end();
        return;
      }
      if (handleApp !== 'main' && (await this.proxyRequestToSubApp(supervisor, handleApp, req, res))) {
        return;
      }

      const file = await resolvePluginPublicFile(pathname.slice(PLUGIN_STATICS_PATH.length));
      if (!file) {
        res.statusCode = 404;
        res.end();
        return;
      }

      if (file.revalidate) {
        res.setHeader('Cache-Control', 'no-cache');
      }
      const headers = [];
      if (extname(file.name) !== extname(file.path)) {
        const value = contentType(file.name) || 'application/octet-stream';
        headers.push({ source: '/**', headers: [{ key: 'Content-Type', value }] });
      }
      await compress(req, res);
      req.url = '/' + encodeURIComponent(basename(file.path));
      return handler(req, res, { public: dirname(file.path), directoryListing: false, cleanUrls: false, headers });
    }

    const isFilesRequest = Boolean(getFileAccessRestPath(pathname, APP_PUBLIC_PATH));
    const isLegacyUploadRequest = pathname.startsWith(APP_PUBLIC_PATH + 'storage/uploads/');

    if (!pathname.startsWith(process.env.API_BASE_PATH) && !isFilesRequest && !isLegacyUploadRequest) {
      if (this.isSettingsRequest(pathname)) {
        if (handleApp !== 'main') {
          const isProxy = await this.proxyRequestToSubApp(supervisor, handleApp, req, res);
          if (isProxy) {
            return;
          }
        }

        if (this.isSettingsIndexRequest(pathname)) {
          const settingsHtml = this.renderSettingsIndexHtml();
          if (settingsHtml) {
            res.setHeader('Cache-Control', 'no-store');
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.end(settingsHtml);
            return;
          }
        }

        if (this.isSettingsAssetsRequest(pathname)) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        }

        req.url = req.url.substring(APP_PUBLIC_PATH.length - 1);
        await compress(req, res);
        return handler(req, res, {
          public: `${process.env.APP_PACKAGE_ROOT}/dist/client`,
        });
      }

      const portalMatch = this.getPortalMatch(pathname);
      if (portalMatch) {
        if (handleApp !== 'main' && handleApp !== portalMatch.appName) {
          const isProxy = await this.proxyRequestToSubApp(supervisor, handleApp, req, res);
          if (isProxy) {
            return;
          }
        }

        const portalDistRoot = this.getPortalDistRoot(portalMatch);
        const portalIndex = resolve(portalDistRoot, 'index.html');
        if (!fs.existsSync(portalIndex)) {
          res.statusCode = 404;
          res.end();
          return;
        }

        if (!pathname.startsWith(portalMatch.publicPath)) {
          res.statusCode = 302;
          res.setHeader('Location', `${portalMatch.publicPath}${search || ''}`);
          res.end();
          return;
        }

        if (this.isPortalIndexRequest(pathname, portalMatch.publicPath)) {
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(fs.readFileSync(portalIndex, 'utf-8'));
          return;
        }

        req.url = req.url.substring(portalMatch.publicPath.length - 1);
        await compress(req, res);
        return handler(req, res, {
          public: portalDistRoot,
          directoryListing: false,
        });
      }

      const portalRootPublicPath = this.getPortalRootPublicPath();
      if (pathname === portalRootPublicPath.slice(0, -1) || pathname.startsWith(portalRootPublicPath)) {
        res.statusCode = 404;
        res.end();
        return;
      }
      if (this.isV2Request(pathname)) {
        if (handleApp !== 'main') {
          const isProxy = await this.proxyRequestToSubApp(supervisor, handleApp, req, res);
          if (isProxy) {
            return;
          }
        }

        if (this.isV2IndexRequest(pathname)) {
          const v2Html = this.renderV2IndexHtml();
          if (v2Html) {
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.end(v2Html);
            return;
          }
        }

        req.url = req.url.substring(APP_PUBLIC_PATH.length - 1);
        // Map the runtime modern-client prefix segment back to the fixed
        // on-disk build directory (e.g. /admin/assets/x.js -> /v/assets/x.js)
        // so assets resolve when serving standalone (no nginx) and the runtime
        // prefix differs from the dist dir. No-op when they match (the default).
        const modernPrefix = normalizeModernClientPrefix(process.env.APP_MODERN_CLIENT_PREFIX);
        if (modernPrefix !== MODERN_CLIENT_DIST_DIR && req.url.startsWith(`/${modernPrefix}/`)) {
          req.url = `/${MODERN_CLIENT_DIST_DIR}/${req.url.slice(modernPrefix.length + 2)}`;
        }
        await compress(req, res);
        return handler(req, res, {
          public: `${process.env.APP_PACKAGE_ROOT}/dist/client`,
        });
      }

      if (handleApp !== 'main') {
        const isProxy = await this.proxyRequestToSubApp(supervisor, handleApp, req, res);
        if (isProxy) {
          return;
        }
      }
      req.url = req.url.substring(APP_PUBLIC_PATH.length - 1);
      await compress(req, res);
      return handler(req, res, {
        public: `${process.env.APP_PACKAGE_ROOT}/dist/client`,
        rewrites: [{ source: '/**', destination: '/index.html' }],
      });
    }

    if (handleApp !== 'main') {
      const isProxy = await this.proxyRequestToSubApp(supervisor, handleApp, req, res);
      if (isProxy) {
        return;
      }
    }
    const hasApp = supervisor.hasApp(handleApp);

    if (!hasApp) {
      void supervisor.bootstrapApp(handleApp);
    }

    let appStatus = await supervisor.getAppStatus(handleApp, 'preparing');

    if (appStatus === 'not_found') {
      this.responseErrorWithCode('APP_NOT_FOUND', res, { appName: handleApp });
      return;
    }

    if (appStatus === 'preparing') {
      this.responseErrorWithCode('APP_PREPARING', res, { appName: handleApp });
      return;
    }

    if (appStatus === 'initializing') {
      this.responseErrorWithCode('APP_INITIALIZING', res, { appName: handleApp });
      return;
    }

    if (appStatus === 'initialized') {
      const appInstance = await supervisor.getApp(handleApp);
      if (!appInstance) {
        this.responseErrorWithCode('APP_NOT_FOUND', res, { appName: handleApp });
        return;
      }
      supervisor.startApp(handleApp);
      appStatus = await supervisor.getAppStatus(handleApp);
    }

    const app = await supervisor.getApp(handleApp);

    if (!app) {
      this.responseErrorWithCode('APP_NOT_FOUND', res, { appName: handleApp });
      return;
    }

    if (appStatus !== 'running') {
      this.responseErrorWithCode(`${appStatus}`, res, { app, appName: handleApp });
      return;
    }

    if (req.url.endsWith('/__health_check')) {
      res.statusCode = 200;
      res.end('ok');
      return;
    }

    if (handleApp !== 'main') {
      await supervisor.setAppLastSeenAt(handleApp);
    }

    const ctx: GatewayRequestContext = { req, res, appName: handleApp };
    const fn = compose([
      ...this.middlewares.nodes,
      async (_ctx) => {
        await app.callback()(req, res);
      },
    ]);

    await fn(ctx);
  }

  getAppSelectorMiddlewares() {
    return this.selectorMiddlewares;
  }

  async getRequestHandleAppName(req: IncomingMessage | IncomingRequest) {
    const appSelectorMiddlewares = this.selectorMiddlewares.sort();

    const ctx: AppSelectorMiddlewareContext = {
      req,
      resolvedAppName: null,
    };

    await compose(appSelectorMiddlewares)(ctx);

    if (!ctx.resolvedAppName) {
      ctx.resolvedAppName = 'main';
    }

    // Validate here rather than in `requestHandler`: this is the single point where a request-controlled identifier
    // becomes an app name, and the websocket server and the supervisor adapters resolve names through it too.
    if (!isValidAppName(ctx.resolvedAppName)) {
      throw new InvalidAppNameError(ctx.resolvedAppName);
    }

    return ctx.resolvedAppName;
  }

  private async handleUpgrade(request: IncomingMessage, socket: Duplex, head: Buffer) {
    const isProxy = await AppSupervisor.getInstance().proxyWs(request, socket, head);
    if (isProxy) {
      return;
    }
    const appInstance = await AppSupervisor.getInstance().getApp('main');
    for (const handle of Gateway.wsServers) {
      const result = await handle(request, socket, head, appInstance);
      if (result !== false) {
        return;
      }
    }
    const { pathname } = parse(request.url);

    if (pathname === process.env.WS_PATH) {
      this.wsServer.wss.handleUpgrade(request, socket, head, (ws) => {
        this.wsServer.wss.emit('connection', ws, request);
      });
    } else {
      socket.destroy();
    }
  }

  getCallback() {
    return this.requestHandler.bind(this);
  }

  /* istanbul ignore next -- @preserve */
  async watch() {
    if (!process.env.IS_DEV_CMD) {
      return;
    }
    const file = process.env.WATCH_FILE;
    if (!fs.existsSync(file)) {
      await fs.promises.writeFile(file, `export const watchId = '${uid()}';`, 'utf-8');
    }
    require(file);
  }

  /* istanbul ignore next -- @preserve */
  async run(options: RunOptions) {
    const isStart = this.isStart();
    let ipcClient: IPCSocketClient | false;
    if (isStart) {
      await this.watch();

      const startOptions = this.getStartOptions();
      const port = startOptions.port || process.env.APP_PORT || 13000;
      const host = startOptions.host || process.env.APP_HOST || '0.0.0.0';

      this.start({
        port,
        host,
      });
    } else if (!this.isHelp()) {
      ipcClient = await this.tryConnectToIPCServer();

      if (ipcClient) {
        const response: any = await ipcClient.write({ type: 'passCliArgv', payload: { argv: process.argv } });
        ipcClient.close();

        if (!['error', 'not_found'].includes(response.type)) {
          return;
        }
      }
    }

    if (isStart || !ipcClient) {
      await syncPluginSymlinks();
    }

    const mainApp = AppSupervisor.getInstance().bootMainApp(options.mainAppOptions);

    // NOTE: to avoid listener number warning (default to 10)
    // See: https://nodejs.org/api/events.html#emittersetmaxlistenersn
    mainApp.setMaxListeners(50);

    // Delay SES lockdown until the app has finished starting to avoid breaking late-loaded modules.
    mainApp.once('afterStart', () => {
      lockdownSes({
        consoleTaming: 'unsafe',
        errorTaming: 'unsafe',
        overrideTaming: 'moderate',
        stackFiltering: 'verbose',
      });
    });

    let runArgs: any = [process.argv, { throwError: true, from: 'node' }];

    if (!isMainThread) {
      runArgs = [workerData.argv, { throwError: true, from: 'user' }];
    }

    mainApp
      .runAsCLI(...runArgs)
      .then(async () => {
        if (!isStart && !(await mainApp.isStarted())) {
          await mainApp.stop({ logging: false });
        }
      })
      .catch(async (e) => {
        if (e.code !== 'commander.helpDisplayed') {
          if (!isMainThread) {
            throw e;
          }

          mainApp.log.error(e);
        }

        if (!isStart && !(await mainApp.isStarted())) {
          await mainApp.stop({ logging: false });
        }
      });
  }

  isStart() {
    const argv = process.argv;
    return argv[2] === 'start';
  }

  isHelp() {
    const argv = process.argv;
    return argv[2] === 'help';
  }

  getStartOptions() {
    const program = new Command();

    program
      .allowUnknownOption()
      .option('-s, --silent')
      .option('-p, --port [post]')
      .option('-h, --host [host]')
      .option('--db-sync')
      .parse(process.argv);
    return program.opts();
  }

  start(options: StartHttpServerOptions) {
    this.startHttpServer(options);
    this.startIPCSocketServer();
  }

  startIPCSocketServer() {
    this.ipcSocketServer = IPCSocketServer.buildServer(this.socketPath);
  }

  startHttpServer(options: StartHttpServerOptions) {
    if (options?.port !== null) {
      this.port = options.port;
    }

    if (options?.host) {
      this.host = options.host;
    }

    if (this.port === null) {
      console.log('gateway port is not set, http server will not start');
      return;
    }

    this.server = http.createServer(async (req, res) => {
      const appInstance = await AppSupervisor.getInstance().getApp('main');
      for (const handler of Gateway.requestHandlers) {
        try {
          const result = await handler(req as IncomingRequest, res as ServerResponse, appInstance);
          if (result !== false) {
            return;
          }
        } catch (error) {
          console.error('gateway request handler error:', error);
        }
      }
      this.getCallback()(req, res);
    });

    this.wsServer = new WSServer();
    this.server.on('upgrade', (request, socket, head) => {
      // Nothing awaits this listener, so a rejection anywhere below would become an unhandled rejection and, with no
      // process level handler installed, take the process down on a request that any client can send. Drop the
      // socket instead.
      this.handleUpgrade(request, socket, head).catch((error) => {
        AppSupervisor.getInstance().logger.error('Failed to handle websocket upgrade', { error });
        socket.destroy();
      });
    });

    this.server.listen(this.port, this.host, () => {
      console.log(`Gateway HTTP Server running at http://${this.host}:${this.port}/`);
      if (options?.callback) {
        options.callback(this.server);
      }
    });
  }

  async tryConnectToIPCServer() {
    try {
      const ipcClient = await this.getIPCSocketClient();
      return ipcClient;
    } catch (e) {
      // console.log(e);
      return false;
    }
  }

  async getIPCSocketClient() {
    return await IPCSocketClient.getConnection(this.socketPath);
  }

  close() {
    this.server?.close();
    this.wsServer?.close();
  }

  private static requestHandlers: ((req: IncomingRequest, res: ServerResponse, app: Application) => boolean | void)[] =
    [];

  static registerRequestHandler(
    handler: (req: IncomingRequest, res: ServerResponse, app: Application) => boolean | void,
  ) {
    Gateway.requestHandlers.push(handler);
  }

  static unregisterRequestHandler(
    handler: (req: IncomingRequest, res: ServerResponse, app: Application) => boolean | void,
  ) {
    Gateway.requestHandlers = Gateway.requestHandlers.filter((h) => h !== handler);
  }

  private static wsServers: ((
    req: IncomingMessage,
    socket: Duplex,
    head: Buffer,
    app: Application,
  ) => boolean | void)[] = [];

  static registerWsHandler(
    wsServer: (req: IncomingMessage, socket: Duplex, head: Buffer, app: Application) => boolean | void,
  ) {
    Gateway.wsServers.push(wsServer);
  }

  static unregisterWsHandler(
    wsServer: (req: IncomingMessage, socket: Duplex, head: Buffer, app: Application) => boolean | void,
  ) {
    Gateway.wsServers = Gateway.wsServers.filter((ws) => ws !== wsServer);
  }
}
