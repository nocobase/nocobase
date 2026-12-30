import { useService } from '@nocobase/app-client';
import { Cloud, HardDrive } from 'lucide-react';
import type { ReactElement } from 'react';

import { clientDriveDriversToken } from '../../token.js';

/** A driver's icon: the one its plugin registered, else one for a local disk or a remote storage. */
export function DriverIcon({
  driver,
  className,
}: {
  readonly driver: string;
  readonly className?: string;
}): ReactElement {
  const registered = useService(clientDriveDriversToken).get(driver)?.icon;
  const Icon = registered ?? (driver === 'fs' ? HardDrive : Cloud);
  return (
    <span aria-hidden='true' className='contents'>
      <Icon className={className} />
    </span>
  );
}
