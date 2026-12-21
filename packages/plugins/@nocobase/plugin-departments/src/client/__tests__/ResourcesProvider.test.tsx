/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import React, { useContext } from 'react';
import { APIClientProvider, mockAPIClient } from '@nocobase/client';
import { act, renderHook, waitFor } from '@testing-library/react';
import { ResourcesContext, ResourcesProvider } from '../ResourcesProvider';

describe('department members', () => {
  it('loads the selected user with departments and resets the user filter when switching views', async () => {
    const { apiClient, mockRequest } = mockAPIClient();
    const candidate = { id: 10, username: 'alice' };
    const department = { id: 2, title: 'Engineering', parent: { id: 1, title: 'Headquarters' } };
    const member = { ...candidate, departments: [department] };
    const empty = { data: [], meta: { count: 0 } };
    const selected = { data: [member], meta: { count: 1, page: 1 } };
    mockRequest.onGet('departments:list').reply(200, { data: [] });
    mockRequest.onGet('users:list').reply(({ params }) => {
      const filter = JSON.parse(params.filter);
      return [200, filter.id === candidate.id ? selected : empty];
    });

    const { result } = renderHook(() => useContext(ResourcesContext), {
      wrapper: ({ children }) => (
        <APIClientProvider apiClient={apiClient}>
          <ResourcesProvider>{children}</ResourcesProvider>
        </APIClientProvider>
      ),
    });
    const service = () => result.current.usersResource.service;
    await waitFor(() => expect(service().data).toEqual(empty));
    await act(async () => {
      await service().runAsync({ page: 3, filter: { nickname: 'Bob' } });
    });
    act(() => result.current.setUser(candidate));
    await waitFor(() => expect(service().data).toEqual(selected));
    const lastParams = () => mockRequest.history.get.filter((request) => request.url === 'users:list').at(-1).params;
    expect(lastParams()).toMatchObject({
      filter: JSON.stringify({ id: candidate.id }),
      appends: ['departments', 'departments.parent(recursively=true)'],
    });
    expect(lastParams().page ?? 1).toBe(1);

    act(() => result.current.setUser(null));
    await waitFor(() => expect(service().data).toEqual(empty));
    expect(JSON.parse(lastParams().filter)).toEqual({});

    act(() => result.current.setUser(candidate));
    await waitFor(() => expect(service().data).toEqual(selected));
    act(() => result.current.setDepartment(department));
    await waitFor(() => expect(service().data).toEqual(empty));
    expect(JSON.parse(lastParams().filter)).toEqual({ 'departments.id': department.id });
    expect(result.current.user).toBeNull();
  });
});
