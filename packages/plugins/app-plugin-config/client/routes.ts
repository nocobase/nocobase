import {
  defineSystemSettingsRoutes,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientSystemSettingsRoutesContribution,
} from '@nocobase/app-client/plugins';
import { Palette } from 'lucide-react';

import { APPEARANCE_PAGE_ACCESS } from '../shared/access.js';

/**
 * Interface and appearance, in the Application & appearance category of System settings: what everyone sees of the application, changed
 * through `/api/config/appearance`.
 */
export const appearanceRoutes: AppClientSystemSettingsRoutesContribution =
  defineSystemSettingsRoutes([
    {
      parent: SYSTEM_SETTINGS_CATEGORIES.application,
      name: 'appearance',
      path: '/appearance',
      auth: 'required',
      authz: APPEARANCE_PAGE_ACCESS,
      navigation: { title: 'sections.client.title', icon: Palette, order: 100 },
      breadcrumb: { title: 'sections.client.title' },
      componentLoader: () => import('./pages/settings/appearance.js'),
    },
  ]);
