import { RunnerCommand } from '../../lib/command.ts';
import { selfCommand } from '../../lib/self.ts';
import { RunnerJournal, runService } from '../../core/service-runner.ts';
import { readSettings } from '../../lib/config.ts';
import { migrateService, SERVICE_ENV } from '../../core/service.ts';

export default class ServiceRun extends RunnerCommand {
  static override hidden = true;
  static override enableJsonFlag = false;
  async run(): Promise<never> {
    await this.parse(ServiceRun);
    // Keep the executable and version directory out of the process listing.
    process.title = 'nb-r-launcher';
    const log = new RunnerJournal(
      this.paths.logsDir,
      await readSettings(this.paths),
    );
    try {
      if (process.env[SERVICE_ENV] === '1') {
        try {
          const { serviceLabel } = await readSettings(this.paths);
          if (serviceLabel !== undefined) {
            const migrated = await migrateService(serviceLabel, {
              relaunch: selfCommand(),
            });
            if (migrated && process.platform === 'darwin') process.exit(0);
          }
        } catch (error) {
          log.write(
            `Service migration failed; continuing with the installed policy and retrying on the next start: ${String(error)}\n`,
          );
        }
      }
      const code = await runService({
        command: [...selfCommand(), 'start', '--foreground'],
        log,
        paths: this.paths,
      });
      process.exit(code);
    } catch (error) {
      log.write(`Service launcher failed: ${String(error)}\n`);
      throw error;
    }
  }
}
