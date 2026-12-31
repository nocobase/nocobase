/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { EnvVariableInput } from '@nocobase/client-v2';
import { App, Button, Form, InputNumber, Space, Typography } from 'antd';
import React, { useState } from 'react';
import type { AdminForm } from '../../common/types';
import { type AccessValues, useAdminApi } from '../api';
import { useT } from '../locale';
import { EditDrawer } from './EditDrawer';
import { errorMessage } from './errors';

type Limits = { password?: string; sessionMinutes: number; ipHourlyLimit: number; formHourlyLimit: number };

type Props = { form: AdminForm; visitorIp: string | null; onSaved: (form: AdminForm) => void; onClose: () => void };

/** Who can open the form, and how often it can be submitted. None of it is part of a published version. */
export function AccessDrawer({ form, visitorIp, onSaved, onClose }: Props) {
  const t = useT();
  const api = useAdminApi();
  const { message, modal } = App.useApp();
  const [isChangingPassword, setChangingPassword] = useState(false);

  const save = async (values: AccessValues) => {
    try {
      onSaved(await api.saveAccess(form.key, values));
      message.success(t('Saved. The change is already in effect.'));
      return true;
    } catch (error) {
      message.error(errorMessage(error, t));
      return false;
    }
  };
  const confirm = (title: string, values: AccessValues) =>
    modal.confirm({
      title,
      content: t('Visitors who have the form open must enter it again.'),
      onOk: async () => {
        await save(values);
      },
    });
  const handleSave = async ({ password, sessionMinutes, ipHourlyLimit, formHourlyLimit }: Limits) => {
    const limits = { sessionMinutes, ipHourlyLimit, formHourlyLimit };
    if (await save(password ? { ...limits, password } : limits)) {
      onClose();
    }
  };

  return (
    <EditDrawer<Limits>
      title={t('Access and security')}
      submitText={t('Save')}
      initialValues={{
        sessionMinutes: form.sessionMinutes,
        ipHourlyLimit: form.ipHourlyLimit,
        formHourlyLimit: form.formHourlyLimit,
      }}
      onClose={onClose}
      onSave={handleSave}
    >
      <Typography.Paragraph type="secondary" style={{ marginBottom: 24 }}>
        {t('These settings take effect as soon as they are saved. The form does not have to be published.')}
      </Typography.Paragraph>
      {!form.hasPassword || isChangingPassword ? (
        <Form.Item
          name="password"
          label={form.hasPassword ? t('New password') : t('Password')}
          extra={form.hasPassword ? undefined : t('Leave it empty to let anyone with the link open the form.')}
        >
          <EnvVariableInput password />
        </Form.Item>
      ) : (
        <Form.Item
          label={t('Password')}
          extra={
            form.passwordFromEnv
              ? t('Taken from an environment variable.')
              : t('Set. It is stored encrypted and cannot be shown.')
          }
        >
          <Space>
            <Button onClick={() => setChangingPassword(true)}>{t('Change')}</Button>
            <Button danger onClick={() => confirm(t('Remove the password?'), { password: null })}>
              {t('Remove')}
            </Button>
          </Space>
        </Form.Item>
      )}
      <Form.Item
        name="sessionMinutes"
        label={t('Time to fill in the form (minutes)')}
        rules={[{ required: true }]}
        extra={t('After that, visitors have to enter the form again. What they filled in is kept.')}
      >
        <InputNumber min={5} max={1440} precision={0} style={{ width: '100%' }} />
      </Form.Item>
      <Form.Item
        name="ipHourlyLimit"
        label={t('Submissions per hour from one IP address')}
        rules={[{ required: true }]}
        extra={visitorIp ? undefined : t('The addresses of visitors are not recognized, so this limit is not applied.')}
      >
        <InputNumber min={1} max={100000} precision={0} style={{ width: '100%' }} />
      </Form.Item>
      <Form.Item
        name="formHourlyLimit"
        label={t('Submissions per hour in total')}
        rules={[{ required: true }]}
        extra={t('When it is reached, nobody can submit until the next hour.')}
      >
        <InputNumber min={1} max={1000000} precision={0} style={{ width: '100%' }} />
      </Form.Item>
      {form.published ? (
        <Button onClick={() => confirm(t('End all sessions?'), { endSessions: true })}>
          {t('Make all visitors enter again')}
        </Button>
      ) : null}
    </EditDrawer>
  );
}
