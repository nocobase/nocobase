import { useToaster } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useCallback, type ReactElement } from 'react';
import { useOutletContext } from 'react-router';

import { useConfirm } from '../../components/confirm.js';
import { useDepartmentApi, type Position } from '../../lib/api.js';
import { describeError } from '../../lib/errors.js';
import { DEPARTMENT_NAMESPACE } from '../../namespace.js';

/** What the Positions page hands its dialogs through `<Outlet context>`. */
export interface PositionsOutletContext {
  readonly reload: () => void;
  /** The positions of the shown page, so a dialog opens at once with the row's numbers. */
  readonly rows: readonly Position[];
}

export function usePositionsContext(): PositionsOutletContext {
  return (
    useOutletContext<PositionsOutletContext | undefined>() ?? {
      reload: () => {},
      rows: [],
    }
  );
}

/** "Current: 3 people · 2 departments", "No current holders · used before" or "No current holders". */
export function holdersText(
  t: (key: string, values?: Record<string, unknown>) => string,
  position: Position,
): string {
  if (position.activeCount > 0)
    return t('position.holders', {
      count: position.activeCount,
      departments: position.departmentCount,
    });
  return position.everUsed
    ? t('position.noHoldersUsed')
    : t('position.noHolders');
}

/**
 * Enables or disables a position, asking first when disabling one people currently hold (they keep it), and deletes a
 * position nobody ever held after asking. Both refresh the list and report the result.
 */
export function usePositionActions(reload: () => void): {
  readonly setEnabled: (
    position: Position,
    enabled: boolean,
  ) => Promise<boolean>;
  readonly remove: (position: Position) => Promise<boolean>;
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
    async (position: Position, enabled: boolean) => {
      if (
        !enabled &&
        position.activeCount > 0 &&
        !(await confirm({
          title: t('position.disableTitle', { name: position.name }),
          description: t('position.disableConfirm', {
            count: position.activeCount,
          }),
          confirmLabel: t('position.disable'),
        }))
      )
        return false;
      try {
        await api.updatePosition(position.id, { enabled });
        toaster.show({
          type: 'success',
          title: t(
            enabled ? 'position.enabledToast' : 'position.disabledToast',
            {
              name: position.name,
            },
          ),
        });
        reload();
        return true;
      } catch (failure) {
        fail(failure, position.name);
        return false;
      }
    },
    [api, confirm, fail, reload, t, toaster],
  );
  const remove = useCallback(
    async (position: Position) => {
      if (
        !(await confirm({
          bottomOnMobile: true,
          title: t('position.deleteConfirm', { name: position.name }),
          description: t('position.deleteHint'),
          confirmLabel: t('common.delete'),
          destructive: true,
        }))
      )
        return false;
      try {
        await api.deletePosition(position.id);
        toaster.show({
          type: 'success',
          title: t('position.deleted', { name: position.name }),
        });
        reload();
        return true;
      } catch (failure) {
        fail(failure, position.name);
        reload();
        return false;
      }
    },
    [api, confirm, fail, reload, t, toaster],
  );
  return { setEnabled, remove, element };
}
