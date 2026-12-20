import { useTranslation } from '@nocobase/i18n/client';

import { DEPARTMENT_NAMESPACE } from '../namespace.js';

/**
 * Translations bound to this plugin's namespace, since the public components render inside their consumer's scope.
 */
export function useDepartmentTranslation(): ReturnType<typeof useTranslation> {
  return useTranslation(DEPARTMENT_NAMESPACE);
}
