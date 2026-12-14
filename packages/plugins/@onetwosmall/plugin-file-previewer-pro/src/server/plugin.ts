/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { IncomingMessage } from 'http';
import type { Duplex } from 'stream';
import { Gateway, Plugin } from '@nocobase/server';
import {
  DEFAULT_BASEMETAS_URL,
  DEFAULT_KKFILEVIEW_URL,
  DEFAULT_PREVIEWER_CONFIG,
  PREVIEWER_RESOURCE,
} from '../shared/constants';
import { getPreviewTokenTtlMs, signPreviewToken, verifyPreviewToken } from './previewToken';
import { isNormalizableSpreadsheet, normalizeWorkbook } from './spreadsheet';

/** Action on the settings resource that issues a short-lived file URL. */
export const CREATE_PREVIEW_URL_ACTION = 'createPreviewUrl';
/** Path segment of the anonymous file proxy served by this plugin. */
export const PROXY_ROUTE_NAME = 'filePreviewerProxy';
/** Refuse to buffer absurdly large files into an upgrade response; previews are capped far below this anyway. */
const MAX_UPGRADE_BODY_BYTES = 128 * 1024 * 1024;

const DEFAULT_FILE_COLLECTION = 'attachments';
const FILE_FIELDS = ['id', 'storageId', 'filename', 'extname', 'mimetype', 'path', 'url'];

interface FileRecordLike {
  id: string | number;
  storageId?: string | number;
  filename?: string;
  extname?: string;
  mimetype?: string;
  path?: string;
  url?: string;
}

interface FileManagerPluginLike {
  getFileStream(file: FileRecordLike): Promise<{ stream: unknown; contentType?: string }>;
  getFileURL(file: FileRecordLike): Promise<string>;
}

/** Minimal shape of the Koa context used by the handlers below. */
interface ActionContextLike {
  action: { params: Record<string, unknown> };
  query: Record<string, unknown>;
  body: unknown;
  db: { getRepository(name: string): { findOne(options: Record<string, unknown>): Promise<FileRecordLike | null> } };
  app: { pm: { get(name: string): unknown } };
  set(field: string, value: string): void;
  redirect(url: string): void;
  throw(status: number, message?: string): never;
}

interface ProxyContextLike {
  path: string;
  set(field: string, value: string): void;
  status: number;
  body: unknown;
  redirect(url: string): void;
  throw(status: number, message?: string): never;
  db: ActionContextLike['db'];
  app: ActionContextLike['app'];
}

/**
 * Resolve the API base path the same way the gateway does. The proxy must live under it: the gateway serves every other
 * path from the client build, so a bare `/filePreviewerProxy/...` would be answered with `index.html`.
 */
const normalizeApiBasePath = (value: string | undefined): string => {
  const trimmed = (value || '/api').trim().replace(/\/+$/, '');
  if (!trimmed) {
    return '/api';
  }
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
};

/** Relative URL (site root) of the proxy route, e.g. `/api/filePreviewerProxy`. */
export const getProxyRoutePrefix = (): string =>
  `${normalizeApiBasePath(process.env.API_BASE_PATH)}/${PROXY_ROUTE_NAME}`;

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * The preview service picks its converter from the URL suffix, so the path must always end with the real extension
 * (kkFileView answers 500 on extension-less URLs).
 */
const getPreviewFileName = (file: FileRecordLike): string => {
  const filename = file.filename || String(file.id);
  const rawExtname = (file.extname || '').trim();
  if (!rawExtname) {
    return filename;
  }
  const extname = rawExtname.startsWith('.') ? rawExtname : `.${rawExtname}`;
  return filename.toLowerCase().endsWith(extname.toLowerCase()) ? filename : `${filename}${extname}`;
};

/** Path of a request line, tolerating absolute-form URLs sent by HTTP proxies. */
const getRequestPathname = (url: string | undefined): string => {
  if (!url) {
    return '';
  }
  try {
    return new URL(url, 'http://localhost').pathname;
  } catch {
    return url;
  }
};

