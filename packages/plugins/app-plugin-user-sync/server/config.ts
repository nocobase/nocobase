import type { ConnectionMode } from '../shared/contracts.js';
import type { Values } from '../shared/values.js';

export interface SourceEntry {
  /** Set only in memory when the sealed fields could not be opened. */
  readonly unreadable?: true;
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
}
