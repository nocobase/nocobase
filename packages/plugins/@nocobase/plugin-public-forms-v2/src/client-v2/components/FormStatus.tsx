/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Tag } from 'antd';
import React from 'react';
import type { AdminForm } from '../../common/types';
import { useT } from '../locale';

export function FormStatus({ form }: { form: AdminForm }) {
  const t = useT();
  if (form.problem) {
    return <Tag color="red">{t('Needs attention')}</Tag>;
  }
  if (!form.published) {
    return <Tag>{t('Not published')}</Tag>;
  }
  return form.dirty ? <Tag color="orange">{t('Unpublished changes')}</Tag> : <Tag color="green">{t('Published')}</Tag>;
}
