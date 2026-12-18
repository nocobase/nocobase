import { randomUUID } from 'node:crypto';

import { authenticationToken } from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import { driveManagerToken } from '@nocobase/app-server/drive';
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
import type {
  ServiceContainer,
  ServiceToken,
} from '@nocobase/service-provider';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { z } from 'zod';

import { appearanceAccess } from '../../shared/access.js';
import {
  APPEARANCE_ASSET_MAX_BYTES,
  APPEARANCE_ASSET_PATH,
  APPEARANCE_ASSET_TYPES,
  appearanceAssetExtension,
  type AppearanceAssetExtension,
} from '../../shared/assets.js';

import { ConfigAppearanceAssetSchema } from './schemas.js';

/** Where the brand images live on the default disk; nothing else is ever read from or written to it here. */
const PREFIX = 'appearance';
/** Room for the multipart boundary and part headers on top of the file itself. */
const ENVELOPE = 16 * 1024;
const FILE_PATTERN = /^[0-9a-f-]{36}\.(png|jpe?g|webp|svg|ico)$/u;
const tags = ['Config'];
const domain = 'config';

type DriveDisk = ReturnType<
  (typeof driveManagerToken extends ServiceToken<infer T> ? T : never)['use']
>;

/** The default disk, or undefined when the application has none it can use. */
export function appearanceDisk(
  container: ServiceContainer,
): DriveDisk | undefined {
  if (!container.has(driveManagerToken)) return undefined;
  try {
    return container.resolve(driveManagerToken).use();
  } catch {
    return undefined;
  }
}

function assetError(
  status: 'INVALID_ARGUMENT' | 'FAILED_PRECONDITION' | 'NOT_FOUND',
  reason: string,
  message: string,
  httpStatus?: 413 | 415,
): ApiError {
  return new ApiError({
    status,
    reason,
    domain,
    message,
    ...(httpStatus === undefined ? {} : { httpStatus }),
  });
}

const tooLarge = () =>
  assetError(
    'INVALID_ARGUMENT',
    'FILE_TOO_LARGE',
    `A brand image may have at most ${APPEARANCE_ASSET_MAX_BYTES / 1024 / 1024} MB.`,
    413,
  );

const startsWith = (bytes: Uint8Array, signature: readonly number[], at = 0) =>
  signature.every((byte, index) => bytes[at + index] === byte);

/**
 * Whether the bytes are an image of the kind the extension names, by its signature: a file renamed to look like an
 * image, such as an HTML page called `logo.png`, is refused.
 */
export function matchesSignature(
  bytes: Uint8Array,
  extension: AppearanceAssetExtension,
): boolean {
  switch (extension) {
    case 'png':
      return startsWith(
        bytes,
        [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
      );
    case 'jpg':
    case 'jpeg':
      return startsWith(bytes, [0xff, 0xd8, 0xff]);
    case 'webp':
      return (
        startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) &&
        startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)
      );
    case 'ico':
      return startsWith(bytes, [0x00, 0x00, 0x01, 0x00]);
    case 'svg': {
      // The root element has to be `svg`: past the XML declaration, processing instructions, comments and a doctype,
      // the first element is the document's root, so an XML document that only contains an `svg` is refused.
      let text = new TextDecoder()
        .decode(bytes.subarray(0, 4096))
        .replace(/^\uFEFF/u, '')
        .trimStart();
      for (;;) {
        const rest = text
          .replace(
            /^(?:<\?[\s\S]*?\?>|<!--[\s\S]*?-->|<!doctype\b[^>[]*(?:\[[\s\S]*?\])?\s*>)/iu,
            '',
          )
          .trimStart();
        if (rest === text) break;
        text = rest;
      }
      return /^<svg[\s/>]/iu.test(text);
    }
  }
}

