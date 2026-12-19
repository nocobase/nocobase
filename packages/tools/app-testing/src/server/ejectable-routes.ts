import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  ApiError,
  generateApiDocument,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { expect, it } from 'vitest';

interface AnonymousRouteOptions<App extends AppPluginApplication> {
  /** Operation IDs mapped to their files under the plugin root. */
  readonly units: Readonly<Record<string, string>>;
  readonly load: (file: string) => Promise<{
    readonly default: AppApiRouteContribution<App>;
  }>;
  readonly mounted: readonly unknown[] | undefined;
  readonly authentication?: object;
  readonly authorization?: object;
  /** Services read during mounting or by an intentionally public or independently authenticated route. */
  readonly fixtures?: ReadonlyMap<object, unknown>;
  readonly absent?: readonly object[];
  /** Documented exceptions with the expected response to the fixture's anonymous request. */
  readonly publicStatuses?: Readonly<Record<string, number>>;
  /** Protected operations that use their own credential check rather than the application auth middleware. */
  readonly independentAuthentication?: readonly string[];
  readonly hidden?: readonly string[];
}

/** Exercise each ejectable route in isolation, without the plugin's surrounding routers or a database. */
export function testEjectableRoutes<App extends AppPluginApplication>(
  options: AnonymousRouteOptions<App>,
): void {
  it.each(Object.entries(options.units))(
    'mounts %s alone with its own anonymous access policy',
    async (operationId, file) => {
      const { default: unit } = await options.load(file);
      expect(options.mounted).toContain(unit);

      let requiredAuthCalls = 0;
      const businessAccess: string[] = [];
      const blockBusinessAccess = new Proxy(
        {},
        {
          get(_target, property) {
            businessAccess.push(String(property));
            throw new Error(
              `Anonymous request reached service member ${String(property)}`,
            );
          },
        },
      );
      const passThrough =
        () => async (_context: unknown, next: () => Promise<void>) =>
          next();
      const app = {
        appName: 'ejectable-route-test',
        config: { get: () => undefined },
        paths: { rootDir: process.cwd(), server: () => process.cwd() },
        container: {
          has: (token: object) => !options.absent?.includes(token),
          resolve(token: object) {
            if (token === options.authentication) {
              return {
                required: () => () => {
                  requiredAuthCalls += 1;
                  throw new ApiError({
                    status: 'UNAUTHENTICATED',
                    reason: 'AUTHENTICATION_REQUIRED',
                    domain: 'authentication',
                    message: 'Sign in to continue.',
                  });
                },
                optional: passThrough,
              };
            }
            if (token === options.authorization) {
              return { middleware: passThrough };
            }
            return options.fixtures?.has(token)
              ? options.fixtures.get(token)
              : blockBusinessAccess;
          },
        },
      } as unknown as App;

      const router = await unit.createRouter(app);
      const endpoints = new Map(
        router.routes.map(({ method, path }) => [
          `${method} ${path}`,
          { method, path },
        ]),
      );
      expect(endpoints.size).toBe(1);
      const [{ method, path }] = [...endpoints.values()];
      expect(method).not.toBe('ALL');
      const response = await router.request(concretePath(path), {
        method,
        ...(method === 'GET' || method === 'HEAD'
          ? {}
          : { headers: { 'content-type': 'application/json' }, body: '{}' }),
      });
      expect(response.status).toBe(
        options.publicStatuses?.[operationId] ?? 401,
      );
      if (options.authentication)
        expect(requiredAuthCalls).toBe(
          options.publicStatuses?.[operationId] !== undefined ||
            options.independentAuthentication?.includes(operationId)
            ? 0
            : 1,
        );
      expect(businessAccess).toEqual([]);

      const document = await generateApiDocument(router, {
        info: { title: 'Ejectable route test', version: '1.0.0' },
      });
      const documented = Object.values(document.paths ?? {}).flatMap((entry) =>
        Object.values(entry ?? {}).map(
          (value) => (value as { operationId?: string }).operationId,
        ),
      );
      expect(documented).toEqual(
        options.hidden?.includes(operationId) ? [] : [operationId],
      );
    },
  );
}

/** Match even routes whose parameter has a numeric constraint. */
function concretePath(path: string): string {
  return path
    .split('/')
    .map((segment) => (segment.startsWith(':') ? '1' : segment))
    .join('/');
}
