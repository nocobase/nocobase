/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { StopOutlined, WarningOutlined } from '@ant-design/icons';
import { useApp } from '@nocobase/client-v2';
import { useMemoizedFn } from 'ahooks';
import { Alert, Button, Card, Form, Input, Spin, theme, Typography } from 'antd';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import type { ModelNode, OpenResult, PublicForm } from '../../common/types';
import { ApiError, createVisitorApi, HandledError } from '../api';
import { errorMessage } from '../components/errors';
import { useBrowserLanguage } from '../components/useBrowserLanguage';
import { SuccessText, VisitorForm } from '../components/VisitorForm';
import { VisitorLayout } from '../components/VisitorLayout';
import { useT } from '../locale';
import type { Runtime } from '../runtime/createRuntime';
import { keepValues } from '../runtime/values';

type View =
  | { name: 'loading' | 'closed' | 'missing' | 'failed' | 'form' }
  | { name: 'password'; title: string; notice?: string }
  | { name: 'done'; success: ModelNode };

function Message(props: { icon: React.ReactNode; title: string; text: string; action?: React.ReactNode }) {
  return (
    <Card role="status" variant="borderless" styles={{ body: { padding: '48px 24px', textAlign: 'center' } }}>
      <div style={{ fontSize: 48, lineHeight: 1 }}>{props.icon}</div>
      <Typography.Title level={4} style={{ margin: '16px 0 8px' }}>
        {props.title}
      </Typography.Title>
      <Typography.Paragraph type="secondary" style={{ whiteSpace: 'pre-line', marginBottom: 24 }}>
        {props.text}
      </Typography.Paragraph>
      {props.action}
    </Card>
  );
}

function PasswordForm(props: { title: string; notice?: string; onUnlock: (password: string) => Promise<void> }) {
  const t = useT();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const handleFinish = async ({ password }: { password: string }) => {
    setBusy(true);
    setError('');
    try {
      await props.onUnlock(password);
    } catch (reason) {
      setError(errorMessage(reason, t));
      setBusy(false);
    }
  };
  return (
    <Card variant="borderless" style={{ maxWidth: 440, margin: '0 auto' }}>
      <Form layout="vertical" onFinish={handleFinish} requiredMark={false}>
        <Typography.Title level={3} style={{ margin: '8px 0' }}>
          {props.title}
        </Typography.Title>
        <Typography.Paragraph type="secondary">{t('This form needs a password.')}</Typography.Paragraph>
        {props.notice ? <Alert type="warning" showIcon message={props.notice} style={{ marginBottom: 24 }} /> : null}
        <Form.Item
          name="password"
          label={t('Password')}
          style={{ marginBottom: 24 }}
          rules={[{ required: true, message: t('This field is required') }]}
          {...(error ? { validateStatus: 'error' as const, help: <span role="alert">{error}</span> } : {})}
        >
          <Input.Password autoComplete="off" autoFocus onChange={() => setError('')} />
        </Form.Item>
        <Button type="primary" htmlType="submit" block loading={busy}>
          {t('Open form')}
        </Button>
      </Form>
    </Card>
  );
}

export default function VisitorPage() {
  const { name = '' } = useParams<{ name: string }>();
  // A different form starts from scratch, without the session or the values of the previous one.
  return <Visitor key={name} formKey={name} />;
}

