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
    /** `app.publicOrigin`, such as `https://apps.example.com`, which makes the icon and the shared-link image full URLs. */
    readonly publicOrigin?: string;
  } = {},
): string {
  const branded = applyAppBranding(html, options.clientConfig, {
    mounted: options.publicBasePath !== undefined,
    publicBasePath: options.publicBasePath,
    publicOrigin: options.publicOrigin,
  });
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
 * carries it: `title` as the document title, `favicon` in place of the page's `icon` links (added to `head` when it has
 * none; `apple-touch-icon` and `mask-icon` stay), and the square mark of `logo` (its `mark`, else `light`, `dark` or
 * `markDark`; a string is every variant) as the image links shared to other sites show. An address the browser could
 * be tricked by is ignored: only a path served by the application, an `http(s)` URL and, for the icon, an inline image
 * are taken. A path is placed under the mount path like the page's own files; for the icon and the shared image it
 * becomes a full URL on `app.publicOrigin` when that is configured: other sites fetch the shared image, and a proxy in
 * front of the application may rewrite the page's root-relative URLs, such as one holding an `assets` segment, which
 * would otherwise point the icon at another file.
 */
function applyAppBranding(
  html: string,
  clientConfig: SpaClientConfigMap | undefined,
  location: BrandLocation,
): string {
  const app = clientConfig?.app;
  if (!isClientConfigMap(app)) return html;
  let result = html;
  const title = typeof app.title === 'string' ? app.title.trim() : '';
  if (title)
    result = result.replace(
      /<title>[^<]*<\/title>/iu,
      () => `<title>${escapeHtmlText(title)}</title>`,
    );
  const favicon = brandUrl(app.favicon, true, location, true);
  if (favicon) result = replaceIcons(result, favicon);
  const logo = app.logo;
  const share = brandUrl(
    isClientConfigMap(logo)
      ? [logo.mark, logo.light, logo.dark, logo.markDark].find(
          (value) => brandUrl(value, false, location, true) !== undefined,
        )
      : logo,
    false,
    location,
    true,
  );
  if (share)
    result = result.replace(
      /<meta\b[^>]*\b(?:property|name)=["'](?:og|twitter):image["'][^>]*>/giu,
      (tag) =>
        tag.replace(
          /\bcontent=(["'])[^"']*\1/iu,
          () => `content="${escapeHtmlAttribute(share)}"`,
        ),
    );
  return result;
}

interface BrandLocation {
  /** The page's relative URLs are pointed at the mount path. */
  readonly mounted: boolean;
  readonly publicBasePath?: string;
  readonly publicOrigin?: string;
}

/**
 * The first link whose `rel` holds the `icon` token becomes the configured icon and the others of its kind go; links
 * such as `apple-touch-icon` or `mask-icon` are a different token and stay. A page without one gets it right after the
 * `<head>` start tag, ahead of any script whose text could hold `</head>`. Matched with regular expressions rather than
 * an HTML parser, so only the ordinary spelling of a `<link rel="icon">` element (quoted or unquoted `rel`) is
 * recognized.
 */
function replaceIcons(html: string, href: string): string {
  const icon = `<link rel="icon" href="${escapeHtmlAttribute(href)}" />`;
  let replaced = false;
  const result = html.replace(/[ \t]*<link\b[^>]*>\s*/giu, (tag) => {
    // `rel` itself, preceded by the tag name or whitespace, so `data-rel` is not it.
    const match =
      /(?:<link|\s)rel\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/iu.exec(
        tag,
      );
    const rel = match?.[1] ?? match?.[2] ?? match?.[3] ?? '';
    if (!rel.toLowerCase().split(/\s+/u).includes('icon')) return tag;
    if (replaced) return '';
    replaced = true;
    return `${icon}\n`;
  });
  if (replaced) return result;
  return result.replace(/<head\b[^>]*>/iu, (open) => `${open}\n${icon}`);
}

function brandUrl(
  value: SpaClientConfigValue | undefined,
  allowInlineImage: boolean,
  location: BrandLocation,
  absolute: boolean,
): string | undefined {
  if (typeof value !== 'string') return undefined;
  const url = value.trim();
  if (/^\/(?![/\\])/u.test(url)) {
    if (absolute && location.publicOrigin) {
      const origin = location.publicOrigin.replace(/\/+$/u, '');
      const base = (location.publicBasePath ?? '')
        .trim()
        .replace(/^\/+|\/+$/gu, '');
      return `${origin}${base ? `/${base}` : ''}${url}`;
    }
    return location.mounted ? `.${url}` : url;
  }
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
