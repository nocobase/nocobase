import type {
  AuthenticatorEntry,
  AuthenticatorType,
  AuthenticatorTypeRegistry,
} from './types.js';

/** `changed` runs after a type is added or removed. */
export function createAuthenticatorTypeRegistry(
  changed: () => void = () => undefined,
): AuthenticatorTypeRegistry {
  const types = new Map<string, AuthenticatorType>();
  return {
    register<T extends AuthenticatorEntry>(definition: AuthenticatorType<T>) {
      const { type } = definition;
      if (types.has(type))
        throw new Error(`Authenticator type "${type}" is already registered.`);
      // `T` is what the type's configuration variant declares, which the configuration checks the entry against.
      const registered = definition as unknown as AuthenticatorType;
      types.set(type, registered);
      changed();
      return () => {
        if (types.get(type) !== registered) return;
        types.delete(type);
        changed();
      };
    },
    get: (type) => types.get(type),
    list: () => [...types.values()],
  };
}
