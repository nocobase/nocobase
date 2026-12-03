import { useClientApplication } from '@nocobase/app-client';
import ProcurementPage from './index.js';
import ProcurementTableViewsPage from './table-views.js';

const TABLE_VIEWS = '@nocobase/app-plugin-table-views';

/**
 * The procurement list. It offers table settings only after `pnpm nocobase plugin register table-views`; until then the
 * page is the plain list and sends no table settings request.
 */
export default function ProcurementListPage() {
  const { runtime } = useClientApplication();
  return runtime.registeredPlugins?.some(
    (plugin) => plugin.packageName === TABLE_VIEWS,
  ) ? (
    <ProcurementTableViewsPage />
  ) : (
    <ProcurementPage />
  );
}
