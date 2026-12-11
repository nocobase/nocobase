/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import React, { useCallback, useState } from 'react';
import { Button, Space } from 'antd';
import type { FilePreviewerProps, wrapWithModalPreviewer } from '@nocobase/plugin-file-manager/client-v2';
import { useT } from './locale';
import type { OfficePreviewFile } from './utils';
import { OfficeInlinePreviewer } from './OfficeInlinePreviewer';

export function createOfficePreviewer(wrapPreviewer: typeof wrapWithModalPreviewer) {
  const OfficeModalPreviewer = wrapPreviewer(OfficeInlinePreviewer);

  return function OfficePreviewer(props: FilePreviewerProps) {
    const t = useT();
    const { file } = props;
    const [preview, setPreview] = useState<{ file: OfficePreviewFile; url: string }>();
    const onPreviewUrlChange = useCallback((url: string) => setPreview(url ? { file, url } : undefined), [file]);
    const url = preview && preview.file === file ? preview.url : undefined;
    return (
      <OfficeModalPreviewer
        {...props}
        onPreviewUrlChange={typeof props.open === 'boolean' ? onPreviewUrlChange : undefined}
        renderFooterActions={(close) => (
          <Space>
            <Button href={url} target="_blank" rel="noopener noreferrer" disabled={!url}>
              {t('Open in new window')}
            </Button>
            <Button onClick={() => props.onDownload(file)}>{t('Download')}</Button>
            <Button onClick={close}>{t('Close')}</Button>
          </Space>
        )}
      />
    );
  };
}
