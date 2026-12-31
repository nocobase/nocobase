import type { ComponentType } from 'react';

import type {
  DiskDriverDescription,
  DiskFieldValue,
} from '../shared/storage.js';

/** Values being typed, by field path. A number may still be the text of its input; null removes a saved credential. */
export type DiskFormValues = Readonly<Record<string, DiskFieldValue | null>>;

/** What a driver's own settings form is given. It renders the fields only; the dialog owns the rest. */
export interface DiskSettingsFormProps {
  /** The driver with its fields, as the server describes it. */
  readonly driver: DiskDriverDescription;
  /** The name of the disk, empty until it is typed. */
  readonly name: string;
  /** Whether the disk is being added; the driver's `immutable` fields cannot change afterwards. */
  readonly creating: boolean;
  readonly values: DiskFormValues;
  /** Changes one field, by its path. */
  readonly onChange: (path: string, value: DiskFieldValue | null) => void;
  /** Which credentials are saved. Their values are never sent to the browser; an empty input keeps them. */
  readonly secrets: Readonly<Record<string, boolean>>;
  /** What is wrong with a field, by path, in the reader's language. */
  readonly errors: Readonly<Record<string, string>>;
  /** Whether a field cannot be changed now: while saving, or because it is fixed. */
  readonly isDisabled: (path: string) => boolean;
}

/** What a driver adds to the file storage page. */
export interface ClientDriveDriver {
  /** The driver's name, as the server registers it. */
  readonly driver: string;
  readonly icon?: ComponentType<{ readonly className?: string }>;
  /** Replaces the form made from the driver's `fields`. Loaded when it is first shown. */
  readonly settingsForm?: () => Promise<{
    readonly default: ComponentType<DiskSettingsFormProps>;
  }>;
}

export interface ClientDriveDriverRegistry {
  /** Adds what a driver shows and returns a function that removes it. */
  register(driver: ClientDriveDriver): () => void;
  get(driver: string): ClientDriveDriver | undefined;
}

export function createClientDriveDriverRegistry(): ClientDriveDriverRegistry {
  const drivers = new Map<string, ClientDriveDriver>();
  return {
    register(definition) {
      const { driver } = definition;
      if (drivers.has(driver))
        throw new Error(
          `The page already has a registration for the Drive driver "${driver}".`,
        );
      drivers.set(driver, definition);
      return () => {
        if (drivers.get(driver) === definition) drivers.delete(driver);
      };
    },
    get: (driver) => drivers.get(driver),
  };
}
