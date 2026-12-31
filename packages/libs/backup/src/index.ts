/** Operations implemented by this copy of the backup engines, independent of an App or database. */
export interface BackupCapabilities {
  readonly kingbase: BackupCapabilities['postgres'];
  readonly postgres: {
    readonly schemaBackup: boolean;
    readonly schemaRestore: boolean;
  };
}

export function getBackupCapabilities(): BackupCapabilities {
  return {
    kingbase: { schemaBackup: true, schemaRestore: true },
    postgres: { schemaBackup: true, schemaRestore: true },
  };
}

export { BackupError } from './errors.js';
export {
  createBackup,
  assertBackupDatabasesIdle,
  inspectBackup,
  restoreBackup,
  verifyBackup,
} from './backup.js';
export type {
  BackupConnection,
  BackupDialect,
  BackupDisk,
  BackupManifest,
  BackupProblem,
  BackupReader,
  BackupServerType,
  BackupTable,
  BackupTarget,
  BackupTools,
  ConnectionManifest,
  CreateBackupOptions,
  CreateBackupResult,
  DiskManifest,
  FileReference,
  KeyFingerprint,
  KingbaseBackupConnection,
  MigrationFingerprint,
  MysqlBackupConnection,
  PostgresBackupConnection,
  RestoreBackupOptions,
  RestoreBackupResult,
  RestoreItem,
  ServerInfo,
  SnapshotInfo,
  SqliteBackupConnection,
  VerifyBackupOptions,
  VerifyBackupResult,
} from './types.js';
