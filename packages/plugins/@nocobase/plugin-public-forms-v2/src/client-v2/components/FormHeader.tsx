/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { EyeOutlined, LinkOutlined, SafetyOutlined, ShareAltOutlined } from '@ant-design/icons';
import { css } from '@emotion/css';
import { Breadcrumb, Button, Space, Switch, Typography } from 'antd';
import React from 'react';
import { Link } from 'react-router-dom';
import type { AdminForm } from '../../common/types';
import { useT } from '../locale';
import { useCopy, usePublicLink, useSettingsPath } from './links';

type Props = {
  form: AdminForm;
  canPublish: boolean;
  onAccess: () => void;
  onShare: () => void;
  onEnable: (enabled: boolean) => void;
  onPublish: () => void;
};

/** Only the title of the form, the last item, gives way when the space gets tight. */
const oneLine = css`
  flex: 1 1 180px;
  min-width: 0;
  > ol {
    flex-wrap: nowrap;
  }
  li {
    flex: none;
  }
  li:last-child {
    flex: 0 1 auto;
    min-width: 0;
  }
`;

/** The way back to the list, and everything that can be done with the form as a whole. */
export function FormHeader({ form, canPublish, onEnable, onAccess, onShare, onPublish }: Props) {
  const t = useT();
  const settingsPath = useSettingsPath();
  const link = usePublicLink()(form.key);
  const copy = useCopy();
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 16,
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 24,
      }}
    >
      <Breadcrumb
        className={oneLine}
        items={[
          { title: <Link to={settingsPath}>{t('Public forms')}</Link> },
          { title: <Typography.Text ellipsis={{ tooltip: form.title }}>{form.title}</Typography.Text> },
        ]}
      />
      <Space wrap>
        <Space style={{ marginInlineEnd: 8 }}>
          {t('Enable form')}
          <Switch
            size="small"
            aria-label={t('Enable form')}
            checked={form.enabled}
            disabled={!form.published}
            onChange={onEnable}
          />
        </Space>
        <Button
          icon={<EyeOutlined />}
          disabled={!form.published || !form.enabled}
          onClick={() => window.open(link, '_blank', 'noopener,noreferrer')}
        >
          {t('View public form')}
        </Button>
        <Button icon={<SafetyOutlined />} onClick={onAccess}>
          {t('Access and security')}
        </Button>
        <Button icon={<ShareAltOutlined />} onClick={onShare}>
          {t('Share')}
        </Button>
        <Button icon={<LinkOutlined />} disabled={!form.published} onClick={() => copy(link)}>
          {t('Copy link')}
        </Button>
        <Button type="primary" disabled={!canPublish} onClick={onPublish}>
          {t('Publish')}
        </Button>
      </Space>
    </div>
  );
}
