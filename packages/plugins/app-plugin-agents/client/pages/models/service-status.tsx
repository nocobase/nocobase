import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

import { AgTag, type Tone } from '../../components/ag-tag.js';
import type { ServiceStatus } from '../../online/model.js';

const TONE: Readonly<Record<ServiceStatus, Tone>> = {
  on: 'green',
  failed: 'red',
  noKey: 'amber',
  noModels: 'amber',
  unchecked: 'grey',
  off: 'grey',
};

/** A service's state as a tag: answering, refused, missing something, never checked, or off. */
export function ServiceStatusTag({
  status,
}: {
  readonly status: ServiceStatus;
}): ReactElement {
  const { t } = useTranslation();
  return (
    <AgTag tone={TONE[status]} dot={status !== 'off'}>
      {t(`services.status.${status}`)}
    </AgTag>
  );
}
