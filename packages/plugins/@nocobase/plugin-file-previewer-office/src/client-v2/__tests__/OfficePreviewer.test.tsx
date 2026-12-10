/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { OfficePreviewer } from '../OfficePreviewer';
import { getOfficePreviewUrl } from '../utils';

vi.mock('@nocobase/client-v2', () => ({ useApp: () => ({ apiClient }) }));
vi.mock(
  '@nocobase/plugin-file-manager/client-v2',
  () => import('../../../../plugin-file-manager/src/client-v2/previewer/filePreviewTypes'),
);
vi.mock('../locale', () => ({ useT: () => (key: string) => key }));

const apiClient = { request: vi.fn() };
const files = [{ url: 'https://cdn.example.com/first.xlsx' }, { url: '/files/main/main/attachments/2.xlsx' }];
const props = { list: files, onDownload: vi.fn() };
const label = 'Open in new window';

describe('OfficePreviewer', () => {
  it('links to the current viewer and clears the previous target while switching attachments', async () => {
    let resolveRequest: (response: { data: { url: string } }) => void;
    apiClient.request.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveRequest = resolve;
      }),
    );
    const { rerender } = render(<OfficePreviewer {...props} file={files[0]} index={0} open />);
    const first = await screen.findByRole('link', { name: label });
    expect(first.getAttribute('href')).toBe(getOfficePreviewUrl(files[0]));
    expect(first.getAttribute('target')).toBe('_blank');

    rerender(<OfficePreviewer {...props} file={files[1]} index={1} open />);
    expect(screen.queryByRole('link', { name: label })).toBeNull();
    expect(screen.getByRole('button', { name: label })).toBeDisabled();
    const signedUrl = 'https://cdn.example.com/second.xlsx?signature=2';
    await act(async () => resolveRequest({ data: { url: signedUrl } }));
    const second = await screen.findByRole('link', { name: label });
    expect(second.getAttribute('href')).toBe(getOfficePreviewUrl(signedUrl));
    expect(second.getAttribute('href')).toBe(screen.getByTitle('Office file preview').getAttribute('src'));

    rerender(<OfficePreviewer {...props} file={files[0]} index={0} open />);
    await waitFor(() =>
      expect(screen.getByRole('link', { name: label }).getAttribute('href')).toBe(getOfficePreviewUrl(files[0])),
    );
  });
});
