import { SchedulesContent } from '@nocobase/app-plugin-scheduler/client/page-kit';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

/** Compose the SchedulesPage route. */
export default function SchedulesPage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-scheduler');
  return <SchedulesContent t={t} />;
}
