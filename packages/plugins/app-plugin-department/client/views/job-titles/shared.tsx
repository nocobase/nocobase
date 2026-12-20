import { useToaster } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useCallback, type ReactElement } from 'react';
import { useOutletContext } from 'react-router';

import { useConfirm } from '../../components/confirm.js';
import { useDepartmentApi, type JobTitle } from '../../lib/api.js';
import { describeError } from '../../lib/errors.js';
import { DEPARTMENT_NAMESPACE } from '../../namespace.js';

/** What the Job titles page hands its dialogs through `<Outlet context>`. */
export interface JobTitlesOutletContext {
  readonly reload: () => void;
  /** The job titles of the shown page, so a dialog opens at once with the row's numbers. */
  readonly rows: readonly JobTitle[];
}

export function useJobTitlesContext(): JobTitlesOutletContext {
  return (
    useOutletContext<JobTitlesOutletContext | undefined>() ?? {
      reload: () => {},
      rows: [],
    }
  );
}

/** "Current: 3 people · 2 departments", "No current holders · used before" or "No current holders". */
export function holdersText(
  t: (key: string, values?: Record<string, unknown>) => string,
  jobTitle: JobTitle,
): string {
  if (jobTitle.activeCount > 0)
    return t('jobTitle.holders', {
      count: jobTitle.activeCount,
      departments: jobTitle.departmentCount,
    });
  return jobTitle.everUsed
    ? t('jobTitle.noHoldersUsed')
    : t('jobTitle.noHolders');
}

/**
 * Enables or disables a job title, asking first when disabling one people currently hold (they keep it), and deletes a
 * job title nobody ever held after asking. Both refresh the list and report the result.
 */
export function useJobTitleActions(reload: () => void): {
  readonly setEnabled: (
    jobTitle: JobTitle,
    enabled: boolean,
  ) => Promise<boolean>;
  readonly remove: (jobTitle: JobTitle) => Promise<boolean>;
  readonly element: ReactElement;
} {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  const api = useDepartmentApi();
  const toaster = useToaster();
  const { confirm, element } = useConfirm();
  const fail = useCallback(
    (failure: unknown, name: string) => {
      const described = describeError(failure);
      toaster.show({
        type: 'error',
        title: t(described.key, { ...described.values, name }),
        requestId: described.requestId,
      });
    },
    [t, toaster],
  );
  const setEnabled = useCallback(
    async (jobTitle: JobTitle, enabled: boolean) => {
      if (
        !enabled &&
        jobTitle.activeCount > 0 &&
        !(await confirm({
          title: t('jobTitle.disableTitle', { name: jobTitle.name }),
          description: t('jobTitle.disableConfirm', {
            count: jobTitle.activeCount,
          }),
          confirmLabel: t('jobTitle.disable'),
        }))
      )
        return false;
      try {
        await api.updateJobTitle(jobTitle.id, { enabled });
        toaster.show({
          type: 'success',
          title: t(
            enabled ? 'jobTitle.enabledToast' : 'jobTitle.disabledToast',
            {
              name: jobTitle.name,
            },
          ),
        });
        reload();
        return true;
      } catch (failure) {
        fail(failure, jobTitle.name);
        return false;
      }
    },
    [api, confirm, fail, reload, t, toaster],
  );
  const remove = useCallback(
    async (jobTitle: JobTitle) => {
      if (
        !(await confirm({
          bottomOnMobile: true,
          title: t('jobTitle.deleteConfirm', { name: jobTitle.name }),
          description: t('jobTitle.deleteHint'),
          confirmLabel: t('common.delete'),
          destructive: true,
        }))
      )
        return false;
      try {
        await api.deleteJobTitle(jobTitle.id);
        toaster.show({
          type: 'success',
          title: t('jobTitle.deleted', { name: jobTitle.name }),
        });
        reload();
        return true;
      } catch (failure) {
        fail(failure, jobTitle.name);
        reload();
        return false;
      }
    },
    [api, confirm, fail, reload, t, toaster],
  );
  return { setEnabled, remove, element };
}
