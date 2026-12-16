import type { OverriddenApiRoute } from '@nocobase/app-server/application';

/** What an anonymous request to one overridden endpoint was answered with. */
export interface AnonymousOverrideResponse {
  /** The endpoint's HTTP method, such as `PATCH`. */
  readonly method: string;
  /** The endpoint's path below the API prefix, as the override declares it, such as `/users/:userId`. */
  readonly path: string;
  /** The status the application answered with. */
  readonly status: number;
}

/** An application under test: what `createTestApp()` returns qualifies. */
export interface OverriddenApiRoutesTarget {
  readonly application: {
    readonly overriddenApiRoutes: readonly OverriddenApiRoute[];
  };
  readonly request: (path: string, init?: RequestInit) => Promise<Response>;
}

/** What stands in for every path parameter and wildcard: matched by a numeric constraint as well as by a plain one. */
const PARAMETER_PLACEHOLDER = '1';

/**
 * Sends one anonymous request, without a body, to every endpoint the application overrides
 * (`application.overriddenApiRoutes`, filled once it has started), with each path parameter replaced by a placeholder,
 * and returns what each was answered with. An override authenticates before anything else, so a test expects `401`
 * from every one that is not public on purpose:
 *
 * ```ts
 * expect((await requestOverriddenApiRoutesAnonymously(testApp)).filter(({ status }) => status !== 401)).toEqual([]);
 * ```
 */
export async function requestOverriddenApiRoutesAnonymously(
  app: OverriddenApiRoutesTarget,
): Promise<readonly AnonymousOverrideResponse[]> {
  const responses: AnonymousOverrideResponse[] = [];
  for (const { method, path } of app.application.overriddenApiRoutes) {
    const response = await app.request(concretePath(path), { method });
    // Only the status matters; reading the body releases the response.
    await response.arrayBuffer();
    responses.push({ method, path, status: response.status });
  }
  return responses;
}

/** `/users/:userId/roleScopes/:scope` becomes `/users/1/roleScopes/1`. */
function concretePath(path: string): string {
  return path
    .split('/')
    .map((segment) =>
      segment.startsWith(':') || segment === '*'
        ? PARAMETER_PLACEHOLDER
        : segment,
    )
    .join('/');
}
