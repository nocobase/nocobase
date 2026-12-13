import { pageAccess } from '@nocobase/app-client/plugins';
import type { AccessCheck } from '@nocobase/authorization/core/access';
/** Browser access only. Metadata requests separately require databaseExplorer/read. */
export const DATABASE_EXPLORER_ACCESS: AccessCheck<'page'> = pageAccess(
  'settings.databaseExplorer',
);
