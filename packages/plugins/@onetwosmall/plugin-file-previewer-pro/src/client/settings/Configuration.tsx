/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import React from 'react';
import { useAPIClient } from '@nocobase/client';
import { PreviewerSettingsForm } from '../../shared/PreviewerSettingsForm';
import { useT } from '../locale';

/**
 * v1 settings page. The form itself is shared with the v2 settings page; only the API client and the translation
 * entry point come from the current runtime.
 */
export const Configuration: React.FC = () => {
  const api = useAPIClient();
  const t = useT();

  return <PreviewerSettingsForm api={api} t={t} />;
};

export default Configuration;
