import { resolveAppUrl, resolveAssetUrl } from '@nocobase/app-client';

/**
 * Where the browser loads a logo or icon from. A path below `/api` is served by the running application, such as an
 * image uploaded on Interface and appearance, so it follows the mount path; any other path is a file shipped in the
 * client build (`public/`), which follows the build's asset base, a CDN included. A URL is kept as it is.
 */
export function brandImageSrc(url: string): string {
  return /^\/api(?:[/?#]|$)/u.test(url)
    ? resolveAppUrl(url)
    : resolveAssetUrl(url);
}
