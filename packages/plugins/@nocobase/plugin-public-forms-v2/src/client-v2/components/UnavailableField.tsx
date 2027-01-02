/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { css, injectGlobal } from '@emotion/css';
import { theme } from 'antd';
import React from 'react';

const label = css`
  display: block;
`;

// The menu that adds fields does not know disabled entries, so this one has to look like one itself.
injectGlobal`
  .ant-dropdown-menu .ant-dropdown-menu-item:has(.${label}) {
    cursor: not-allowed;
    background: none;
  }
`;

/** A field in the menu that cannot be added. The menu searches the text in `children`. */
export function UnavailableField({ reason, children }: { reason: string; children: string }) {
  const { token } = theme.useToken();
  return (
    <span aria-disabled className={label} title={reason} style={{ color: token.colorTextDisabled }}>
      {children}
    </span>
  );
}
