export type HostManagementErrorCode =
  | 'APP_OWNED_BY_OTHER_SCOPE'
  | 'BACKEND_UNAVAILABLE'
  | 'INVALID_SCOPE'
  | 'HOST_DRAINING'
  | 'DEPLOYMENT_SET_INVALID'
  | 'DEPLOYMENT_SET_REVISION_CONFLICT'
  | 'APP_NOT_FOUND'
  | 'BACKUP_NOT_FOUND'
  | 'BACKUP_UNSUPPORTED'
  | 'BACKUP_RETENTION_UNSUPPORTED'
  | 'BACKUP_COMMAND_UNAVAILABLE'
  | 'POSTGRES_SCHEMA_BACKUP_REQUIRED'
  | 'KINGBASE_SCHEMA_BACKUP_REQUIRED'
  | 'BACKUP_FAILED'
  | 'BACKUP_INCOMPLETE'
  | 'BACKUP_ARTIFACT_MISMATCH'
  | 'BACKUP_CONFIG_INVALID'
  | 'BACKUP_CONFIG_MISMATCH'
  | 'RESTORE_CONFIG_MISSING'
  | 'OPERATION_CONFLICT';

/**
 * An error with a stable code, which the IPC channel carries to the caller. A failed backup or restore carries the
 * code its command reported (`RESTORE_APP_RUNNING`, a database tool's failure) and what the command said about it.
 */

export class HostManagementError extends Error {
  constructor(
    message: string,
    public readonly code: HostManagementErrorCode | (string & {}),
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'HostManagementError';
  }
}
