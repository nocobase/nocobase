import { useTranslation } from '@nocobase/i18n/client';

import { ORGANIZATION_NAMESPACE } from '../../shared/access.js';

/** The business components' copy, under `business.*` in the plugin's namespace. */
export function useBusinessTranslation(): ReturnType<typeof useTranslation> {
  return useTranslation(ORGANIZATION_NAMESPACE);
}
