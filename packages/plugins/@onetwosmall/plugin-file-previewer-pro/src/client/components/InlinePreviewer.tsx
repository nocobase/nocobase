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
import { OfficePreviewFrame } from '../../shared/OfficePreviewFrame';
import type { OfficePreviewFile } from '../../shared/filePreview';
import { usePreviewerConfig } from '../../shared/usePreviewerConfig';
import { usePreviewFileUrl } from '../../shared/usePreviewFileUrl';
import { useT } from '../locale';

export interface InlinePreviewerProps {
  file: OfficePreviewFile;
  fileCollection?: { dataSourceKey: string; collectionName: string };
}

/**
 * v1 counterpart of the v2 `OfficeInlinePreviewer`: the shared frame plus the v1 i18n and API client.
 */
export const InlinePreviewer: React.FC<InlinePreviewerProps> = ({ file, fileCollection }) => {
  const api = useAPIClient();
  const t = useT();
  const config = usePreviewerConfig(api);
  const fileUrl = usePreviewFileUrl(api, file, fileCollection);

  return <OfficePreviewFrame file={file} t={t} config={config} fileUrl={fileUrl} />;
};

export default InlinePreviewer;
