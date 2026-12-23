import { errorToastOptions, useToaster } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useEffect, useRef } from 'react';

import { TABLE_VIEWS_NS } from '../../locales/namespace.js';
import type { TableSettingsSaveState } from './table-views.js';
import { viewErrorMessage } from './view-errors.js';

/**
 * Reports each finished save of a table's settings in one toast, which the next result replaces; a failed one offers
 * to retry. It follows the table, not the settings drawer: closing the drawer keeps the failure and its Retry, leaving
 * the table or switching to another removes them.
 */
export function useSaveToast({
  table,
  saveState,
  saveError,
  retrySave,
}: {
  /** The table's key: tables on the same page report separately. */
  readonly table: string;
  readonly saveState: TableSettingsSaveState;
  readonly saveError: unknown;
  readonly retrySave: () => void;
}): void {
  const { t } = useTranslation(TABLE_VIEWS_NS);
  const toaster = useToaster();
  const id = `table-settings-save:${table}`;
  // The state last reported, so that a new `t` (another language) does not repeat the toast.
  const reported = useRef(saveState);
  const failureShown = useRef(false);
  useEffect(() => {
    if (reported.current === saveState) return;
    reported.current = saveState;
    if (saveState === 'saving') return;
    // Also when the settings were reset ("idle"): there is nothing left to retry.
    toaster.close(id);
    failureShown.current = saveState === 'failed';
    if (saveState === 'saved') {
      toaster.show({
        id,
        type: 'success',
        title: t('tableViews.drawer.saved'),
      });
    } else if (saveState === 'failed') {
      toaster.show({
        ...errorToastOptions(saveError),
        id,
        type: 'error',
        title: viewErrorMessage(saveError, t),
        action: { label: t('tableViews.retry'), onClick: retrySave },
      });
    }
  }, [id, saveState, saveError, retrySave, t, toaster]);
  useEffect(
    () => () => {
      if (failureShown.current) toaster.close(id);
      failureShown.current = false;
    },
    [id, toaster],
  );
}
