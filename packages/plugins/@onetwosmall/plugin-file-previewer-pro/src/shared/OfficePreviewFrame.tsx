/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import React from 'react';
import { Alert } from 'antd';
import { getPreviewState, type OfficePreviewFile } from './filePreview';
import { getCachedConfig, type FilePreviewerConfig } from './config';

export interface OfficePreviewFrameProps {
  file: OfficePreviewFile;
  t: (key: string) => string;
  /** Settings resolved by the caller; falls back to the shared cache. */
  config?: FilePreviewerConfig;
  /** Server-resolved URL that the preview service is allowed to fetch; falls back to the record's own url. */
  fileUrl?: string;
}

/**
 * Warning and iframe rendering shared by the v1 and v2 inline previewers. The translation function, the settings and the
 * resolved file URL are injected so the same component works with both runtimes.
 */
export const OfficePreviewFrame: React.FC<OfficePreviewFrameProps> = ({ file, t, config, fileUrl }) => {
  const resolvedConfig = config || getCachedConfig();

  const { url, warnings, iframeError } = React.useMemo(
    () => getPreviewState(file, resolvedConfig, fileUrl),
    [file, resolvedConfig, fileUrl],
  );

  if (!url) {
    if (!warnings.length && !iframeError) {
      return null;
    }
    return (
      <div style={{ padding: 20, maxWidth: 600, margin: '0 auto' }}>
        {warnings.map((warning) => (
          <div key={warning.messageKey} style={{ marginBottom: 10 }}>
            <Alert
              message={t(warning.messageKey)}
              description={warning.descriptionKey ? t(warning.descriptionKey) : undefined}
              type={warning.type}
              showIcon
            />
          </div>
        ))}
        {iframeError && !warnings.length && <Alert message={t('Preview failed')} type="error" showIcon />}
      </div>
    );
  }

  return <iframe src={url} width="100%" height="100%" style={{ border: 'none' }} title="preview" />;
};

export default OfficePreviewFrame;
