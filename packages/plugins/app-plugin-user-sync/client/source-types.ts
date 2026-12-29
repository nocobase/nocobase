import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';
import type { ComponentType } from 'react';

export interface UserSyncConnectionFormProps {
  /** The connection settings. A secret is always empty; leaving it empty keeps the saved one. */
  readonly value: Readonly<Record<string, unknown>>;
  readonly disabled?: boolean;
  readonly onChange: (value: Readonly<Record<string, unknown>>) => void;
}

/** The browser side of a sync source type. Only needed for a connection form of its own. */
export interface ClientUserSyncSourceType {
  /** The same as on the server. */
  readonly type: string;
  /** Without it the form is made from `connectionFields`. */
  readonly connectionForm?: () => Promise<{
    readonly default: ComponentType<UserSyncConnectionFormProps>;
  }>;
}

export interface ClientUserSyncSourceTypeRegistry {
  /** Adds a type and returns a function that removes it. */
  register(definition: ClientUserSyncSourceType): () => void;
  get(type: string): ClientUserSyncSourceType | undefined;
}

/** Where a source plugin registers its connection form, in `boot()` of a client service provider. */
export const clientUserSyncSourceTypesToken: ServiceToken<ClientUserSyncSourceTypeRegistry> =
  createServiceToken<ClientUserSyncSourceTypeRegistry>(
    '@nocobase/app-plugin-user-sync/client/source-types',
  );

export function createClientSourceTypeRegistry(): ClientUserSyncSourceTypeRegistry {
  const types = new Map<string, ClientUserSyncSourceType>();
  return {
    register(definition) {
      const { type } = definition;
      if (types.has(type))
        throw new Error(`Sync source type "${type}" is already registered.`);
      types.set(type, definition);
      return () => {
        if (types.get(type) === definition) types.delete(type);
      };
    },
    get: (type) => types.get(type),
  };
}
