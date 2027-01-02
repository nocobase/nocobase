/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { CheckCircleFilled } from '@ant-design/icons';
import { css } from '@emotion/css';
import { useMemoizedFn } from 'ahooks';
import { Alert, Spin, theme } from 'antd';
import React, { type MutableRefObject, useEffect, useRef, useState } from 'react';
import { SUCCESS_TEXT, SUCCESS_TEXTS } from '../../common/constants';
import type { ModelNode, PublicForm } from '../../common/types';
import { HandledError } from '../api';
import { useT } from '../locale';
import { createFormRuntime, createTextRuntime, type Runtime, type Transport } from '../runtime/createRuntime';
import { RuntimeView } from '../runtime/RuntimeView';
import { errorMessage } from './errors';
import { useRuntime } from './useRuntime';

const isPhone = () => window.matchMedia('(max-width: 768px)').matches;

type Props = {
  form: PublicForm;
  transport: Transport;
  values?: Record<string, unknown>;
  notice?: string;
  runtimeRef?: MutableRefObject<Runtime | undefined>;
};

/** Renders a published form with the field components of NocoBase. */
export function VisitorForm({ form, transport, values, notice, runtimeRef }: Props) {
  const t = useT();
  const [problem, setProblem] = useState('');
  const alertRef = useRef<HTMLDivElement>(null);
  const submit = useMemoizedFn(async (input: Record<string, unknown>) => {
    setProblem('');
    await transport.submit(input);
  });
  const { runtime, error } = useRuntime(form, async (root) => {
    const created = await createFormRuntime(root, {
      form,
      values,
      isPhone,
      transport: { ...transport, submit },
      onCorrected: () => setProblem(''),
      onProblem: (reason) => setProblem(reason instanceof HandledError ? '' : errorMessage(reason, t)),
    });
    if (runtimeRef) {
      runtimeRef.current = created;
    }
    return created;
  });
  const text = problem || notice;
  useEffect(() => {
    if (text) {
      alertRef.current?.scrollIntoView({ block: 'nearest' });
    }
  }, [text]);

  if (error) {
    return <Alert type="error" showIcon message={t('This form could not be loaded')} />;
  }
  return (
    <>
      {runtime ? <RuntimeView runtime={runtime} /> : <Loading />}
      <div role="alert" ref={alertRef}>
        {text ? <Alert type={problem ? 'error' : 'warning'} showIcon message={text} style={{ marginTop: 16 }} /> : null}
      </div>
    </>
  );
}

const success = css`
  padding: 48px 0 24px;
  text-align: center;
  .ant-card {
    border: 0;
    box-shadow: none;
    background: none;
  }
  .ant-card > .ant-card-body {
    padding: 20px 24px;
    font-size: 16px;
  }
`;

export function SuccessText({ node }: { node: ModelNode }) {
  const t = useT();
  const { runtime } = useRuntime(node, (root) => {
    const { content } = node.stepParams?.markdownBlockSettings?.editMarkdown as { content: string };
    const shown = SUCCESS_TEXTS.includes(content.trim()) ? t(SUCCESS_TEXT) : content;
    const stepParams = { markdownBlockSettings: { editMarkdown: { content: shown } } };
    return createTextRuntime(root, { ...node, stepParams }, isPhone);
  });
  const { token } = theme.useToken();
  return (
    <div
      role="status"
      className={success}
      style={{ background: token.colorBgContainer, borderRadius: token.borderRadiusLG }}
    >
      <CheckCircleFilled aria-hidden style={{ color: token.colorSuccess, fontSize: 48 }} />
      {runtime ? <RuntimeView runtime={runtime} /> : <Loading />}
    </div>
  );
}

function Loading() {
  return (
    <div style={{ textAlign: 'center', padding: '64px 0' }}>
      <Spin />
    </div>
  );
}
