import { useToaster } from '@nocobase/app-client';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { useManagementApi } from '../../hooks/use-management-api.js';
import { errorMessage } from '../../lib/errors.js';
import { useApprovalFlowsTranslation } from '../../lib/i18n.js';
import type { ApprovalFlowList } from '../../lib/management-api.js';
import type {
  ApprovalFlowOverview,
  ApprovalVersionView,
} from '../../../shared/management-views.js';

export interface ApprovalEnabled {
  readonly busy: boolean;
  readonly change: (enabled: boolean) => Promise<void>;
}

export function useApprovalEnabled(
  overview: ApprovalFlowOverview | undefined,
  reviewVersion: (version: ApprovalVersionView) => Promise<void>,
  beforeEnable?: () => Promise<boolean>,
): ApprovalEnabled {
  const { t } = useApprovalFlowsTranslation();
  const api = useManagementApi();
  const toaster = useToaster();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const change = async (enabled: boolean) => {
    if (busy || !overview) return;
    const { key } = overview;
    setBusy(true);
    try {
      if (enabled) {
        if (beforeEnable) {
          const proceed = await beforeEnable();
          if (!proceed) return;
        } else if (overview.currentVersion.state === 'pendingActivation') {
          await reviewVersion(overview.currentVersion);
          return;
        }
      }
      const settings = await api.settings(key);
      const saved = await api.patchSettings(key, {
        revision: settings.revision,
        currentVersionId: overview.currentVersion.id,
        enabled,
      });
      queryClient.setQueryData(['approvalFlows', 'settings', key], saved);
      queryClient.setQueryData<typeof overview>(
        ['approvalFlows', 'overview', key],
        (current) =>
          current?.currentVersion.id === overview.currentVersion.id
            ? { ...current, enabled: saved.enabled }
            : current,
      );
      queryClient.setQueryData<ApprovalFlowList>(
        ['approvalFlows', 'list'],
        (list) =>
          list && {
            ...list,
            flows: list.flows.map((row) =>
              row.key === key &&
              row.currentVersion.id === overview.currentVersion.id
                ? { ...row, enabled: saved.enabled }
                : row,
            ),
          },
      );
      await queryClient.invalidateQueries({ queryKey: ['approvalFlows'] });
    } catch (error) {
      toaster.show({ type: 'error', title: errorMessage(t, error) });
      await queryClient.invalidateQueries({ queryKey: ['approvalFlows'] });
    } finally {
      setBusy(false);
    }
  };
  return { busy, change };
}
