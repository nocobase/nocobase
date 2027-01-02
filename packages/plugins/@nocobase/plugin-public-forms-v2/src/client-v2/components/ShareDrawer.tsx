/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Alert, Button, Drawer, Empty, Input, QRCode, Space, theme, Typography } from 'antd';
import React from 'react';
import type { AdminForm } from '../../common/types';
import { useT } from '../locale';
import { useCopy, usePublicLink } from './links';

const escape = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function ShareDrawer({ form, onClose }: { form: AdminForm; onClose: () => void }) {
  const t = useT();
  return (
    <Drawer open title={t('Share')} width="min(480px, 100vw)" onClose={onClose}>
      {form.published ? (
        <Links form={form} title={form.title} />
      ) : (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={t('Publish the form first. Then its link and QR code appear here.')}
          style={{ margin: '48px 0' }}
        />
      )}
    </Drawer>
  );
}

function Links({ form, title }: { form: AdminForm; title: string }) {
  const t = useT();
  const link = usePublicLink()(form.key);
  const code = `<iframe src="${link}" title="${escape(title)}" width="100%" height="720" style="border:0"></iframe>`;
  return (
    <>
      {form.enabled ? null : (
        <Alert
          type="warning"
          showIcon
          message={t('The form is disabled. Visitors only see that it is closed.')}
          style={{ marginBottom: 24 }}
        />
      )}
      <CopyField title={t('Link')} value={link} action={t('Copy link')} />
      <CopyField title={t('Embed in a website')} value={code} action={t('Copy code')} />
      <Typography.Paragraph type="secondary" style={{ marginTop: 8 }}>
        {t('Which websites may embed the form is decided by the web server, not by this plugin.')}
      </Typography.Paragraph>
      <Typography.Title level={5} style={{ marginTop: 24 }}>
        {t('QR code')}
      </Typography.Title>
      <QRCode value={link} size={180} />
    </>
  );
}

/** Text to copy. It looks disabled but can still be selected, because browsers only copy by script on HTTPS pages. */
function CopyField({ title, value, action }: { title: string; value: string; action: string }) {
  const { token } = theme.useToken();
  const copy = useCopy();
  return (
    <section style={{ marginBottom: 16 }}>
      <Typography.Title level={5} style={{ marginTop: 0 }}>
        {title}
      </Typography.Title>
      <Space.Compact style={{ width: '100%' }}>
        <Input
          readOnly
          value={value}
          aria-label={title}
          style={{
            background: token.colorBgContainerDisabled,
            borderColor: token.colorBorder,
            boxShadow: 'none',
            color: token.colorTextTertiary,
            textOverflow: 'ellipsis',
          }}
        />
        <Button onClick={() => copy(value)}>{action}</Button>
      </Space.Compact>
    </section>
  );
}
