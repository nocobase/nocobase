/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { LeftOutlined } from '@ant-design/icons';
import { css } from '@emotion/css';
import {
  getV2EffectiveBasePath,
  stripModernClientPrefix,
  useApp,
  useCurrentUserContext,
  useKeepAlive,
} from '@nocobase/client-v2';
import { useDebounceFn, useRequest } from 'ahooks';
import { Badge, Button, Empty, List, Space, Spin, Tabs, Typography } from 'antd';
import React, { type PropsWithChildren, useEffect, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { InAppMessagesDefinition, type Channel, type Message } from '../../types';
import { useInAppMessageTranslation, useT } from '../locale';
import type { ChannelStatus } from '../state';

const rowClass = css`
  display: flex;
  flex-direction: column;
  gap: 4px;
  width: 100%;
  border: 0;
  padding: 4px 0;
  background: transparent;
  text-align: start;
  overflow-wrap: anywhere;
  cursor: pointer;
`;

const PAGE_SIZE = 30;
const readEvent = 'mobile-inbox:read';

function useInboxRefresh(refresh: () => void) {
  const { eventBus } = useApp();
  const { run, cancel } = useDebounceFn(refresh, { wait: 80, maxWait: 500 });
  useEffect(() => {
    const events = ['ws:message:in-app-message:created', 'ws:message:in-app-message:updated', readEvent];
    events.forEach((event) => eventBus.addEventListener(event, run));
    return () => {
      events.forEach((event) => eventBus.removeEventListener(event, run));
      cancel();
    };
  }, [eventBus, run, cancel]);
}

function UnreadBadge({ children }: PropsWithChildren) {
  const { apiClient } = useApp();
  const { data, refresh } = useRequest(async () => {
    const result = await apiClient.request<{ data: { count: number } }>({ url: 'myInAppMessages:count' });
    return Number(result.data.data.count);
  });
  useInboxRefresh(refresh);
  return (
    <Badge count={data} size="small">
      {children}
    </Badge>
  );
}

export function MobileInAppInboxBadge({ children }: PropsWithChildren) {
  const userId = useCurrentUserContext()?.data?.data?.id;
  return userId == null ? <>{children}</> : <UnreadBadge key={userId}>{children}</UnreadBadge>;
}

type InboxRow = {
  key: string;
  title: string;
  description: string;
  timestamp: string | number;
  unread: number;
  message?: Message;
};

export function getMobileMessageHref(target: unknown, publicPath: string, basename: string) {
  if (typeof target !== 'string') return;
  if (/^https?:\/\//i.test(target)) return target;
  if (!target.startsWith('/') || target.startsWith('//') || /[\\\t\n\r]/.test(target)) return;
  // Legacy mobile and desktop routes live outside the modern client's basename.
  const base = basename.replace(/\/+$/, '');
  const modern = publicPath.replace(/\/+$/, '');
  if (/^\/(m|admin)(?:[/?#]|$)/.test(target)) {
    const appSuffix = base.startsWith(modern + '/') ? base.slice(modern.length) : '';
    return stripModernClientPrefix(publicPath).replace(/\/+$/, '') + appSuffix + target;
  }
  if (/^\/mobile(?:[/?#]|$)/.test(target)) return base + target;
  return target;
}

function InboxList({
  channel,
  status,
  openChannel,
}: {
  channel: string | null;
  status: ChannelStatus;
  openChannel: (name: string, title: string) => void;
}) {
  const app = useApp();
  const { t } = useInAppMessageTranslation();
  const compileT = useT();
  const [limit, setLimit] = useState(PAGE_SIZE);
  const {
    data: rows = [],
    loading,
    error,
    refresh,
  } = useRequest(
    async (): Promise<InboxRow[]> => {
      if (channel) {
        const filter = status === 'all' ? { channelName: channel } : { channelName: channel, status };
        const result = await app.apiClient.request<{ data: { messages: Message[] } }>({
          url: 'myInAppMessages:list',
          params: { filter, limit: limit + 1 },
        });
        return result.data.data.messages.map((message) => ({
          key: message.id,
          title: message.title,
          description: message.content,
          timestamp: message.receiveTimestamp,
          unread: Number(message.status === 'unread'),
          message,
        }));
      }
      const result = await app.apiClient.request<{ data: Channel[] }>({
        url: 'myInAppChannels:list',
        params: { filter: { status }, limit: limit + 1 },
      });
      return result.data.data.map((item) => ({
        key: item.name,
        title: compileT(item.title || item.name),
        description: item.latestMsgTitle,
        timestamp: item.latestMsgReceiveTimestamp,
        unread: status === 'read' ? 0 : Number(item.unreadMsgCnt),
      }));
    },
    { refreshDeps: [limit] },
  );
  useInboxRefresh(refresh);

  const { run: openMessage } = useRequest(
    async (message: Message) => {
      if (message.status === 'unread') {
        await app.apiClient.request({
          resource: InAppMessagesDefinition.name,
          action: 'updateMyOwn',
          method: 'post',
          params: { filterByTk: message.id, values: { status: 'read' } },
        });
        app.eventBus.dispatchEvent(new Event(readEvent));
      }
      const href = getMobileMessageHref(
        message.options?.mobileUrl || message.options?.url,
        app.getPublicPath(),
        getV2EffectiveBasePath(app),
      );
      if (href) window.location.assign(href);
    },
    { manual: true },
  );

  if (error)
    return (
      <Button onClick={refresh}>
        {t('Loading failed,')} {t('please reload')}
      </Button>
    );
  if (loading && !rows.length) return <Spin />;
  return (
    <List
      dataSource={rows.slice(0, limit)}
      locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} /> }}
      loadMore={
        rows.length > limit && (
          <Button block loading={loading} onClick={() => setLimit(limit + PAGE_SIZE)}>
            {t('Loading more')}
          </Button>
        )
      }
      renderItem={(row) => (
        <List.Item key={row.key}>
          <button
            type="button"
            className={rowClass}
            onClick={() => (row.message ? openMessage(row.message) : openChannel(row.key, row.title))}
          >
            <Space>
              <Typography.Text strong>{row.title}</Typography.Text>
              <Badge count={row.unread} dot={!!row.message && !!row.unread} />
            </Space>
            <Typography.Text>{row.description}</Typography.Text>
            <Typography.Text type="secondary">{new Date(Number(row.timestamp)).toLocaleString()}</Typography.Text>
          </button>
        </List.Item>
      )}
    />
  );
}

export function MobileInAppInbox() {
  const { t } = useInAppMessageTranslation();
  const userId = useCurrentUserContext()?.data?.data?.id;
  const { active } = useKeepAlive();
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const channel = params.get('channel');
  const filter = params.get('status');
  const status = filter === 'read' || filter === 'unread' ? filter : 'all';
  const select = (name: string | null, nextStatus = status, channelTitle?: string) => {
    const next = new URLSearchParams(params);
    if (name) next.set('channel', name);
    else next.delete('channel');
    if (nextStatus === 'all') next.delete('status');
    else next.set('status', nextStatus);
    setParams(next, { replace: !name, state: { channelTitle } });
  };
  if (!active || userId == null) return null;
  return (
    <section style={{ height: '100%', overflowY: 'auto', padding: 12 }}>
      {channel ? (
        <Space>
          <Button type="text" icon={<LeftOutlined />} aria-label={t('Back to messages')} onClick={() => select(null)} />
          <Typography.Title level={4} style={{ margin: 0 }}>
            {location.state?.channelTitle || channel}
          </Typography.Title>
        </Space>
      ) : (
        <Typography.Title level={4}>{t('Message')}</Typography.Title>
      )}
      {!channel && (
        <Tabs
          activeKey={status}
          onChange={(key: ChannelStatus) => select(null, key)}
          items={[
            { key: 'all', label: t('All') },
            { key: 'unread', label: t('Unread') },
            { key: 'read', label: t('Read') },
          ]}
        />
      )}
      <InboxList
        key={JSON.stringify([userId, channel, status])}
        channel={channel}
        status={status}
        openChannel={(name, title) => select(name, status, title)}
      />
    </section>
  );
}
