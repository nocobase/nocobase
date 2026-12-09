/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { useEffect, useState } from 'react';
import { requestPreviewFileUrl, type PreviewerConfigApiClient } from './config';
import type { OfficePreviewFile } from './filePreview';

export interface FileCollectionReferenceLike {
  dataSourceKey?: string;
  collectionName?: string;
}

const getFileId = (file: OfficePreviewFile): string | number | undefined => {
  if (!file || typeof file !== 'object') {
    return undefined;
  }
  const id = (file as { id?: unknown }).id;
  return typeof id === 'string' || typeof id === 'number' ? id : undefined;
};

/**
 * Resolve a URL that the external preview service can fetch.
 *
 * Files that live in private storage cannot be read by kkFileView / BaseMetas, which fetch the file server-side without
 * a NocoBase session. The plugin's server therefore exposes a short-lived token-protected proxy for them. Records
 * without an id (bare URLs) keep using their own URL.
 */
export const usePreviewFileUrl = (
  api: PreviewerConfigApiClient,
  file: OfficePreviewFile,
  fileCollection?: FileCollectionReferenceLike,
): string | undefined => {
  const [url, setUrl] = useState<string | undefined>(undefined);
  const fileId = getFileId(file);
  const collection = fileCollection?.collectionName;

  useEffect(() => {
    if (fileId == null) {
      setUrl(undefined);
      return;
    }

    let active = true;
    requestPreviewFileUrl(api, { fileId, collection })
      .then((next) => {
        if (active) {
          setUrl(next || undefined);
        }
      })
      .catch((error) => {
        console.warn('[file-previewer-pro] failed to resolve a preview URL', error);
      });

    return () => {
      active = false;
    };
  }, [api, collection, fileId]);

  return url;
};
