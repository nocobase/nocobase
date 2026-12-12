/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { DEFAULT_DATA_SOURCE_KEY, DEFAULT_DATA_SOURCE_TITLE, useCollectionRecordData } from '@nocobase/client';
import { useTranslation } from 'react-i18next';

export function useDataSourceDisplayNameProps({ value }: { value?: string }) {
  const record = useCollectionRecordData<{ key: string }>();
  const { t } = useTranslation();
  return record?.key === DEFAULT_DATA_SOURCE_KEY && value === DEFAULT_DATA_SOURCE_TITLE ? { value: t('Main') } : {};
}
