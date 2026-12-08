/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { useFlowContext } from '@nocobase/flow-engine';
import { useWorkflowTaskRecord } from '@nocobase/plugin-workflow/client-v2';
import { App, Button, Form, Input, InputNumber, Space } from 'antd';
import React, { useEffect, useRef, useState } from 'react';

import { TASK_STATUS } from '../common/constants';
import { useT } from './locale';
import { manualActions, type ManualForm } from './manualForm';

export function ManualTaskForm({ definition, pending }: { definition: ManualForm; pending: boolean }) {
  const { record, openRecord, refresh } = useWorkflowTaskRecord();
  const ctx = useFlowContext();
  const t = useT();
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const inFlight = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const result = record.result as { task?: Record<string, unknown> } | null;

  async function submit(action: ManualForm['actions'][number]) {
    if (!pending || inFlight.current) return;
    inFlight.current = true;
    setSubmitting(true);
    try {
      if (action.status !== TASK_STATUS.PENDING) {
        try {
          await form.validateFields();
        } catch {
          return;
        }
      }
      const response = await ctx.api.resource('workflowManualTasks').submit({
        filterByTk: record.id,
        values: { result: { task: form.getFieldsValue(), _: action.key } },
      });
      if (mounted.current) {
        const { status, result } = response.data.data;
        openRecord?.({ ...record, status, result });
      }
      message.success(t('Saved successfully'));
    } catch {
      message.error(t('Failed to update manual task'));
      return;
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
    try {
      await refresh?.();
    } catch {
      message.error(t('Load failed'));
    }
  }

  return (
    <Form form={form} layout="vertical" initialValues={result?.task} disabled={!pending || submitting}>
      {definition.fields.map((field) => (
        <Form.Item
          key={field.name}
          name={field.name}
          label={field.title}
          rules={[{ required: field.required, message: t('This field is required') }]}
        >
          {field.type === 'double' ? <InputNumber /> : field.type === 'text' ? <Input.TextArea /> : <Input />}
        </Form.Item>
      ))}
      {pending && (
        <Space wrap>
          {definition.actions.map((action) => {
            const option = manualActions.find((item) => item.key === action.key && item.status === action.status);
            return (
              option && (
                <Button
                  key={action.key}
                  type={action.status === TASK_STATUS.RESOLVED ? 'primary' : 'default'}
                  danger={action.status === TASK_STATUS.REJECTED}
                  onClick={() => submit(action)}
                >
                  {t(option.label)}
                </Button>
              )
            );
          })}
        </Space>
      )}
    </Form>
  );
}
