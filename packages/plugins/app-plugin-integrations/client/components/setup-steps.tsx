import { useTranslation } from '@nocobase/i18n/client';
import { ChevronRightIcon } from 'lucide-react';
import type { ReactElement } from 'react';

import { INTEGRATIONS_NS } from '../constants.js';
import type { IntegrationSetupStepsProps } from '@nocobase/integrations/client';

export type { IntegrationSetupStepsProps };

/** An integration's setup steps under a "Setup steps" heading that folds them away once the connection is saved. */
export function IntegrationSetupSteps({
  defaultOpen = true,
  children,
}: IntegrationSetupStepsProps): ReactElement {
  const { t } = useTranslation(INTEGRATIONS_NS);
  return (
    <details className='group/setup' open={defaultOpen}>
      <summary className='flex w-fit cursor-pointer list-none items-center gap-1 rounded-sm text-sm font-medium outline-none select-none focus-visible:ring-[3px] focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden'>
        <ChevronRightIcon className='size-4 text-muted-foreground transition-transform group-open/setup:rotate-90' />
        {t('form.setupSteps')}
      </summary>
      <div className='pt-2'>{children}</div>
    </details>
  );
}
