import type { MiddlewareHandler } from 'hono';
export function successor(legacy: boolean, basePath = ''): MiddlewareHandler {
  return async (context, next) => {
    if (legacy) {
      const path = context.req.path
        .replace(/\/kinds(?=\/|$)/u, '/templates')
        .replace(/(\/templates\/[^/]+)\/template$/u, '$1')
        .replace(/\/logs(?=\/|$)/u, '/dispatches');
      context.header('Deprecation', 'true');
      context.header(
        'Link',
        '<' +
          basePath.replace(/\/$/u, '') +
          path +
          '>; rel="successor-version"',
      );
    }
    await next();
  };
}