/** Collect a storage stream into memory; only used for the upgrade path, which cannot hand a stream to Koa. */
const readStreamToBuffer = async (stream: unknown): Promise<Buffer> => {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of stream as AsyncIterable<Buffer | string>) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > MAX_UPGRADE_BODY_BYTES) {
      throw new Error('file is too large to answer on the upgrade connection');
    }
    chunks.push(buffer);
  }
  return Buffer.concat(chunks);
};

/** Write a complete HTTP/1.1 response on a socket the gateway handed over for an upgrade request. */
const writePlainResponse = (
  socket: Duplex,
  status: number,
  statusText: string,
  headers: Record<string, string> = {},
  body?: Buffer,
) => {
  const lines = [`HTTP/1.1 ${status} ${statusText}`];
  for (const [name, value] of Object.entries(headers)) {
    lines.push(`${name}: ${value}`);
  }
  lines.push('Connection: close', '', '');
  socket.write(lines.join('\r\n'));
  socket.end(body && body.length ? body : undefined);
};
/**
 * ACL snippet that gates the settings write actions. It matches the `aclSnippet` the client settings page is
 * registered with, so unchecking this plugin in the ACL "plugin permissions" panel revokes the ability to save.
 * `this.name` is the short plugin name when the plugin comes from the preset list, but the full package name when it
 * was uploaded as a package (`@onetwosmall/plugin-file-previewer-pro`). Normalize to the short name: minimatch's `*`
 * never crosses `/`, so a slash in the snippet name would break the `pm.*` rule of the "Allows to configure plugins"
 * permission.
 */
