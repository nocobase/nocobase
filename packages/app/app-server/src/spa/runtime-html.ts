import type { SpaClientConfigMap, SpaClientConfigValue } from './types.js';

const runtimeConfigElementId = 'nocobase-runtime-config';
const defaultHtmlLocale = 'en-US';
const defaultHtmlLocaleMarker = `<html lang="${defaultHtmlLocale}">`;

/**
 * Renders what the browser needs into the page: the `lang` attribute, the page's relative URLs pointed at the mount
 * path, and the client configuration data block, ahead of the entry module so that module-level code can already read it. Nothing
 * is put on `window`: the configuration block is the client's only source of runtime values.
 */
export function injectSpaRuntimeHtml(
  html: string,
  options: {
    readonly clientConfig?: SpaClientConfigMap;
    readonly publicConfig?: SpaClientConfigMap;
    /** The path the application is mounted at, such as `/crm`, or `''` at the origin root. */
    readonly publicBasePath?: string;
  } = {},
): string {
  const branded = applyAppBranding(
    html,
    options.clientConfig,
    options.publicBasePath !== undefined,
  );
  const withUrls =
    options.publicBasePath === undefined
      ? branded
      : resolveRelativeUrls(branded, options.publicBasePath);
  // SPA templates provide this stable pre-runtime marker. The client keeps `lang` synchronized after it starts.
  const withLocale = withUrls.replace(
    defaultHtmlLocaleMarker,
    `<html lang="${escapeHtmlAttribute(readHtmlLocale(options.publicConfig ?? options.clientConfig))}">`,
  );
  const cleanHtml = stripExistingRuntimeConfig(withLocale);
  const configHtml = createSpaRuntimeConfigHtml(
    options.clientConfig ?? {},
    options.publicConfig,
  );
  const moduleScriptPattern = /<script\s+[^>]*type=["']module["'][^>]*>/i;
  const moduleScriptMatch = cleanHtml.match(moduleScriptPattern);
  if (moduleScriptMatch?.index === undefined) {
    return `${cleanHtml}\n${configHtml}`;
  }
  return `${cleanHtml.slice(0, moduleScriptMatch.index)}${configHtml}${cleanHtml.slice(moduleScriptMatch.index)}`;
}

/**
 * A build uses a relative base, so `index.html` names everything it references as `./…`: its entry chunk and
 * stylesheet under `./assets/`, and every file from `public/` at the path it has there, such as `./favicon.svg`. The
 * page is served for every route under the mount path, and against a deep route such as `/crm/admin/users` a
 * relative URL resolves to `/crm/admin/…`, so every `./` URL is pointed at the mount path here — `meta` content such
 * as `og:image` included, which Vite writes the same way. JavaScript chunks and CSS resolve against their own URLs and
 * need nothing.
 */
function resolveRelativeUrls(html: string, publicBasePath: string): string {
  const trimmed = publicBasePath.trim().replace(/^\/+|\/+$/g, '');
  const prefix = trimmed ? `/${trimmed}/` : '/';
  return html.replace(
    /(\s(?:src|href|content)\s*=\s*["'])\.\//giu,
    (_match, attribute: string) => `${attribute}${prefix}`,
  );
}

/**
 * The application's own brand from the `client.app` section, written into the page so the first response already
 * carries it: `title` as the document title, `favicon` in place of the page's icons, and the square mark of `logo`
 * (its `mark`, else `light`, `dark` or `markDark`; a string is every variant) as the image links shared to other sites
 * show. An address the browser could be tricked by is ignored: only a path served by the application, an `http(s)` URL
 * and, for the icon, an inline image are taken. A path becomes relative (`./…`) when the page's relative URLs are
 * pointed at the mount path, so it lands under that path like the page's own files.
 */
function applyAppBranding(
  html: string,
  clientConfig: SpaClientConfigMap | undefined,
  mounted: boolean,
): string {
  const app = clientConfig?.app;
  if (!isClientConfigMap(app)) return html;
  let result = html;
  const title = typeof app.title === 'string' ? app.title.trim() : '';
  if (title)
    result = result.replace(
      /<title>[^<]*<\/title>/iu,
      `<title>${escapeHtmlText(title)}</title>`,
    );
  const favicon = brandUrl(app.favicon, true, mounted);
  if (favicon) {
    let replaced = false;
    result = result.replace(
      /[ \t]*<link\b[^>]*\brel=["'][^"']*\bicon\b[^"']*["'][^>]*>\s*/giu,
      () => {
        if (replaced) return '';
        replaced = true;
        return `<link rel="icon" href="${escapeHtmlAttribute(favicon)}" />\n`;
      },
    );
  }
  const logo = app.logo;
  const share = brandUrl(
    isClientConfigMap(logo)
      ? [logo.mark, logo.light, logo.dark, logo.markDark].find(
          (value) => brandUrl(value, false, mounted) !== undefined,
        )
      : logo,
    false,
    mounted,
  );
  if (share)
    result = result.replace(
      /<meta\b[^>]*\b(?:property|name)=["'](?:og|twitter):image["'][^>]*>/giu,
      (tag) =>
        tag.replace(
          /\bcontent=(["'])[^"']*\1/iu,
          `content="${escapeHtmlAttribute(share)}"`,
        ),
    );
  return result;
}

function brandUrl(
  value: SpaClientConfigValue | undefined,
  allowInlineImage: boolean,
  mounted: boolean,
): string | undefined {
  if (typeof value !== 'string') return undefined;
  const url = value.trim();
  if (/^\/(?![/\\])/u.test(url)) return mounted ? `.${url}` : url;
  if (/^https?:\/\//iu.test(url)) return url;
  if (allowInlineImage && /^data:image\//iu.test(url)) return url;
  return undefined;
}

function escapeHtmlText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function readHtmlLocale(clientConfig: SpaClientConfigMap | undefined): string {
  const i18nConfig = clientConfig?.i18n;
  if (!isClientConfigMap(i18nConfig)) {
    return defaultHtmlLocale;
  }

  const configuredLocale = i18nConfig.defaultLocale;
  if (typeof configuredLocale !== 'string') {
    return defaultHtmlLocale;
  }

  const locale = configuredLocale.trim();
  if (!locale) {
    return defaultHtmlLocale;
  }

  try {
    Intl.getCanonicalLocales(locale);
    return locale;
  } catch {
    return defaultHtmlLocale;
  }
}

function isClientConfigMap(
  value: SpaClientConfigMap[string] | undefined,
): value is SpaClientConfigMap {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function escapeHtmlAttribute(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function escapeScriptJson(value: string): string {
  return value
    .replace(/</g, '\\u003C')
    .replace(/>/g, '\\u003E')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function stripExistingRuntimeConfig(html: string): string {
  const pattern = new RegExp(
    `<script\\s+[^>]*id=["']${runtimeConfigElementId}["'][^>]*>[\\s\\S]*?<\\/script>\\s*`,
    'gi',
  );
  return html.replace(pattern, '');
}

function createSpaRuntimeConfigHtml(
  config: SpaClientConfigMap,
  publicConfig: SpaClientConfigMap | undefined,
): string {
  return `<script id="${runtimeConfigElementId}" type="application/json">${escapeScriptJson(
    JSON.stringify(
      publicConfig === undefined
        ? { version: 1, config }
        : { version: 1, config, public: publicConfig },
    ),
  )}</script>\n`;
}
