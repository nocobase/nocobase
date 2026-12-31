/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { useRequest } from 'ahooks';
import { Alert, App, Button, Card, Result, Spin } from 'antd';
import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fieldAt } from '../../common/fields';
import type { AdminForm, Confirmations } from '../../common/types';
import { ApiError, useAdminApi } from '../api';
import { AccessDrawer } from '../components/AccessDrawer';
import { Designer } from '../components/Designer';
import { errorMessage } from '../components/errors';
import { FormHeader } from '../components/FormHeader';
import { useSettingsPath } from '../components/links';
import { PublishModal } from '../components/PublishModal';
import { ShareDrawer } from '../components/ShareDrawer';
import { translateTitle, useT } from '../locale';

export default function FormDetailPage() {
  const { name = '' } = useParams<{ name: string }>();
  return <FormDetail key={name} formKey={name} />;
}

function FormDetail({ formKey }: { formKey: string }) {
  const t = useT();
  const api = useAdminApi();
  const settingsPath = useSettingsPath();
  const { message } = App.useApp();
  const [form, setForm] = useState<AdminForm>();
  const [dialog, setDialog] = useState<'access' | 'share' | 'publish'>();

  const { data, error, loading, refresh } = useRequest(async () => {
    const loaded = await api.get(formKey);
    setForm(loaded);
    const [fields, targets] = await Promise.all([
      // The collection may have been deleted or may no longer be allowed. The form can still be looked at then.
      api.fields(formKey).catch((reason: unknown) => {
        if (reason instanceof ApiError && reason.code === 'INVALID_DEFINITION') {
          return null;
        }
        throw reason;
      }),
      api.targets(),
    ]);
    return { fields, targets };
  });

  /** The blocks have saved themselves. What they add up to is worked out by the server. */
  const reload = async () => {
    try {
      setForm(await api.get(formKey));
    } catch (reason) {
      message.error(errorMessage(reason, t));
    }
  };

  const publish = async (confirmed: Confirmations) => {
    try {
      const saved = await api.publish(formKey, form?.revision ?? '', confirmed);
      setForm(saved);
      setDialog(undefined);
      message.success(t('Version {{version}} is published', { version: saved.publishedVersion }));
    } catch (reason) {
      message.error(errorMessage(reason, t));
      if (reason instanceof ApiError && ['DRAFT_CHANGED', 'INVALID_DEFINITION'].includes(reason.code)) {
        setDialog(undefined);
        await reload();
      }
    }
  };

  const setEnabled = async (enabled: boolean) => {
    try {
      setForm(await api.saveAccess(formKey, { enabled }));
      message.success(enabled ? t('Enabled') : t('Disabled. Visitors can no longer open or submit it.'));
    } catch (reason) {
      message.error(errorMessage(reason, t));
    }
  };

  const back = (
    <Link to={settingsPath}>
      <Button>{t('Back to the list')}</Button>
    </Link>
  );
  if (error && !form) {
    const isMissing = error instanceof ApiError && ['NOT_FOUND', 'INVALID_REQUEST'].includes(error.code);
    return (
      <Card variant="borderless">
        <Result
          status={isMissing ? '404' : 'warning'}
          title={errorMessage(error, t)}
          extra={isMissing ? back : <Button onClick={refresh}>{t('Try again')}</Button>}
        />
      </Card>
    );
  }
  if (!form || (!data && loading)) {
    return (
      <div style={{ textAlign: 'center', padding: 64 }}>
        <Spin />
      </div>
    );
  }
  if (!data) {
    return (
      <Card variant="borderless">
        <Result
          status="warning"
          title={errorMessage(error, t)}
          extra={<Button onClick={refresh}>{t('Try again')}</Button>}
        />
      </Card>
    );
  }
  const { fields, targets } = data;
  if (!fields) {
    return (
      <Card variant="borderless">
        <Result
          status="warning"
          title={t('The collection of this form cannot be used any more')}
          subTitle={t(
            'It was deleted, or it is not a collection that public forms may write to. The form is closed for visitors. Delete it and create a new one for another collection.',
          )}
          extra={back}
        />
      </Card>
    );
  }

  const close = () => setDialog(undefined);
  return (
    <>
      <FormHeader
        form={form}
        canPublish={form.dirty || !!form.problem}
        onEnable={setEnabled}
        onAccess={() => setDialog('access')}
        onShare={() => setDialog('share')}
        onPublish={() => setDialog('publish')}
      />
      <Problem form={form} />
      <Designer formKey={formKey} fields={fields.fields} onChanged={reload} />
      {dialog === 'access' ? (
        <AccessDrawer form={form} visitorIp={targets.visitorIp} onSaved={setForm} onClose={close} />
      ) : null}
      {dialog === 'share' ? <ShareDrawer form={form} onClose={close} /> : null}
      {dialog === 'publish' ? (
        <PublishModal form={form} available={fields} onClose={close} onPublish={publish} />
      ) : null}
    </>
  );
}

/** Why visitors see the form as closed although it is enabled. */
function Problem({ form }: { form: AdminForm }) {
  const t = useT();
  if (!form.problem) {
    return null;
  }
  const field = fieldAt(form.published?.fields ?? [], form.problem.field)?.field;
  return (
    <Alert
      type="error"
      showIcon
      message={t('The field "{{field}}" has changed in the collection', {
        field: translateTitle(field?.label ?? form.problem.field ?? '', t),
      })}
      description={t('The form is closed for visitors until a new version is published.')}
      style={{ marginBottom: 16 }}
    />
  );
}
