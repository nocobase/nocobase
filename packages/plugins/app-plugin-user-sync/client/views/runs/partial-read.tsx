import { useTranslation } from '@nocobase/i18n/client';
import { InfoIcon } from 'lucide-react';
import type { ReactElement } from 'react';

import type { RunView } from '../../../shared/runs.js';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '../../components/ui/alert.js';
import { USER_SYNC_NAMESPACE } from '../../namespace.js';

/** How many of the unreadable items are named. */
const NAMED = 5;

/** Says that the source did not tell everything, so nobody can be called missing. */
export function PartialRead({
  run: { complete, issues },
}: {
  readonly run: Pick<RunView, 'complete' | 'issues'>;
}): ReactElement | null {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  if (complete) return null;
  return (
    <Alert>
      <InfoIcon />
      <AlertTitle>{t('sync.partialRead')}</AlertTitle>
      {issues.length ? (
        <AlertDescription className='wrap-anywhere'>
          {t(
            issues.length > NAMED
              ? 'sync.partialItemsMore'
              : 'sync.partialItems',
            {
              items: issues
                .slice(0, NAMED)
                .map(({ item }) => item)
                .join(t('outcome.separator')),
            },
          )}
        </AlertDescription>
      ) : null}
    </Alert>
  );
}
