import type { Env, Hono } from 'hono';

/** Mount an endpoint on the relative router used by the standalone harness. */
export function mountEndpoint<E extends Env>(
  router: Hono<E>,
  endpoint: Hono<E>,
  prefix: string,
): void {
  for (const route of endpoint.routes)
    route.path = route.path.slice(prefix.length) || '/';
  router.route('/', endpoint);
}
