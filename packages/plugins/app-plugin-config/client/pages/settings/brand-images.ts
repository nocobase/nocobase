/** How the brand images' addresses are read, as the Default template's shell reads them. */
import { resolveAssetUrl } from '@nocobase/app-client';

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

/** Where the browser loads an address from: a path below the application's mount path, anything else as it is. */
export function imageSrc(url: string): string {
  return url ? resolveAssetUrl(url) : '';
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