function Visitor({ formKey }: { formKey: string }) {
  const t = useT();
  const app = useApp();
  const { token } = theme.useToken();
  const api = useMemo(() => createVisitorApi(app, formKey), [app, formKey]);
  const { antd, ready } = useBrowserLanguage(api);
  const runtime = useRef<Runtime>();
  const kept = useRef<Record<string, unknown>>({});
  const [view, setView] = useState<View>({ name: 'loading' });
  const [definition, setDefinition] = useState<PublicForm>();
  const [notice, setNotice] = useState('');

  const show = useMemoizedFn((result: OpenResult, passwordNotice?: string) => {
    if (result.status === 'open') {
      // The same version stays as it is, together with everything that was filled in.
      if (definition?.version !== result.form.version) {
        kept.current = keepValues(definition?.fields ?? [], result.form.fields, runtime.current?.getValues() ?? {});
        setDefinition(result.form);
      }
      setView({ name: 'form' });
    } else {
      setView(
        result.status === 'closed'
          ? { name: 'closed' }
          : { name: 'password', title: result.title, notice: passwordNotice },
      );
    }
  });

  const load = useMemoizedFn(async () => {
    setView({ name: 'loading' });
    const language = ready();
    try {
      const result = await api.open();
      await language;
      show(result);
    } catch (error) {
      await language;
      const isMissing = error instanceof ApiError && ['NOT_FOUND', 'INVALID_REQUEST'].includes(error.code);
      setView({ name: isMissing ? 'missing' : 'failed' });
    }
  });
  useEffect(() => {
    // `load` handles its own errors.
    load().catch(() => undefined);
  }, [load]);

  const title = definition?.title || (view.name === 'password' ? view.title : '');
  useEffect(() => {
    const previous = document.title;
    if (title) {
      document.title = title;
    }
    return () => {
      document.title = previous;
    };
  }, [title]);

  /** Files belong to the session that uploaded them. Everything else that was filled in is kept. */
  const clearFiles = () => {
    const files = (definition?.fields ?? []).filter((field) => field.kind === 'file').map((field) => field.name);
    const values = runtime.current?.getValues() ?? {};
    runtime.current?.setValues(Object.fromEntries(files.map((file) => [file, undefined])));
    return files.some((file) => ([] as unknown[]).concat(values[file] ?? []).length > 0);
  };

  const submit = async (values: Record<string, unknown>) => {
    if (!definition) {
      return;
    }
    setNotice('');
    try {
      const { success } = await api.submit(definition.version, values);
      setView({ name: 'done', success });
      setDefinition(undefined);
      runtime.current = undefined;
      window.scrollTo(0, 0);
    } catch (error) {
      const code = error instanceof ApiError ? error.code : '';
      if (code === 'CLOSED' || code === 'NOT_FOUND') {
        setView({ name: code === 'CLOSED' ? 'closed' : 'missing' });
      } else if (code === 'FORM_UPDATED') {
        show(await api.open());
        setNotice(t('This form was just updated. What you filled in is kept. Please check it and submit again.'));
      } else if (code === 'SESSION_EXPIRED') {
        const message = clearFiles()
          ? t('This page was open for too long. Please upload the files again and submit. Everything else is kept.')
          : t('This page was open for too long. What you filled in is kept. Please submit again.');
        show(await api.open(), message);
        setNotice(message);
      } else {
        throw error;
      }
      throw new HandledError();
    }
  };

  const reload = <Button onClick={load}>{t('Try again')}</Button>;
  const stop = <StopOutlined style={{ color: token.colorTextTertiary }} />;
  return (
    <VisitorLayout locale={antd}>
      {view.name === 'loading' ? (
        <div style={{ textAlign: 'center', padding: '64px 0' }}>
          <Spin />
        </div>
      ) : null}
      {view.name === 'missing' ? (
        <Message
          icon={stop}
          title={t('This form cannot be found')}
          text={t('The link may be incomplete, or the form was deleted. Please ask the person who sent it to you.')}
        />
      ) : null}
      {view.name === 'closed' ? (
        <Message
          icon={stop}
          title={t('This form is closed')}
          text={t('To submit something, please contact the person who published this form.')}
        />
      ) : null}
      {view.name === 'failed' ? (
        <Message
          icon={<WarningOutlined style={{ color: token.colorWarning }} />}
          title={t('This form could not be loaded')}
          text={t('Please check your network and try again.')}
          action={reload}
        />
      ) : null}
      {view.name === 'password' ? (
        <PasswordForm
          title={view.title}
          notice={view.notice}
          onUnlock={async (password) => show(await api.unlock(password))}
        />
      ) : null}
      {view.name === 'done' ? (
        <>
          <SuccessText node={view.success} />
          <div style={{ textAlign: 'center', marginTop: 16 }}>
            <Button onClick={load}>{t('Fill in another one')}</Button>
          </div>
        </>
      ) : null}
      {definition ? (
        // Stays mounted while the password is asked for again, so that nothing has to be filled in twice.
        <div hidden={view.name !== 'form'}>
          <VisitorForm
            form={definition}
            values={kept.current}
            notice={notice}
            transport={{ options: api.options, upload: api.upload, submit }}
            runtimeRef={runtime}
          />
        </div>
      ) : null}
    </VisitorLayout>
  );
}
