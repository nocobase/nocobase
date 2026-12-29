import {
  defineAppConfig,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

import type { ConnectionMode } from '../shared/contracts.js';
import type { Values } from '../shared/values.js';

export const SOURCES_PATH = 'userSync.sources';

/** One entry of `userSync.sources`, as the configuration holds it. Empty settings are left out. */
export interface SourceEntry {
  readonly name: string;
  readonly sourceType: string;
  /** The type's name when the source was saved, shown while its plugin is not enabled. */
  readonly sourceTypeLabel?: string;
  readonly connectionMode: ConnectionMode;
  readonly authenticator?: string;
  /** The authenticator's name when the source was saved, shown once it is gone. */
  readonly authenticatorLabel?: string;
  /** Sealed as a whole: the framework does not know which settings of another plugin are secret. */
  readonly connection?: Values;
  readonly options?: Values;
  readonly users?: {
    readonly enabled?: boolean;
    readonly linkByUsername?: boolean;
    readonly linkByEmail?: boolean;
    readonly createAccounts?: boolean;
  };
  readonly departments?: {
    readonly enabled?: boolean;
    readonly parentId?: string;
    readonly createDepartment?: boolean;
    readonly departmentName?: string;
  };
  readonly createdAt?: string;
  /** A new random value at every save, so that two people cannot overwrite each other. */
  readonly version?: string;
  /** The sync confirmed last. Only a confirmation writes it, and no API takes or returns it. */
  readonly confirmedRunId?: string;
  /**
   * A new random value whenever the connection mode, the authenticator or the connection changes, in the same save. What
   * was read before stays over even once the old settings are back. No API takes or returns it.
   */
  readonly connectionVersion?: string;
}

export interface UserSyncConfig {
  readonly sources?: Readonly<Record<string, SourceEntry | undefined>>;
}

const COMMON = [
  'name',
  'sourceType',
  'sourceTypeLabel',
  'options',
  'users',
  'departments',
  'createdAt',
  'version',
  'confirmedRunId',
  'connectionVersion',
];

/** The `userSync` section. Sources are added on the settings page and take effect at once. */
export const userSyncConfig: AppConfigFactory<UserSyncConfig> =
  defineAppConfig<UserSyncConfig>({
    defaults: { sources: {} },
    dynamicEntries: {
      // One source with a broken setting must not keep the application, or another source, from starting.
      'sources.*': { keyPattern: '^[a-z0-9]{1,32}$', isolated: true },
    },
    variants: {
      'sources.*': {
        by: 'connectionMode',
        fields: {
          authenticator: [...COMMON, 'authenticator', 'authenticatorLabel'],
          standalone: [...COMMON, 'connection'],
        },
      },
    },
    writable: [
      'sources.*.connectionMode',
      'sources.*.name',
      'sources.*.sourceType',
      'sources.*.sourceTypeLabel',
      'sources.*.authenticator',
      'sources.*.authenticatorLabel',
      'sources.*.connection.**',
      'sources.*.options.**',
      'sources.*.users.*',
      'sources.*.departments.*',
      'sources.*.createdAt',
      'sources.*.version',
      'sources.*.confirmedRunId',
      'sources.*.connectionVersion',
    ],
    secret: ['sources.*.connection', 'sources.*.options'],
    fields: {
      'sources.*.name': { type: 'string', required: true },
      'sources.*.sourceType': { type: 'string', required: true },
      'sources.*.sourceTypeLabel': { type: 'string' },
      'sources.*.authenticator': {
        type: 'string',
        references: 'auth.authenticators',
      },
      'sources.*.authenticatorLabel': { type: 'string' },
      'sources.*.users.enabled': { type: 'boolean' },
      'sources.*.users.linkByUsername': { type: 'boolean' },
      'sources.*.users.linkByEmail': { type: 'boolean' },
      'sources.*.users.createAccounts': { type: 'boolean' },
      'sources.*.departments.enabled': { type: 'boolean' },
      'sources.*.departments.parentId': { type: 'string' },
      'sources.*.departments.createDepartment': { type: 'boolean' },
      'sources.*.departments.departmentName': { type: 'string' },
      'sources.*.createdAt': { type: 'string' },
      'sources.*.version': { type: 'string' },
      'sources.*.confirmedRunId': { type: 'string' },
      'sources.*.connectionVersion': { type: 'string' },
    },
    apply: { 'sources.**': 'live' },
  });
