/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Button, Drawer, Form, Space } from 'antd';
import React, { useRef, useState } from 'react';
import { useT } from '../locale';

type Props<T> = {
  title: string;
  initialValues?: Partial<T>;
  submitText?: string;
  onClose: () => void;
  /** Keeps the drawer busy while a returned promise is pending. */
  onSave: (values: T) => void | Promise<void>;
  children: React.ReactNode;
};

/** A drawer with one form. It is mounted when it opens, so every opening starts from `initialValues`. */
export function EditDrawer<T extends object>({
  title,
  initialValues,
  submitText,
  onClose,
  onSave,
  children,
}: Props<T>) {
  const t = useT();
  const [form] = Form.useForm<T>();
  const [busy, setBusy] = useState(false);
  const body = useRef<HTMLDivElement>(null);
  const handleFinish = async (values: T) => {
    setBusy(true);
    try {
      await onSave(values);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Drawer
      open
      title={title}
      width="min(480px, 100vw)"
      onClose={onClose}
      afterOpenChange={() =>
        body.current?.querySelector<HTMLElement>('input, textarea, [contenteditable=true]')?.focus()
      }
      footer={
        <Space style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Button onClick={onClose}>{t('Cancel')}</Button>
          <Button type="primary" loading={busy} onClick={form.submit}>
            {submitText ?? t('OK')}
          </Button>
        </Space>
      }
    >
      <Form<T>
        form={form}
        layout="vertical"
        initialValues={initialValues as Parameters<typeof form.setFieldsValue>[0]}
        onFinish={handleFinish}
      >
        <div ref={body}>{children}</div>
        <button type="submit" hidden aria-hidden tabIndex={-1} />
      </Form>
    </Drawer>
  );
}
