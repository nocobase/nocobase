import type { MiddlewareHandler } from 'hono';
export function successor(legacy: boolean, basePath = ''): MiddlewareHandler {
  return async (context, next) => {
    if (legacy) {
      const path = context.req.path
        .replace(/(\/notifications)\/kinds(?=\/|$)/u, '$1/templates')
        .replace(/(\/templates\/[^/]+)\/template$/u, '$1')
        .replace(/(\/notifications)\/logs(?=\/|$)/u, '$1/dispatches');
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
