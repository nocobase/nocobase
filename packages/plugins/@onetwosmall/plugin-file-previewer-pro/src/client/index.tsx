/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import React, { useMemo } from 'react';

// @ts-ignore
import pkg from './../../package.json';
import { Plugin, attachmentFileTypes, lazy, useAPIClient } from '@nocobase/client';
import { filePreviewTypes, wrapWithModalPreviewer } from '@nocobase/plugin-file-manager/client';
import { getCachedConfig } from '../shared/config';
import { getPreviewState, shouldPreviewFile, type OfficePreviewFile } from '../shared/filePreview';
import { usePreviewerConfig } from '../shared/usePreviewerConfig';
import { usePreviewFileUrl } from '../shared/usePreviewFileUrl';
import { InlinePreviewer } from './components/InlinePreviewer';
import { PreviewerModal } from './components/PreviewerModal';
import { useT } from './locale';

const { Configuration } = lazy(() => import('./settings/Configuration'), 'Configuration');

interface AttachmentPreviewerProps {
  index: number | null;
  list: OfficePreviewFile[];
  onSwitchIndex: (index: number | null) => void;
}

function AttachmentFilePreviewer({ index, list, onSwitchIndex }: AttachmentPreviewerProps) {
  const t = useT();
  const api = useAPIClient();
  const config = usePreviewerConfig(api);
  const file = list[index ?? 0];
  // Private storages need a token-protected proxy URL, otherwise the preview service cannot read the file.
  const fileUrl = usePreviewFileUrl(api, file);
  const { url, warnings, iframeError } = useMemo(() => getPreviewState(file, config, fileUrl), [file, config, fileUrl]);

  return (
    <PreviewerModal
      index={index}
      file={file}
      url={url}
      warnings={warnings}
      iframeError={iframeError}
      onSwitchIndex={onSwitchIndex}
      t={t}
    />
  );
}

/**
 * NocoBase 1.x (legacy) client entry. The v2 runtime loads `src/client-v2` instead, so this file must not reference
 * any v2-only API such as `app.flowEngine`.
 */
export class PluginFilePreviewerOfficeClient extends Plugin {
  async load() {
    // The settings are loaded lazily by the previewers: reading them here would run before sign-in and be rejected.
    this.app.pluginSettingsManager.add('filePreviewerPro', {
      icon: 'FileTextOutlined',
      title: `{{t("File Previewer Pro", { ns: "${pkg.name}" })}}`,
      Component: Configuration,
      aclSnippet: 'pm.file-previewer-pro.configuration',
    });

    attachmentFileTypes.add({
      match: (file: OfficePreviewFile) => shouldPreviewFile(file, getCachedConfig()),
      Previewer: AttachmentFilePreviewer,
    });

    filePreviewTypes.add({
      match: (file: OfficePreviewFile) => shouldPreviewFile(file, getCachedConfig()),
      Previewer: wrapWithModalPreviewer(InlinePreviewer),
    });
  }
}

export default PluginFilePreviewerOfficeClient;
