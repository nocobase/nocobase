/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { randomId } from '@nocobase/flow-engine';
import { UsersSelect, useNodeContext, WorkflowVariableInput } from '@nocobase/plugin-workflow/client-v2';
import { Alert, Button, Checkbox, Form, Input, Select, Space } from 'antd';
import React from 'react';

import { useT } from '../locale';
import { getManualForm, manualActions, type ManualForm } from '../manualForm';

function LegacyConfigNotice() {
  const t = useT();
  return (
    <Alert
      type="info"
      showIcon
      message={t('This manual node uses a legacy form. Edit it in the legacy workflow designer.')}
    />
  );
}

function ActionSelect({
  value = [],
  onChange,
}: {
  value?: ManualForm['actions'];
  onChange?: (actions: ManualForm['actions']) => void;
}) {
  const t = useT();
  return (
    <Checkbox.Group
      options={manualActions.map(({ key, label }) => ({ value: key, label: t(label) }))}
      value={value.map((action) => action.key)}
      onChange={(keys) =>
        onChange?.(
          manualActions.filter((action) => keys.includes(action.key)).map(({ key, status }) => ({ key, status })),
        )
      }
    />
  );
}

export default function ManualFieldset() {
  const t = useT();
  const node = useNodeContext();
  if (!getManualForm(node.config)) {
    // Register the entire original config: the canvas saves only registered form values.
    return (
      <Form.Item name="config" noStyle>
        <LegacyConfigNotice />
      </Form.Item>
    );
  }

  const formPath = ['config', 'forms', 'task'];
  return (
    <>
      <Form.List
        name={['config', 'assignees']}
        rules={[
          {
            validator: async (_, value) => {
              if (!value?.length) throw new Error(t('Select at least one assignee'));
            },
          },
        ]}
      >
        {(rows, { add, remove }, { errors }) => (
          <Form.Item label={t('Assignees')} required>
            <Space direction="vertical" style={{ width: '100%' }}>
              {rows.map((row) => (
                <div key={row.key} style={{ display: 'flex', gap: 8 }}>
                  <Form.Item
                    name={row.name}
                    style={{ flex: 1, minWidth: 0, marginBottom: 0 }}
                    rules={[{ required: true, message: t('Select at least one assignee') }]}
                  >
                    <UsersSelect />
                  </Form.Item>
                  <Button onClick={() => remove(row.name)}>{t('Remove')}</Button>
                </div>
              ))}
              <Button onClick={() => add()}>{t('Add assignee')}</Button>
              <Form.ErrorList errors={errors} />
            </Space>
          </Form.Item>
        )}
      </Form.List>
      <Form.Item name={['config', 'mode']} label={t('Mode')}>
        <Select
          options={[
            { value: 0, label: t('Everyone shares one task') },
            { value: 1, label: t('Everyone should pass') },
            { value: -1, label: t('Anyone pass') },
          ]}
        />
      </Form.Item>
      <Form.Item name={['config', 'title']} label={t('Task title')}>
        <WorkflowVariableInput />
      </Form.Item>
      <Form.Item name={[...formPath, 'type']} hidden>
        <Input />
      </Form.Item>
      <Form.Item name={[...formPath, 'interfaceVersion']} hidden>
        <Input />
      </Form.Item>
      <Form.List name={[...formPath, 'fields']}>
        {(rows, { add, remove }) => (
          <Form.Item label={t('Form fields')}>
            {rows.map((row) => (
              <Space key={row.key} wrap align="baseline" style={{ display: 'flex' }}>
                <Form.Item name={[row.name, 'name']} hidden>
                  <Input />
                </Form.Item>
                <Form.Item
                  name={[row.name, 'title']}
                  rules={[{ required: true, whitespace: true, message: t('Enter a field title') }]}
                >
                  <Input aria-label={t('Field title')} placeholder={t('Field title')} />
                </Form.Item>
                <Form.Item name={[row.name, 'type']}>
                  <Select
                    aria-label={t('Field type')}
                    options={[
                      { value: 'string', label: t('Single line text') },
                      { value: 'text', label: t('Long text') },
                      { value: 'double', label: t('Number') },
                    ]}
                  />
                </Form.Item>
                <Form.Item name={[row.name, 'required']} valuePropName="checked">
                  <Checkbox>{t('Required')}</Checkbox>
                </Form.Item>
                <Button onClick={() => remove(row.name)}>{t('Remove')}</Button>
              </Space>
            ))}
            <div>
              <Button onClick={() => add({ name: randomId('f_'), title: '', type: 'string' })}>{t('Add field')}</Button>
            </div>
          </Form.Item>
        )}
      </Form.List>
      <Form.Item
        name={[...formPath, 'actions']}
        label={t('Actions')}
        rules={[
          {
            validator: async (_, value: ManualForm['actions']) => {
              if (!value?.some((action) => action.status !== 0))
                throw new Error(t('Select an action that completes the task'));
            },
          },
        ]}
      >
        <ActionSelect />
      </Form.Item>
    </>
  );
}
