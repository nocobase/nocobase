/** Brand images uploaded on Interface and appearance: what is accepted, and where they are served. */

/**
 * The route below `/api` that stores an image (`POST`) and, followed by its name, serves it (`GET`). It holds no `assets`
 * segment: the application host points every root-relative page URL with one at the build's own `assets/` directory, which
 * would break the browser tab icon the server writes into the page.
 */
export const APPEARANCE_ASSET_PATH: string = '/config/appearance/images';

/** The largest image accepted: 2 MB. */
export const APPEARANCE_ASSET_MAX_BYTES: number = 2 * 1024 * 1024;

export type AppearanceAssetExtension =
  'png' | 'jpg' | 'jpeg' | 'webp' | 'svg' | 'ico';

/** Each accepted extension, the type it is served as and the types a browser may send for it. */
export const APPEARANCE_ASSET_TYPES: Readonly<
  Record<
    AppearanceAssetExtension,
    { readonly type: string; readonly accept: readonly string[] }
  >
> = {
  png: { type: 'image/png', accept: ['image/png'] },
  jpg: { type: 'image/jpeg', accept: ['image/jpeg', 'image/pjpeg'] },
  jpeg: { type: 'image/jpeg', accept: ['image/jpeg', 'image/pjpeg'] },
  webp: { type: 'image/webp', accept: ['image/webp'] },
  svg: { type: 'image/svg+xml', accept: ['image/svg+xml'] },
  ico: {
    type: 'image/x-icon',
    accept: ['image/x-icon', 'image/vnd.microsoft.icon', 'image/ico'],
  },
};

/** The accepted extension of a file name, lowercased; undefined for any other. */
export function appearanceAssetExtension(
  name: string,
): AppearanceAssetExtension | undefined {
  const extension = /\.([a-z0-9]+)$/iu.exec(name)?.[1]?.toLowerCase();
  return extension && Object.hasOwn(APPEARANCE_ASSET_TYPES, extension)
    ? (extension as AppearanceAssetExtension)
    : undefined;
}
