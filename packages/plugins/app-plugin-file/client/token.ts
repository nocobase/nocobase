import type { FileUploadLimits } from '../shared/upload-limits.js';
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';
import type { ClientDriveDriverRegistry } from './drivers.js';
import type { ClientFileRepositoryManager } from './manager.js';
export const clientFileRepositoryManagerToken: ServiceToken<ClientFileRepositoryManager> =
  createServiceToken('clientFileRepositoryManager');

export const fileUploadLimitsToken: ServiceToken<FileUploadLimits> =
  createServiceToken<FileUploadLimits>('file.uploadLimits');

/**
 * What the drivers of plugins add to the file storage page: an icon, or a settings form of their own. Optional, since the
 * page renders any driver from the fields its server side declares. Register in a client provider's `boot()` with
 * `container.resolve(clientDriveDriversToken).register({...})` and call the returned function in `shutdown()`.
 */
export const clientDriveDriversToken: ServiceToken<ClientDriveDriverRegistry> =
  createServiceToken<ClientDriveDriverRegistry>('file.clientDriveDrivers');
