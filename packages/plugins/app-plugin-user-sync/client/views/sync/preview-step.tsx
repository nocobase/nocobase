import { useTranslation } from '@nocobase/i18n/client';
import { CircleAlertIcon, InfoIcon } from 'lucide-react';
import type { ReactElement } from 'react';

import type { RunView } from '../../../shared/runs.js';
import { Alert, AlertDescription } from '../../components/ui/alert.js';
import { USER_SYNC_NAMESPACE } from '../../namespace.js';
import { DepartmentItems } from '../runs/department-items.js';
import { PartialRead } from '../runs/partial-read.js';
import { RunItems } from '../runs/run-items.js';
import type { Preview, SyncProcess } from './use-sync.js';

export function PreviewContent({
  sync,
  run,
  preview,
}: {
  readonly sync: SyncProcess;
  readonly run: RunView;
  readonly preview: Preview;
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  return (
    <>
      {sync.problem ? (
        <Alert variant='destructive'>
          <CircleAlertIcon />
          <AlertDescription>{sync.problem}</AlertDescription>
        </Alert>
      ) : null}
      {sync.outdated ? (
        <Alert role='status'>
          <InfoIcon />
          <AlertDescription>{t('preview.outdated')}</AlertDescription>
        </Alert>
      ) : null}
      <PartialRead run={run} />
      {/* Another preview starts over on the first page, without rows of the last one. */}
      <div key={preview.planVersion} className='space-y-6'>
        {run.syncDepartments ? (
          <DepartmentItems
            runId={run.id}
            planVersion={preview.planVersion}
            onOutdated={sync.reloadPreview}
          />
        ) : null}
        {run.syncUsers ? (
          <RunItems
            runId={run.id}
            planVersion={preview.planVersion}
            outcomeLabel={t('item.expected')}
            onOutdated={sync.reloadPreview}
          />
        ) : null}
      </div>
    </>
  );
}
