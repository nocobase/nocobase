import { FileStorageContent } from '@nocobase/app-plugin-file/client/page-kit';

import type { ReactElement } from 'react';

/** Compose the FileStoragePage route. */
export default function FileStoragePage(): ReactElement {
  return <FileStorageContent namespace='@nocobase/app-plugin-file' />;
}
