import { useTranslation } from '@nocobase/i18n/client';

import { PACKAGE_NAME } from '../../shared/names.js';

/**
 * The plugin's wording, in its own namespace (`client/locales`). An extension translates what it contributes in its
 * own namespace: it hands over finished text, or names its namespace on the contribution (`Operation.namespace`,
 * `CenterNavItemExtension.namespace`).
 */
export function useApprovalFlowsTranslation(): ReturnType<
  typeof useTranslation
> {
  return useTranslation(PACKAGE_NAME);
}

export type Translate = ReturnType<typeof useApprovalFlowsTranslation>['t'];

/** Words what an extension contributed in the namespace the contribution names, otherwise in this plugin's. */
export function useContributionTranslation(
  namespace: string | undefined,
): Translate {
  return useTranslation(namespace ?? PACKAGE_NAME).t;
}
