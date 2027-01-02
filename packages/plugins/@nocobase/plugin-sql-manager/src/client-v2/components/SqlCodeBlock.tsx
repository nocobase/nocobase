/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { CheckOutlined, CopyOutlined } from '@ant-design/icons';
import { useGlobalTheme } from '@nocobase/client-v2';
import { Flex, Space, theme, Typography } from 'antd';
import React from 'react';
import SyntaxHighlighter from 'react-syntax-highlighter/dist/esm/light';
import sqlLanguage from 'react-syntax-highlighter/dist/esm/languages/hljs/sql';
import atomOneDark from 'react-syntax-highlighter/dist/esm/styles/hljs/atom-one-dark';
import atomOneLight from 'react-syntax-highlighter/dist/esm/styles/hljs/atom-one-light';
import { useT } from '../locale';

SyntaxHighlighter.registerLanguage('sql', sqlLanguage);

export function SqlCodeBlock({ sql }: { sql: string }) {
  const t = useT();
  const { isDarkTheme } = useGlobalTheme();
  const { token } = theme.useToken();
  const copy = t('Copy SQL');
  const copied = t('Copied');

  return (
    <>
      <Flex align="center" justify="space-between" style={{ marginBottom: token.marginXS }}>
        <Space>
          {t('SQL')}
          <Typography.Text type="secondary">{t('Read-only')}</Typography.Text>
        </Space>
        <Typography.Text
          copyable={{
            text: sql,
            format: 'text/plain',
            tooltips: [copy, copied],
            icon: [
              <Space key="copy" size={4}>
                <CopyOutlined />
                {copy}
              </Space>,
              <Space key="copied" size={4}>
                <CheckOutlined />
                {copied}
              </Space>,
            ],
          }}
        />
      </Flex>
      <SyntaxHighlighter
        language="sql"
        aria-label={t('SQL')}
        tabIndex={0}
        style={isDarkTheme ? atomOneDark : atomOneLight}
        customStyle={{
          margin: 0,
          padding: token.padding,
          borderRadius: token.borderRadiusLG,
          maxHeight: 'min(32em, 50vh)',
          overflow: 'auto',
          fontFamily: token.fontFamilyCode,
        }}
      >
        {sql}
      </SyntaxHighlighter>
    </>
  );
}
