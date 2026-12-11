/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { filePreviewTypes, type FilePreviewType } from '@nocobase/plugin-file-manager/client-v2';
import PluginFilePreviewerOfficeClient from '../../client';
import PluginFilePreviewerOfficeClientV2 from '..';
import { getOfficePreviewUrl } from '../utils';

vi.mock('@nocobase/client', () => ({ Plugin: class {}, attachmentFileTypes: { add: vi.fn() } }));
vi.mock('@nocobase/client-v2', () => ({ Plugin: class {}, useApp: () => ({ apiClient }) }));
vi.mock(
  '@nocobase/plugin-file-manager/client-v2',
  () => import('../../../../plugin-file-manager/src/client-v2/previewer/filePreviewTypes'),
);
vi.mock(
  '@nocobase/plugin-file-manager/client',
  () => import('../../../../plugin-file-manager/src/client-v2/previewer/filePreviewTypes'),
);
vi.mock('../locale', () => ({ useT: () => (key: string) => key }));

const apiClient = { request: vi.fn() };
const files = [{ url: 'https://cdn.example.com/first.docx' }, { url: '/files/main/main/attachments/2.xlsx' }];
const label = 'Open in new window';

describe('OfficePreviewer', () => {
  it.each([PluginFilePreviewerOfficeClient, PluginFilePreviewerOfficeClientV2])(
    '%s registers an Office preview that opens the current attachment after switching',
    async (PluginEntry) => {
      const registrations: FilePreviewType[] = [];
      const add = vi.spyOn(filePreviewTypes, 'add').mockImplementation((type) => {
        registrations.push(type);
      });
      try {
        await PluginEntry.prototype.load();
      } finally {
        add.mockRestore();
      }
      const OfficePreviewer = registrations.find((type) => type.match(files[0]))?.Previewer;
      if (!OfficePreviewer) throw new Error('The client entry did not register an Office previewer');

      let resolveRequest: (response: { data: { url: string } }) => void;
      apiClient.request.mockReturnValueOnce(
        new Promise((resolve) => {
          resolveRequest = resolve;
        }),
      );
      const props = { list: files, onDownload: vi.fn(), onClose: vi.fn(), onOpenChange: vi.fn() };
      const { rerender } = render(<OfficePreviewer {...props} file={files[0]} index={0} open />);
      const first = await screen.findByRole('link', { name: label });
      expect(first.getAttribute('href')).toBe(getOfficePreviewUrl(files[0]));
      expect(first.getAttribute('target')).toBe('_blank');
      const footer = first.closest<HTMLElement>('.ant-modal-footer');
      if (!footer) throw new Error('Expected the Office actions in the modal footer');
      expect(Array.from(footer.querySelectorAll('a, button'), (action) => action.textContent)).toEqual([
        label,
        'Download',
        'Close',
      ]);
      expect(within(footer).queryByRole('img', { name: 'download' })).toBeNull();

      rerender(<OfficePreviewer {...props} file={files[1]} index={1} open />);
      expect(screen.queryByRole('link', { name: label })).toBeNull();
      expect(screen.getByRole('button', { name: label })).toBeDisabled();
      const signedUrl = 'https://cdn.example.com/second.xlsx?signature=2';
      await act(async () => resolveRequest({ data: { url: signedUrl } }));
      const second = await screen.findByRole('link', { name: label });
      expect(second.getAttribute('href')).toBe(getOfficePreviewUrl(signedUrl));
      expect(second.getAttribute('href')).toBe(screen.getByTitle('Office file preview').getAttribute('src'));

      fireEvent.click(within(footer).getByRole('button', { name: 'Download' }));
      expect(props.onDownload).toHaveBeenCalledWith(files[1]);

      rerender(<OfficePreviewer {...props} file={files[0]} index={0} open />);
      await waitFor(() =>
        expect(screen.getByRole('link', { name: label }).getAttribute('href')).toBe(getOfficePreviewUrl(files[0])),
      );
      fireEvent.click(within(footer).getByRole('button', { name: 'Close' }));
      expect(props.onOpenChange).toHaveBeenCalledWith(false);
      expect(props.onClose).toHaveBeenCalledTimes(1);
    },
  );
});
