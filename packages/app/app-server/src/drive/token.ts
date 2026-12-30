import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

import type {
  DriveDriverRegistry,
  NocoBaseDriveManager,
} from '@nocobase/drive';

export const driveManagerToken: ServiceToken<NocoBaseDriveManager> =
  createServiceToken<NocoBaseDriveManager>('@nocobase/drive/manager');

/**
 * The kinds of storage the application's disks can use: `fs`, `s3`, `oss` and what plugins add. A plugin registers its
 * driver in a server provider's `boot()` with `container.resolve(driveDriversToken).register({...})` and calls the
 * returned function in `shutdown()`. Its configuration is declared with `defineDriveDriverVariant()`.
 */
export const driveDriversToken: ServiceToken<DriveDriverRegistry> =
  createServiceToken<DriveDriverRegistry>('@nocobase/drive/drivers');
