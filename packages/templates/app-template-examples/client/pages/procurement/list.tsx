import { lazy, Suspense } from 'react';
import { useClientApplication } from '@nocobase/app-client';
import { TABLE_VIEWS_PLUGIN } from '../../../shared/procurement-table.js';
import ProcurementPage from './index.js';

// Loaded only after `pnpm nocobase plugin register table-views`, so the plain list never loads the plugin.
const ProcurementTableViewsPage = lazy(() => import('./table-views.js'));

/**
 * The procurement list. It offers table settings only after `pnpm nocobase plugin register table-views`; until then the
 * page is the plain list and sends no table settings request.
 */
export default function ProcurementListPage() {
  const { runtime } = useClientApplication();
  return runtime.registeredPlugins?.some(
    (plugin) => plugin.packageName === TABLE_VIEWS_PLUGIN,
  ) ? (
    <Suspense fallback={null}>
      <ProcurementTableViewsPage />
    </Suspense>
  ) : (
    <ProcurementPage />
  );
}
