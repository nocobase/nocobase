import { Args, Flags } from '@oclif/core';
import type { Interfaces } from '@oclif/core';
import { BackupError, restoreBackup } from '@nocobase/backup';
import type { RestoreBackupResult } from '@nocobase/backup';
import { resolveAppBackupTarget } from '@nocobase/app-server';
import { AppCommand } from '../../context.ts';
import { runBackupCommand } from '../../lib/backup-command.ts';

export default class BackupRestore extends AppCommand {
  static override summary =
    'Restore an application backup while the application is stopped.';
  static override args: { file: Interfaces.Arg<string> } = {
    file: Args.string({
      required: true,
      description: 'Application backup archive.',
    }),
  };
  static override flags: {
    sha256: Interfaces.OptionFlag<string | undefined>;
    connection: Interfaces.OptionFlag<string[] | undefined>;
    'allow-partial': Interfaces.BooleanFlag<boolean>;
    'files-only': Interfaces.BooleanFlag<boolean>;
  } = {
    sha256: Flags.string({
      description: 'Expected SHA-256 of the complete archive.',
    }),
    connection: Flags.string({
      multiple: true,
      description: 'Restore only these database connections.',
    }),
    'allow-partial': Flags.boolean({
      description: 'Permit restoring only the selected database connections.',
    }),
    'files-only': Flags.boolean({
      description:
        'Restore only local files. Full archives still require database compatibility checks.',
    }),
  };

  public async run(): Promise<RestoreBackupResult> {
    const { args, flags } = await this.parse(BackupRestore);
    const result = await runBackupCommand((signal) =>
      this.withApp(async ({ app, env }) => {
        const tenant = Boolean(env.NOCOBASE_TENANT_ID);
        const filesOnly = flags['files-only'];
        const target = await resolveAppBackupTarget(app, { filesOnly, tenant });
        const options = {
          sha256: flags.sha256,
          connections: flags.connection,
          allowPartial: flags['allow-partial'],
          filesOnly,
          signal,
        };
        try {
          return await restoreBackup(args.file, target, options);
        } catch (error) {
          // Legacy full archives need matching connections for preflight and file reference checks.
          // This error precedes staging. Host files-only verification rejects dumps before shutdown.
          if (
            !filesOnly ||
            !(error instanceof BackupError) ||
            error.code !== 'RESTORE_CONNECTION_MISSING'
          )
            throw error;
          const { connections } = await resolveAppBackupTarget(app, { tenant });
          return restoreBackup(args.file, { ...target, connections }, options);
        }
      }),
    );
    for (const entry of result.connections)
      this.log(`Database ${entry.name}: ${entry.status}.`);
    for (const entry of result.disks)
      this.log(`Disk ${entry.name}: ${entry.status}.`);
    if (result.missingFiles.length) {
      this.setStatus('partial-success');
      for (const file of result.missingFiles)
        this.warn(`Referenced file is missing: ${file.disk}/${file.key}`);
    }
    return result;
  }
}
