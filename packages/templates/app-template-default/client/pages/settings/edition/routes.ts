import {
  defineSystemSettingsRoutes,
  pageAccess,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientRouteContribution,
} from '@nocobase/app-client/plugins';
import { BadgeCheck } from 'lucide-react';

/** System settings › System › Edition and support, which only Community applications register (`client/routes.ts`). */
const editionRoutes: AppClientRouteContribution = defineSystemSettingsRoutes([
  {
    parent: SYSTEM_SETTINGS_CATEGORIES.system,
    name: 'edition',
    path: '/edition',
    auth: 'required',
    authz: pageAccess('settings.edition'),
    navigation: {
      title: 'edition.title',
      description: 'edition.description',
      icon: BadgeCheck,
      order: 900,
    },
    breadcrumb: { title: 'edition.title' },
    componentLoader: () => import('./index.js'),
  },
]);

export default editionRoutes;
