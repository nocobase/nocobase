/** How the brand images' addresses are read, as the Default template's shell reads them. */
import { resolveAppUrl, resolveAssetUrl } from '@nocobase/app-client';

/**
 * A logo or icon address the shell would show, by the Default template's rule (`imageUrl` in its
 * `client/lib/shell-config.ts`): a path served by the application, an `http(s)` URL or an inline image.
 */
export function imageUrl(value: unknown): string {
  const url = typeof value === 'string' ? value.trim() : '';
  return /^\/(?!\/)/u.test(url) ||
    /^https?:\/\//iu.test(url) ||
    /^data:image\//iu.test(url)
    ? url
    : '';
}

/**
 * Where the browser loads an address from, as the Default template's shell does (`brandImageSrc` in its
 * `client/lib/brand-image.ts`): a path below `/api`, such as an uploaded image, is served by the running application
 * below its mount path; any other path is a file shipped in the client build, which follows the build's asset base, a
 * CDN included; a URL is kept as it is.
 */
export function imageSrc(url: string): string {
  if (!url) return '';
  return /^\/api(?:[/?#]|$)/u.test(url)
    ? resolveAppUrl(url)
    : resolveAssetUrl(url);
}

export interface ResolvedLogo {
  readonly light: string;
  readonly dark: string;
  readonly mark: string;
  readonly markDark: string;
}

/**
 * The logos the shell shows, by the Default template's rule (`resolveLogo` in its `client/lib/shell-config.ts`): the
 * first of light, mark, dark and mark (dark) stands in for those not set. Undefined when none is set.
 */
export function resolveLogo(value: {
  readonly light: string;
  readonly dark: string;
  readonly mark: string;
  readonly markDark: string;
}): ResolvedLogo | undefined {
  const base = value.light || value.mark || value.dark || value.markDark;
  if (!base) return undefined;
  return {
    light: base,
    dark: value.dark || base,
    mark: value.mark || base,
    markDark: value.markDark || value.mark || value.dark || base,
  };
}

/**
 * What the shell draws behind the content, by the Default template's rule (`readWatermark` in its
 * `client/lib/shell-config.ts`): left out (or `true`, from earlier versions), the NocoBase watermark (`builtin`); an
 * image address, that image; empty (or `false`), none.
 */
export function resolveWatermark(value: unknown): string | undefined {
  if (value === undefined || value === null || value === true) return 'builtin';
  return imageUrl(value) || undefined;
}
