/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { LeftOutlined, RightOutlined } from '@ant-design/icons';
import { css } from '@emotion/css';
import {
  getV2EffectiveBasePath,
  stripModernClientPrefix,
  useApp,
  useCurrentUserContext,
  useKeepAlive,
} from '@nocobase/client-v2';
import { dayjs } from '@nocobase/utils/client';
import relativeTime from 'dayjs/plugin/relativeTime';
import { useDebounceFn, useRequest } from 'ahooks';
import { Badge, Button, Empty, Flex, List, Spin, Tabs, theme, Typography } from 'antd';
import React, { type PropsWithChildren, useEffect, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { InAppMessagesDefinition, type Channel, type Message } from '../../types';
import { useInAppMessageTranslation, useT } from '../locale';
import type { ChannelStatus } from '../state';

dayjs.extend(relativeTime);

const rowClass = css`
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 62px;
  padding: 10px 0;
  border: 0;
  background: transparent;
  text-align: start;
  font: inherit;
  cursor: pointer;
  .row-content {
    min-width: 0;
    flex: 1;
    overflow-wrap: anywhere;
  }
  time {
    flex: none;
  }
`;

const tabsClass = css`
  > .ant-tabs-nav {
    margin: 0;
  }
  .ant-tabs-nav-list {
    width: 100%;
  }
  .ant-tabs-tab {
    flex: 1;
    min-height: 46px;
    justify-content: center;
  }
  .ant-tabs-tab-btn {
    width: 100%;
    text-align: center;
  }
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
    <Badge count={data} size="small" offset={[0, 6]} className={css({ color: 'inherit', lineHeight: 1 })}>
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
  const { token } = theme.useToken();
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
      style={{ background: token.colorBgContainer, paddingInline: 12 }}
      dataSource={rows.slice(0, limit)}
      locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} /> }}
      loadMore={
        rows.length > limit && (
          <Button block loading={loading} onClick={() => setLimit(limit + PAGE_SIZE)}>
            {t('Loading more')}
          </Button>
        )
      }
      renderItem={(row) => {
        const date = dayjs(Number(row.timestamp));
        return (
          <List.Item key={row.key} style={{ padding: 0 }}>
            <button
              type="button"
              className={rowClass}
              onClick={() => (row.message ? openMessage(row.message) : openChannel(row.key, row.title))}
            >
              {row.message && (
                <span style={{ width: 16, textAlign: 'center' }}>
                  {row.unread > 0 && <Badge dot aria-label={t('Unread')} />}
                </span>
              )}
              <span className="row-content">
                <Flex component="span" justify="space-between" align="baseline" gap={8}>
                  <Typography.Text>{row.title}</Typography.Text>
                  <time
                    title={date.format('YYYY-MM-DD HH:mm:ss')}
                    style={{ color: token.colorTextSecondary, fontSize: 12 }}
                  >
                    {date.fromNow(true)}
                  </time>
                </Flex>
                <Flex component="span" justify="space-between" align="center" gap={8}>
                  <Typography.Text type="secondary" ellipsis={!row.message} style={{ fontSize: 12 }}>
                    {row.description}
                  </Typography.Text>
                  {!row.message && <Badge count={row.unread} size="small" />}
                </Flex>
              </span>
              {(!row.message || row.message.options?.mobileUrl || row.message.options?.url) && (
                <RightOutlined aria-hidden style={{ color: token.colorTextQuaternary }} />
              )}
            </button>
          </List.Item>
        );
      }}
    />
  );
}

export function MobileInAppInbox() {
  const { token } = theme.useToken();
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
    <section style={{ height: '100%', display: 'flex', flexDirection: 'column', background: token.colorBgLayout }}>
      <header style={{ background: token.colorBgContainer }}>
        <Flex align="center" justify="center" style={{ height: 46, position: 'relative', paddingInline: 48 }}>
          {channel && (
            <Button
              type="text"
              icon={<LeftOutlined />}
              aria-label={t('Back to messages')}
              onClick={() => select(null)}
              style={{ position: 'absolute', insetInlineStart: 4, width: 40, height: 40 }}
            />
          )}
          <Typography.Title level={4} ellipsis style={{ margin: 0, fontSize: 18, fontWeight: 500 }}>
            {channel ? location.state?.channelTitle || channel : t('Message')}
          </Typography.Title>
        </Flex>
        {!channel && (
          <Tabs
            className={tabsClass}
            tabBarGutter={0}
            indicator={{ size: 24 }}
            activeKey={status}
            onChange={(key: ChannelStatus) => select(null, key)}
            items={[
              { key: 'all', label: t('All') },
              { key: 'unread', label: t('Unread') },
              { key: 'read', label: t('Read') },
            ]}
          />
        )}
      </header>
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: 8 }}>
        <InboxList
          key={JSON.stringify([userId, channel, status])}
          channel={channel}
          status={status}
          openChannel={(name, title) => select(name, status, title)}
        />
      </div>
    </section>
  );
}
