/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import {
  useCollectionRecordData,
  useBlockRequestContext,
  useDataBlockResource,
  useActionContext,
} from '@nocobase/client';
import { useForm } from '@formily/react';
import { App as AntdApp } from 'antd';
import { useState } from 'react';
import { useT } from '../locale';

export function useDuplicateAction() {
  const { message } = AntdApp.useApp();
  const record = useCollectionRecordData();
  const resource = useDataBlockResource();
  const { service } = useBlockRequestContext();
  const form = useForm();
  const { setVisible } = useActionContext();
  const [loading, setLoading] = useState(false);
  const t = useT();
  return {
    async run() {
      if (loading) return;
      await form.submit();
      setLoading(true);
      try {
        await resource.duplicate({ filterByTk: record.key, values: { title: form.values.title } });
        await service.refresh();
        setVisible(false);
        await form.reset();
        message.success(t('Saved successfully'));
      } finally {
        setLoading(false);
      }
    },
  };
}
