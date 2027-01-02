/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { css } from '@emotion/css';
import { PoweredBy } from '@nocobase/client-v2';
import { ConfigProvider, type ConfigProviderProps, theme } from 'antd';
import React from 'react';
import { FORM_WIDTH, FormSurface } from './FormSurface';

/** A phone has no room to spare, so the form fills it from edge to edge. */
const layoutOf = (padding: number) => css`
  container-type: inline-size;
  .public-forms-v2-body {
    max-width: ${FORM_WIDTH + 32}px;
    margin: 0 auto;
    padding: 48px 16px 32px;
  }
  .public-forms-v2-powered {
    margin-top: 24px;
  }
  @container (max-width: 576px) {
    .public-forms-v2-body {
      padding: 0 0 24px;
    }
    .ant-card:not(.ant-form-item .ant-card) {
      border-radius: 0;
    }
    .ant-card > .ant-card-head {
      padding: ${padding}px ${padding}px 0;
    }
    .ant-card > .ant-card-head .ant-card-head-title {
      font-size: 20px;
    }
    .ant-card > .ant-card-body {
      padding: ${padding}px;
    }
    .public-forms-v2-body [role='alert'] > .ant-alert {
      margin-inline: ${padding}px;
    }
    input,
    textarea {
      font-size: 16px;
    }
    .ant-btn-primary,
    .ant-space:has(> .ant-space-item .ant-btn-primary),
    .ant-space-item:has(.ant-btn-primary) {
      width: 100%;
    }
  }
`;

type Props = { locale?: ConfigProviderProps['locale']; children: React.ReactNode };

export function VisitorLayout({ locale, children }: Props) {
  const { token } = theme.useToken();
  return (
    <ConfigProvider locale={locale}>
      <main
        className={layoutOf(Math.min(token.paddingLG, 20))}
        style={{ background: token.colorBgLayout, minHeight: '100vh' }}
      >
        <FormSurface className="public-forms-v2-body">
          {children}
          <div className="public-forms-v2-powered">
            <PoweredBy />
          </div>
        </FormSurface>
      </main>
    </ConfigProvider>
  );
}
