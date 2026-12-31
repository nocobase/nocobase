/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { css, cx } from '@emotion/css';
import { theme } from 'antd';
import React from 'react';

/** Wide enough for two columns of fields, narrow enough to read a line of text. */
export const FORM_WIDTH = 720;

/** The title of the form is the title of the page. Everything else keeps the spacing of forms on other pages. */
const surfaceOf = (padding: number) => css`
  .ant-card > .ant-card-head {
    min-height: 0;
    margin-top: 0 !important;
    padding: ${padding}px ${padding}px 0;
    border-bottom: 0;
  }
  .ant-card > .ant-card-head .ant-card-head-title {
    padding: 0;
    font-size: 24px;
    line-height: 1.4;
    white-space: normal;
    overflow-wrap: anywhere;
  }
  .ant-card > .ant-card-head .ant-card-head-title > div > div {
    margin-top: 8px;
    font-size: 14px;
    line-height: 1.6;
  }
`;

/** The look of a form. The designer uses it as well, so that a form looks there the way visitors see it. */
export function FormSurface({ className, children }: { className?: string; children: React.ReactNode }) {
  const { token } = theme.useToken();
  return <div className={cx(surfaceOf(token.paddingLG), className)}>{children}</div>;
}
