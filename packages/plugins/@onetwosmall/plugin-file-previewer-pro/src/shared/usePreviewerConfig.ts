/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { useEffect, useState } from 'react';
import {
  ensurePreviewerConfig,
  getCachedConfig,
  type FilePreviewerConfig,
  type PreviewerConfigApiClient,
} from './config';

/**
 * Read the settings for rendering and refresh them once per session.
 *
 * The plugin cannot load the settings at boot time: the client starts while the user is still anonymous and reading
 * the settings resource requires an authenticated user. Loading lazily here guarantees that a preview opened after
 * sign-in always uses the configured mode instead of the defaults.
 */
export const usePreviewerConfig = (api: PreviewerConfigApiClient): FilePreviewerConfig => {
  const [config, setConfig] = useState<FilePreviewerConfig>(getCachedConfig);

  useEffect(() => {
    let active = true;
    ensurePreviewerConfig(api)
      .then((next) => {
        if (active) {
          setConfig(next);
        }
      })
      .catch((error) => {
        console.warn('[file-previewer-pro] failed to refresh settings', error);
      });
    return () => {
      active = false;
    };
  }, [api]);

  return config;
};
