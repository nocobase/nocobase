import type { RuntimeModuleBuild } from './compiler.js';

export interface RuntimeModuleResponseOptions {
  /**
   * Whether the build may be cached for good: a published version, whose hash names its content. A draft's build is
   * `no-store`, since only the people allowed to see the draft may fetch it.
   */
  readonly immutable: boolean;
  readonly method?: string;
}

/**
 * The response serving one file of a build, by its path after the build's hash: `<id>/steps/fin.js`. 404 for a file it
 * does not have, and for another id: the same source compiled otherwise, such as before the application's theme
 * changed, whose files this build does not hold.
 */
export function respondWithRuntimeModule(
  build: RuntimeModuleBuild,
  file: string,
  options: RuntimeModuleResponseOptions,
): Response {
  const prefix = `${build.id}/`;
  const content = file.startsWith(prefix)
    ? build.files.get(file.slice(prefix.length))
    : undefined;
  if (!content)
    return Response.json(
      {
        error: {
          code: 404,
          reason: 'NOT_FOUND',
          message: 'The module file does not exist.',
        },
      },
      { status: 404, headers: { 'cache-control': 'no-store' } },
    );
  const headers = new Headers({
    'content-type': content.contentType,
    'content-length': String(content.contents.byteLength),
    'cache-control': options.immutable
      ? 'public, max-age=31536000, immutable'
      : 'no-store',
    'x-content-type-options': 'nosniff',
  });
  return new Response(
    options.method === 'HEAD'
      ? null
      : (content.contents as Uint8Array<ArrayBuffer>),
    { headers },
  );
}