/**
 * `POST /api/config/appearance/assets` stores a brand image on the application's default disk, and
 * `GET /api/config/appearance/assets/:file` serves it to anyone, signed in or not: the sign-in page, the browser tab and
 * other sites showing a shared link all load it. The images are never deleted here, so a value saved earlier, a draft
 * thrown away or a cached page keeps its picture.
 */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const { container } = app;
    if (
      !container.has(authenticationToken) ||
      !container.has(authorizationToken)
    )
      return new Hono();
    const { config } = app;
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);

    const router = new Hono<AuthorizationEnv>()
      .onError(apiErrorHandler)
      .post(
        APPEARANCE_ASSET_PATH,
        authentication.required({ scopedKeys: true }),
        authorization.middleware(),
        async (context, next) => {
          await context.get('authz').require(appearanceAccess('manage'));
          await next();
        },
        describeRoute({
          tags,
          summary: 'Upload a brand image',
          operationId: 'configUploadAppearanceAsset',
          description: `Stores one PNG, JPEG, WebP, SVG or ICO image of at most ${APPEARANCE_ASSET_MAX_BYTES / 1024 / 1024} MB, sent as the \`file\` field of a \`multipart/form-data\` body, on the application's default disk. The returned \`url\` is a path from the application's mount point; save it as a logo or the browser tab icon to use it. Nothing changes until it is saved, and an image is never deleted. Requires \`resource:config.appearance\` \`manage\`.`,
          requestBody: {
            required: true,
            content: {
              'multipart/form-data': {
                schema: {
                  type: 'object',
                  required: ['file'],
                  properties: { file: { type: 'string', format: 'binary' } },
                },
              },
            },
          },
          responses: {
            201: dataResponse(ConfigAppearanceAssetSchema),
            400: apiErrorResponse(
              400,
              'The body holds no image of an accepted type (`INVALID_FILE`), the application has no configuration store (`CONFIG_STORE_DISABLED`) or no disk to store it on (`DRIVE_UNAVAILABLE`).',
            ),
            413: apiErrorResponse(
              413,
              'The image or the body is too large (`FILE_TOO_LARGE`).',
            ),
            415: apiErrorResponse(
              415,
              'The body is not `multipart/form-data` (`UNSUPPORTED_MEDIA_TYPE`).',
            ),
            ...apiErrorResponses,
          },
        }),
        bodyLimit({
          maxSize: APPEARANCE_ASSET_MAX_BYTES + ENVELOPE,
          onError: () => {
            throw tooLarge();
          },
        }),
        async (context) => {
          if (config.status?.().store.name === 'none')
            throw assetError(
              'FAILED_PRECONDITION',
              'CONFIG_STORE_DISABLED',
              'The application has no configuration store, so a brand image cannot be saved here.',
            );
          const disk = appearanceDisk(container);
          if (!disk)
            throw assetError(
              'FAILED_PRECONDITION',
              'DRIVE_UNAVAILABLE',
              'The application has no default disk to store images on.',
            );
          if (
            !context.req
              .header('content-type')
              ?.toLowerCase()
              .startsWith('multipart/form-data')
          )
            throw assetError(
              'INVALID_ARGUMENT',
              'UNSUPPORTED_MEDIA_TYPE',
              'Expected multipart/form-data.',
              415,
            );
          let form: FormData;
          try {
            form = await context.req.raw.formData();
          } catch {
            throw assetError(
              'INVALID_ARGUMENT',
              'INVALID_FILE',
              'Invalid multipart body.',
            );
          }
          const files = form.getAll('file');
          const file = files[0];
          if (files.length !== 1 || !(file instanceof File))
            throw assetError(
              'INVALID_ARGUMENT',
              'INVALID_FILE',
              'Send exactly one image as the `file` field.',
            );
          if (file.size > APPEARANCE_ASSET_MAX_BYTES) throw tooLarge();
          const extension = appearanceAssetExtension(file.name);
          const bytes = new Uint8Array(await file.arrayBuffer());
          if (
            !extension ||
            (file.type !== '' &&
              !APPEARANCE_ASSET_TYPES[extension].accept.includes(file.type)) ||
            !matchesSignature(bytes, extension)
          )
            throw assetError(
              'INVALID_ARGUMENT',
              'INVALID_FILE',
              'Use a PNG, JPEG, WebP, SVG or ICO image.',
            );
          const name = `${randomUUID()}.${extension}`;
          await disk.put(`${PREFIX}/${name}`, bytes, {
            contentType: APPEARANCE_ASSET_TYPES[extension].type,
          });
          return context.json(
            { data: { url: `/api${APPEARANCE_ASSET_PATH}/${name}` } },
            201,
          );
        },
      )
      .get(
        `${APPEARANCE_ASSET_PATH}/:file`,
        describeRoute({
          tags,
          summary: 'Read a brand image',
          operationId: 'configGetAppearanceAsset',
          // The sign-in page, the browser tab icon and other sites' link previews load it without a session.
          security: [],
          'x-agent-read-opt-out':
            'A public image the application shell shows; there is nothing for the built-in Agent to read.',
          description:
            'Serves a brand image uploaded through `POST /api/config/appearance/assets`. Needs no session or API key. The file name never changes for other content, so the response may be cached for good; an SVG is served with a sandboxing Content Security Policy.',
          responses: {
            200: {
              description: 'The image.',
              content: Object.fromEntries(
                [
                  ...new Set(
                    Object.values(APPEARANCE_ASSET_TYPES).map(
                      ({ type }) => type,
                    ),
                  ),
                ].map((type) => [
                  type,
                  { schema: { type: 'string', format: 'binary' } },
                ]),
              ),
            },
            404: apiErrorResponse(
              404,
              'No brand image has that name (`APPEARANCE_ASSET_NOT_FOUND`).',
            ),
            500: apiErrorResponse(500),
          },
        }),
        apiValidator(
          'param',
          z.object({
            file: z.string().meta({
              description:
                'The image name the upload returned, such as `<uuid>.png`.',
            }),
          }),
        ),
        async (context) => {
          const { file } = context.req.valid('param');
          const notFound = () =>
            assetError(
              'NOT_FOUND',
              'APPEARANCE_ASSET_NOT_FOUND',
              'No brand image has this name.',
            );
          // The name is matched whole, so no other key of the disk, nor a path outside the prefix, can be asked for.
          const extension = FILE_PATTERN.test(file)
            ? appearanceAssetExtension(file)
            : undefined;
          const disk = extension ? appearanceDisk(container) : undefined;
          if (!extension || !disk) throw notFound();
          const key = `${PREFIX}/${file}`;
          if (!(await disk.exists(key))) throw notFound();
          const bytes = await disk.getBytes(key);
          const type = APPEARANCE_ASSET_TYPES[extension].type;
          context.header('Content-Type', type);
          context.header('Content-Length', String(bytes.byteLength));
          context.header('X-Content-Type-Options', 'nosniff');
          context.header(
            'Cache-Control',
            'public, max-age=31536000, immutable',
          );
          // An SVG opened on its own would run its scripts on the application's origin; sandboxed, it cannot.
          if (extension === 'svg')
            context.header(
              'Content-Security-Policy',
              "sandbox; default-src 'none'; style-src 'unsafe-inline'",
            );
          return context.body(bytes as Uint8Array<ArrayBuffer>);
        },
      );
    return new Hono().route('/', router);
  });

export default route;
