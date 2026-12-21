import { useUserScopeTypes } from '@nocobase/app-plugin-users/client';
import { useTranslation } from '@nocobase/i18n/client';
import { useCallback, useMemo } from 'react';

import { useApprovalSlots, type FlowDescriber } from '../extensions/slots.js';

/**
 * The title of a condition type registered with the Users plugin, such as another plugin's department leaders, in the
 * reader's language, or `undefined` for a key nobody registered.
 */
export function useScopeTitle(): (key: string) => string | undefined {
  const types = useUserScopeTypes();
  const { t } = useTranslation();
  return useCallback(
    (key: string) => {
      const def = types.find((entry) => entry.key === key);
      if (!def) return undefined;
      return def.titleI18nKey
        ? t(def.titleI18nKey, { ns: def.titleI18nNs, defaultValue: def.title })
        : def.title;
    },
    [types, t],
  );
}

/**
 * The describers wherever a flow is described: the extensions', then one naming the condition types registered with
 * the Users plugin by their titles, so a step reads "Department leaders" rather than its key.
 */
export function useFlowDescribers(): readonly FlowDescriber[] {
  const { flowDescribers } = useApprovalSlots();
  const scopeTitle = useScopeTitle();
  return useMemo(
    () => [...flowDescribers, { scopeLabel: (type) => scopeTitle(type) }],
    [flowDescribers, scopeTitle],
  );
}
