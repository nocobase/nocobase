import type { ReactElement } from 'react';

import { Alert, AlertDescription } from '#components/ui/alert';
import { Button } from '#components/ui/button';
import { useApprovalFlowsTranslation } from '#lib/i18n';

/** Says that the document changed while the viewer was typing; what they typed stays until they refresh. */
export function DocumentUpdated({
  onRefresh,
}: {
  readonly onRefresh: () => void;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  return (
    <Alert role='status' data-slot='approval-updated'>
      <AlertDescription className='flex flex-wrap items-center justify-between gap-2'>
        <span className='min-w-0'>{t('center.detail.updated')}</span>
        <Button
          size='sm'
          variant='outline'
          className='text-foreground'
          onClick={onRefresh}
        >
          {t('center.detail.refresh')}
        </Button>
      </AlertDescription>
    </Alert>
  );
}
