import { AppCommand } from '@nocobase/app-cli';
import { Flags } from '@oclif/core';
import type { Interfaces } from '@oclif/core';

/** What `scheduler sync` returns, and the `result` of its `--json` document. */
export interface ScheduleSyncResult {
  readonly deprecated: true;
}

/**
 * @deprecated Schedules synchronize when the application starts: the Scheduler records every job registered with
 * `meta.visibility` and archives the ones no plugin registers any more. Kept so that scripts and the command list of
 * older applications keep working; it changes nothing.
 */
export default class ScheduleSync extends AppCommand {
  static override summary =
    'Deprecated: schedules now synchronize automatically when the application starts.';
  static override flags: {
    finalize: Interfaces.BooleanFlag<boolean>;
  } = {
    finalize: Flags.boolean({
      default: false,
      description: 'Ignored; removed schedules are archived automatically.',
    }),
  };

  public async run(): Promise<ScheduleSyncResult> {
    await this.parse(ScheduleSync);
    this.log(
      'Schedules now synchronize automatically when the application starts; `scheduler sync` is deprecated and did nothing.',
    );
    return { deprecated: true };
  }
}
