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
import type { FilePreviewerProps } from '@nocobase/plugin-file-manager/client-v2';
import { OfficePreviewFrame } from '../shared/OfficePreviewFrame';
import type { OfficePreviewFile } from '../shared/filePreview';
import { usePreviewerConfig } from '../shared/usePreviewerConfig';
import { usePreviewFileUrl } from '../shared/usePreviewFileUrl';
import { useT } from './locale';

export const OfficeInlinePreviewer: React.FC<FilePreviewerProps> = ({ file, fileCollection }) => {
  const app = useApp();
  const t = useT();
  const config = usePreviewerConfig(app.apiClient);
  // Private storages need a token-protected proxy URL, otherwise kkFileView cannot read the file.
  const fileUrl = usePreviewFileUrl(app.apiClient, file as OfficePreviewFile, fileCollection);

  return <OfficePreviewFrame file={file as OfficePreviewFile} t={t} config={config} fileUrl={fileUrl} />;
};

export default OfficeInlinePreviewer;
