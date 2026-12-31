import { useUserScopeDescriber } from '@nocobase/app-plugin-users/client';
import { useMemo } from 'react';

import { useApprovalSlots, type FlowDescriber } from '../extensions/slots.js';
import { useApprovalFlowsTranslation } from '../lib/i18n.js';

/**
 * Whom a condition of a type registered with the Users plugin names, such as another plugin's "Leaders of the
 * applicant's department", or the type's title without its parameters; `undefined` for a key nobody registered.
 */
export function useScopeDescriber(): (
  type: string,
  params?: unknown,
) => string | undefined {
  const { t } = useApprovalFlowsTranslation();
  return useUserScopeDescriber(t('admin.flowView.people.subject'));
}

/**
 * The describers wherever a flow is described: the extensions', then one naming the people of the condition types
 * registered with the Users plugin, so a step reads "Leaders of the applicant's department" rather than its key.
 * `fieldTitle` titles the form's fields for conditions that read one.
 */
export function useFlowDescribers(
  fieldTitle?: (name: string) => string,
): readonly FlowDescriber[] {
  const { flowDescribers } = useApprovalSlots();
  const describeScope = useScopeDescriber();
  return useMemo(
    () => [
      ...flowDescribers.map(({ scopeLabel, ...describer }) => ({
        ...describer,
        ...(scopeLabel
          ? {
              scopeLabel: (type: string, params: unknown) =>
                scopeLabel(type, params, fieldTitle),
            }
          : {}),
      })),
      { scopeLabel: describeScope },
    ],
    [flowDescribers, describeScope, fieldTitle],
  );
}
