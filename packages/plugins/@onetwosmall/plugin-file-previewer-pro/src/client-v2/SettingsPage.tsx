/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import React from 'react';
import { useApp } from '@nocobase/client-v2';
import { PreviewerSettingsForm } from '../shared/PreviewerSettingsForm';
import { useT } from './locale';

/**
 * NocoBase 2.x settings page for the plugin. The page lives in `client-v2` only: in the v2 runtime this is the
 * single settings entry point, while the v1 runtime keeps its own page under `src/client`.
 */
export const SettingsPage: React.FC = () => {
  const app = useApp();
  const t = useT();

  return <PreviewerSettingsForm api={app.apiClient} t={t} />;
};

export default SettingsPage;
