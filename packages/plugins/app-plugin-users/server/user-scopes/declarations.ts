import {
  createServiceToken,
  type ServiceContainer,
  type ServiceToken,
} from '@nocobase/service-provider';

import {
  BUILT_IN_USER_SCOPE_DECLARATIONS,
  createUserScopeValidator,
  type UserScopeDeclaration,
  type UserScopeValidator,
} from './service.js';

const declarationsToken: ServiceToken<
  Map<string, UserScopeDeclaration<never>>
> = createServiceToken<Map<string, UserScopeDeclaration<never>>>(
  '@nocobase/app-plugin-users/user-scope-declarations',
);

/**
 * Declares a condition type from a provider's `register()`, so that commands which only register providers, such as
 * `nocobase approvals build`, can check conditions without starting the application or opening its database. The
 * plugins may register in any order. `userScopeServiceToken.register()` still provides the resolver in `boot()`.
 */
export function declareUserScope<TParams>(
  container: ServiceContainer,
  declaration: UserScopeDeclaration<TParams>,
): void {
  if (!container.has(declarationsToken))
    container.instance(declarationsToken, new Map());
  const types = container.resolve(declarationsToken);
  if (types.has(declaration.key))
    throw new Error(
      `User scope type "${declaration.key}" is already declared.`,
    );
  types.set(declaration.key, declaration as UserScopeDeclaration<never>);
}

/** The built-in types and every type declared so far. */
export function declaredUserScopes(
  container: ServiceContainer,
): UserScopeValidator {
  return createUserScopeValidator(
    new Map([
      ...BUILT_IN_USER_SCOPE_DECLARATIONS.map(
        (type) => [type.key, type] as const,
      ),
      ...(container.has(declarationsToken)
        ? container.resolve(declarationsToken)
        : []),
    ]),
  );
}
