import type { BackupCapabilities } from '@nocobase/backup';
import { AppCommand } from '../../context.ts';

export default class BackupCapabilitiesCommand extends AppCommand {
  static override summary =
    'Report the installed backup and restore capabilities.';

  public async run(): Promise<BackupCapabilities> {
    await this.parse(BackupCapabilitiesCommand);
    // An older library can still provide create and restore without the capability query.
    const backup = await import('@nocobase/backup');
    const capabilities = backup.getBackupCapabilities?.() ?? {
      postgres: { schemaBackup: false, schemaRestore: false },
    };
    const { schemaBackup, schemaRestore } = capabilities.postgres;
    this.log(
      `PostgreSQL schema backup: ${schemaBackup}, schema restore: ${schemaRestore}`,
    );
    return capabilities;
  }
}
