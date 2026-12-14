/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { randomId } from '@nocobase/flow-engine';
import { useRequest } from 'ahooks';
import { Form, Input, Modal } from 'antd';
import React, { useState } from 'react';

interface DuplicateRoleModalProps {
  t: (key: string, options?: Record<string, unknown>) => string;
  sourceTitle: string;
  onSubmit: (values: { name: string; title: string }) => Promise<unknown>;
  onClose: () => void;
}

export function DuplicateRoleModal({ t, sourceTitle, onSubmit, onClose }: DuplicateRoleModalProps) {
  const [form] = Form.useForm();
  const [initialValues] = useState(() => ({
    name: randomId('r_'),
    title: t('Copy of {{title}}', { title: sourceTitle }),
  }));
  const { run, loading } = useRequest(onSubmit, { manual: true, onSuccess: onClose });

  return (
    <Modal
      open
      title={t('Duplicate role')}
      okText={t('Submit')}
      cancelText={t('Cancel')}
      confirmLoading={loading}
      onOk={form.submit}
      onCancel={onClose}
    >
      <Form form={form} layout="vertical" initialValues={initialValues} onFinish={run} disabled={loading}>
        <Form.Item name="title" label={t('Role display name')} rules={[{ required: true, whitespace: true }]}>
          <Input autoFocus />
        </Form.Item>
        <Form.Item name="name" label={t('Role UID')} normalize={(value) => value.trim()} rules={[{ required: true }]}>
          <Input />
        </Form.Item>
      </Form>
    </Modal>
  );
}
