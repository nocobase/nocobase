import type { BackupCapabilities } from '@nocobase/backup';
import { AppCommand } from '../../context.ts';

export default class BackupCapabilitiesCommand extends AppCommand {
  static override summary =
    'Report the installed backup and restore capabilities.';

  public async run(): Promise<BackupCapabilities> {
    await this.parse(BackupCapabilitiesCommand);
    // An older library can still provide create and restore without the capability query.
    const backup = await import('@nocobase/backup');
    const installed = backup.getBackupCapabilities?.();
    const unsupported = { schemaBackup: false, schemaRestore: false };
    const capabilities = {
      postgres: installed?.postgres ?? unsupported,
      kingbase: installed?.kingbase ?? unsupported,
    };
    const { schemaBackup, schemaRestore } = capabilities.postgres;
    this.log(
      `PostgreSQL schema backup: ${schemaBackup}, schema restore: ${schemaRestore}`,
    );
    this.log(
      `KingbaseES schema backup: ${capabilities.kingbase.schemaBackup}, schema restore: ${capabilities.kingbase.schemaRestore}`,
    );
    return capabilities;
  }
}
