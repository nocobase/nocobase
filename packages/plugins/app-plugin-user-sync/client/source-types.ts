import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';
import type { ComponentType } from 'react';

import type { SettingFieldView } from '../shared/contracts.js';

export interface UserSyncConnectionFormProps {
  /** The connection settings. A secret is always empty; leaving it empty keeps the saved one. */
  readonly value: Readonly<Record<string, unknown>>;
  readonly disabled?: boolean;
  readonly onChange: (value: Readonly<Record<string, unknown>>) => void;
  /** The `connectionFields` of the source type, with their texts in the user's language. */
  readonly fields: readonly SettingFieldView[];
  /** What is wrong, by path. The form shows it next to the field, which it marks with `aria-invalid`. */
  readonly problems: Readonly<Record<string, string>>;
  /** Paths of the secrets that are saved and may stay empty. */
  readonly savedSecrets: readonly string[];
  /** Why a field cannot be changed, by path, such as the external ID once data was written. */
  readonly lockedFields: Readonly<Record<string, string>>;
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
