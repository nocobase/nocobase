import { defineDriveConfig } from '@nocobase/app-server/drive';
import type { AppDriveConfig } from '@nocobase/drive';

const drive = defineDriveConfig(({ paths }) => {
  const disks: AppDriveConfig['disks'] = {
    local: {
      driver: 'fs',
      location: paths.storage(),
      visibility: 'private',
    },
  };
  return {
    default: 'local',
    disks,
  };
});

export default drive;
