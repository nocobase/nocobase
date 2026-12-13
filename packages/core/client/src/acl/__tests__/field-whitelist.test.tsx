/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { renderHook } from '@nocobase/test/client';
import React from 'react';
import { ACLActionParamsContext, useACLFieldWhitelist } from '../ACLProvider';

describe('form field whitelist', () => {
  it.each([
    { params: {}, title: true, body: true },
    { params: { actionName: 'create', whitelist: [] }, title: false, body: false },
    { params: { actionName: 'update', whitelist: [] }, title: true, body: true },
    { params: { actionName: 'create' }, title: true, body: true },
    { params: { whitelist: ['title'] }, title: true, body: false },
  ])('checks form fields with action params $params', ({ params, title, body }) => {
    const { result } = renderHook(() => useACLFieldWhitelist(), {
      wrapper: ({ children }) => (
        <ACLActionParamsContext.Provider value={params}>{children}</ACLActionParamsContext.Provider>
      ),
    });
    expect(result.current.schemaInWhitelist({ name: 'title', 'x-collection-field': 'notices.title' })).toBe(title);
    expect(result.current.schemaInWhitelist({ name: 'body', 'x-collection-field': 'notices.body' })).toBe(body);
    expect(result.current.schemaInWhitelist({ name: 'layout' })).toBe(true);
  });
});
