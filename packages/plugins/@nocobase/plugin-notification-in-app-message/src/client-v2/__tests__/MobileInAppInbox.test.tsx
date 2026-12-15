/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { getMobileMessageHref, MobileInAppInbox, MobileInAppInboxBadge } from '../components/MobileInAppInbox';

const { request, eventBus } = vi.hoisted(() => ({ request: vi.fn(), eventBus: new EventTarget() }));
vi.mock('@nocobase/client-v2', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@nocobase/client-v2')>()),
  useApp: () => ({ apiClient: { request }, eventBus, getPublicPath: () => '/v/' }),
  useCurrentUserContext: () => ({ data: { data: { id: 1 } } }),
}));
vi.mock('../locale', () => ({
  useInAppMessageTranslation: () => ({ t: (key: string) => key }),
  useT: () => (key: string) => key,
}));

describe('mobile inbox', () => {
  it('keeps the selected channel open after its last unread message is read and updates the tab badge', async () => {
    let unread = 1;
    request.mockImplementation(async ({ url, action, params }) => {
      if (action === 'updateMyOwn') {
        expect(params).toEqual({ filterByTk: 'item-1', values: { status: 'read' } });
        unread = 0;
        return {};
      }
      if (url === 'myInAppMessages:count') return { data: { data: { count: unread } } };
      if (url === 'myInAppChannels:list')
        return {
          data: {
            data: [
              {
                name: 'a',
                title: 'Channel A',
                latestMsgTitle: 'First',
                latestMsgReceiveTimestamp: 1,
                unreadMsgCnt: unread,
              },
              {
                name: 'b',
                title: 'Channel B',
                latestMsgTitle: 'Second',
                latestMsgReceiveTimestamp: 2,
                unreadMsgCnt: 1,
              },
            ],
          },
        };
      expect(params.filter).toEqual({ channelName: 'a', status: 'unread' });
      return {
        data: {
          data: {
            messages: unread
              ? [{ id: 'item-1', title: 'Message A', status: 'unread', content: 'Content A', receiveTimestamp: 1 }]
              : [],
          },
        },
      };
    });
    render(
      <MemoryRouter initialEntries={['/mobile/inbox?status=unread']}>
        <MobileInAppInboxBadge>
          <span>Inbox</span>
        </MobileInAppInboxBadge>
        <MobileInAppInbox />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('button', { name: /Channel A/ }));
    fireEvent.click(await screen.findByRole('button', { name: /Content A/ }));
    await waitFor(() => {
      expect(screen.queryByText('Content A')).toBeNull();
      expect(document.querySelector('.ant-badge-count')).toBeNull();
    });
    expect(screen.getByRole('heading', { name: 'Channel A' })).toBeVisible();
    unread = 2;
    act(() => eventBus.dispatchEvent(new Event('ws:message:in-app-message:created')));
    await waitFor(() => expect(document.querySelector('.ant-badge-count')).toHaveAttribute('title', '2'));
    fireEvent.click(screen.getByRole('button', { name: 'Back to messages' }));
    expect(await screen.findByRole('button', { name: /Channel B/ })).toBeVisible();
  });

  it('retries the channel list and loads the next page', async () => {
    const channels = Array.from({ length: 31 }, (_, index) => ({
      name: String(index),
      title: 'Group ' + index,
      latestMsgReceiveTimestamp: 1,
      unreadMsgCnt: 0,
    }));
    request.mockRejectedValueOnce(new Error('offline')).mockImplementation(async ({ params }) => ({
      data: { data: channels.slice(0, params.limit) },
    }));
    render(
      <MemoryRouter>
        <MobileInAppInbox />
      </MemoryRouter>,
    );
    fireEvent.click(await screen.findByRole('button', { name: /please reload/ }));
    await screen.findByRole('button', { name: /Group 29/ });
    expect(screen.queryByText('Group 30')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Loading more' }));
    expect(await screen.findByText('Group 30')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Loading more' })).toBeNull();
  });

  it.each([
    ['/m/page/orders', '/apps/shop/m/page/orders'],
    ['/admin/orders', '/apps/shop/admin/orders'],
    ['/mobile/orders', '/v/apps/shop/mobile/orders'],
    ['/v/apps/shop/mobile/orders?tab=2', '/v/apps/shop/mobile/orders?tab=2'],
    ['https://example.com/order', 'https://example.com/order'],
    ['javascript:alert(1)', undefined],
  ])('resolves the configured detail link %s', (url, expected) => {
    expect(getMobileMessageHref(url, '/v/', '/v/apps/shop/')).toBe(expected);
  });
});