export function getSettingsAclSnippet(pluginName: string): string {
  const shortName = pluginName.replace(/^@[^/]+\//, '').replace(/^plugin-/, '');
  return `pm.${shortName}.configuration`;
}

export class PluginFilePreviewerOfficeServer extends Plugin {
  /**
   * Registered before the rest of the plugins load, so the proxy is in place before the API router and can answer the
   * anonymous request from the preview service without touching the authentication stack.
   */
  async beforeLoad() {
    this.registerProxyRoute();
  }

  async load() {
    // Every logged-in user needs the settings to render previews, so reading stays open to all of them.
    this.app.acl.allow(PREVIEWER_RESOURCE, ['list', 'get'], 'loggedIn');
    // Writing is limited to the roles the ACL UI lets configure plugins: that permission is the `pm.*` snippet (the
    // "Allows to configure plugins" checkbox), so the write actions have to be registered under that namespace.
    // `acl.allow` cannot express this: its third argument is a condition name (`loggedIn` / `public` / `allowConfigure`),
    // never a role, so the previous `'admin'` matched nothing and only the root role could save.
    this.app.acl.registerSnippet({
      name: getSettingsAclSnippet(this.name),
      actions: [`${PREVIEWER_RESOURCE}:create`, `${PREVIEWER_RESOURCE}:update`],
    });
    // Issuing a preview URL requires a session; consuming it does not, because the external preview service has no
    // NocoBase session. The token itself is the authorization for the proxy route.
    this.app.acl.allow(PREVIEWER_RESOURCE, CREATE_PREVIEW_URL_ACTION, 'loggedIn');

    this.registerPreviewUrlAction();
    this.registerUpgradeHandler();
  }

  async install() {
    await this.ensureDefaultConfig();
  }

  async upgrade() {
    await this.ensureDefaultConfig();
  }

  /** Keep exactly one settings row so the client always reads a complete configuration. */
  private async ensureDefaultConfig() {
    const repository = this.db.getRepository(PREVIEWER_RESOURCE);
    if (!repository) {
      return;
    }
    const exists = await repository.findOne();
    if (exists) {
      return;
    }
    await repository.create({
      values: {
        previewType: DEFAULT_PREVIEWER_CONFIG.previewType,
        kkFileViewUrl: DEFAULT_KKFILEVIEW_URL,
        basemetasUrl: DEFAULT_BASEMETAS_URL,
      },
    });
  }

  /** Secret used to sign preview tokens; derived from the application JWT secret so tokens stay app-scoped. */
  private getTokenSecret(): string {
    const authManager = (this.app as unknown as { authManager?: { jwt?: { getSecret?: () => string } } }).authManager;
    const secret = authManager?.jwt?.getSecret?.();
    return secret || process.env.APP_KEY || 'nocobase-previewer';
  }

  private getFileManager(): FileManagerPluginLike | undefined {
    return this.app.pm.get('file-manager') as unknown as FileManagerPluginLike | undefined;
  }

  /** Issues a URL that the preview service can fetch without a NocoBase session. */
  private registerPreviewUrlAction() {
    this.app.resourceManager.define({
      name: PREVIEWER_RESOURCE,
      actions: {
        [CREATE_PREVIEW_URL_ACTION]: async (ctx: ActionContextLike) => {
          const fileId = ctx.action.params.filterByTk ?? ctx.action.params.fileId;
          const collection =
            typeof ctx.action.params.collection === 'string' ? ctx.action.params.collection : DEFAULT_FILE_COLLECTION;

          if (fileId == null || fileId === '') {
            return ctx.throw(400, 'file id is required');
          }

          // Reading through the current repository applies the user's ACL, so a user cannot mint a token for a file
          // they are not allowed to read.
          const file = await ctx.db
            .getRepository(collection)
            .findOne({ filter: { id: fileId }, fields: FILE_FIELDS, context: ctx });
          if (!file) {
            return ctx.throw(404, 'file not found');
          }

          const token = signPreviewToken(this.getTokenSecret(), {
            fileId: String(fileId),
            collection,
            exp: Date.now() + getPreviewTokenTtlMs(),
          });

          // Relative URL: the client prefixes its own origin, which is the address the preview service must reach.
          ctx.body = {
            url: `${getProxyRoutePrefix()}/${encodeURIComponent(token)}/${encodeURIComponent(
              getPreviewFileName(file),
            )}`,
            expiresIn: Math.floor(getPreviewTokenTtlMs() / 1000),
          };
        },
      },
    });
  }

  /**
   * Streams the file for `/api/filePreviewerProxy/<token>/<filename>`. The route is mounted under the API base path
   * (the only prefix the gateway forwards to the app) but runs before the data source middleware, so the anonymous
   * request from the preview service never reaches the authentication and ACL stack: the signed token is the
   * authorization.
   */
  private registerProxyRoute() {
    const routePattern = new RegExp(`^${escapeRegExp(getProxyRoutePrefix())}/([^/]+)/([^/]+)$`);

    const handler = async (ctx: ProxyContextLike, next: () => Promise<unknown>) => {
      const matched = routePattern.exec(ctx.path || '');
      if (!matched) {
        return next();
      }

      let payload: ReturnType<typeof verifyPreviewToken>;
      try {
        payload = verifyPreviewToken(this.getTokenSecret(), decodeURIComponent(matched[1]));
      } catch (error) {
        this.app.logger.warn(`[file-previewer-pro] rejected preview route request: ${String(error)}`);
        return ctx.throw(403, 'invalid or expired preview token');
      }

      // The token already proves the requester was allowed to read this record, so the lookup bypasses ACL.
      const file = await ctx.db.getRepository(payload.collection).findOne({
        filter: { id: payload.fileId },
        fields: FILE_FIELDS,
      });
      if (!file) {
        return ctx.throw(404, 'file not found');
      }

      ctx.set('Cache-Control', 'private, max-age=300');

      const fileManager = this.getFileManager();
      if (!fileManager) {
        return ctx.throw(500, 'file manager plugin is not enabled');
      }
      try {
        const { stream, contentType } = await fileManager.getFileStream(file);
        const resolvedType = contentType || file.mimetype || 'application/octet-stream';
        if (isNormalizableSpreadsheet(file.extname)) {
          // kkFileView 5 lays spreadsheets out in the browser; hand it a workbook whose cells carry their references.
          const body = this.normalizeSpreadsheet(file, await readStreamToBuffer(stream));
          ctx.set('Content-Type', resolvedType);
          ctx.set('Content-Length', String(body.length));
          ctx.status = 200;
          ctx.body = body;
          return;
        }
        ctx.set('Content-Type', resolvedType);
        ctx.status = 200;
        ctx.body = stream;
        return;
      } catch (error) {
        this.app.logger.warn(`[file-previewer-pro] failed to stream file ${file.id}: ${String(error)}`);
      }
      // Fall back to the storage URL: presigned URLs of external object storage keep working for the preview service.
      const url = await fileManager.getFileURL(file);
      if (!url) {
        return ctx.throw(404, 'file not found');
      }
      ctx.redirect(url);
    };

    // `before: 'dataSource'` places the handler ahead of the API router (which lives in the data source middleware).
    this.app.use(handler as never, { tag: 'filePreviewerProxy', before: 'dataSource' });
  }

  /**
   * BaseMetas (and any client built on the JDK HTTP client, which defaults to HTTP/2) opens a download with an `h2c`
   * upgrade. Node hands those connections to the `upgrade` event instead of the request stack, and the gateway only
   * understands WebSocket upgrades there, so it drops the socket and the client fails with
   * "HTTP/1.1 header parser received no bytes". Answering with a plain HTTP/1.1 response declines the upgrade and the
   * client reads the body as usual, which is why this handler writes the file on the raw socket.
   */
  private registerUpgradeHandler() {
    if (typeof (Gateway as { registerWsHandler?: unknown }).registerWsHandler !== 'function') {
      return;
    }

    const routePattern = new RegExp(`^${escapeRegExp(getProxyRoutePrefix())}/([^/]+)/([^/]+)$`);

    const handler = (req: IncomingMessage, socket: Duplex, _head: Buffer, app: { db: ActionContextLike['db'] }) => {
      if (String(req.headers?.upgrade || '').toLowerCase() !== 'h2c') {
        return false;
      }
      const matched = routePattern.exec(getRequestPathname(req.url));
      if (!matched) {
        return false;
      }

      socket.on('error', () => {});

      // The gateway awaits whatever this returns, but its typings are synchronous, so the async work happens in a
      // helper that answers on the socket itself.
      this.answerPreviewUpgrade(decodeURIComponent(matched[1]), socket, app).catch((error) => {
        this.app.logger.warn(`[file-previewer-pro] failed to answer preview upgrade: ${String(error)}`);
        writePlainResponse(socket, 500, 'Internal Server Error');
      });
      return true;
    };

    Gateway.registerWsHandler(handler);
  }

  /** Answer one h2c upgrade request with the file bytes over the raw socket. */
  private async answerPreviewUpgrade(
    token: string,
    socket: Duplex,
    app: { db: ActionContextLike['db'] },
  ): Promise<void> {
    let payload: ReturnType<typeof verifyPreviewToken>;
    try {
      payload = verifyPreviewToken(this.getTokenSecret(), token);
    } catch (error) {
      this.app.logger.warn(`[file-previewer-pro] rejected preview route upgrade: ${String(error)}`);
      writePlainResponse(socket, 403, 'Forbidden');
      return;
    }

    const file = await app.db.getRepository(payload.collection).findOne({
      filter: { id: payload.fileId },
      fields: FILE_FIELDS,
    });
    if (!file) {
      writePlainResponse(socket, 404, 'Not Found');
      return;
    }

    const fileManager = this.getFileManager();
    if (!fileManager) {
      writePlainResponse(socket, 500, 'Internal Server Error');
      return;
    }

    try {
      const { stream, contentType } = await fileManager.getFileStream(file);
      const body = this.normalizeSpreadsheet(file, await readStreamToBuffer(stream));
      writePlainResponse(
        socket,
        200,
        'OK',
        {
          'Content-Type': contentType || file.mimetype || 'application/octet-stream',
          'Content-Length': String(body.length),
          'Cache-Control': 'private, max-age=300',
        },
        body,
      );
    } catch (error) {
      this.app.logger.warn(`[file-previewer-pro] failed to answer preview upgrade for ${file.id}: ${String(error)}`);
      writePlainResponse(socket, 502, 'Bad Gateway');
    }
  }

  /**
   * Hand kkFileView 5 a workbook its client-side parser can lay out: rows and cells get their `r` reference and inline
   * strings become plain values. Anything unexpected falls back to the original bytes.
   */
  private normalizeSpreadsheet(file: FileRecordLike, body: Buffer): Buffer {
    if (!isNormalizableSpreadsheet(file.extname)) {
      return body;
    }
    return normalizeWorkbook(body) || body;
  }
}

export default PluginFilePreviewerOfficeServer;
