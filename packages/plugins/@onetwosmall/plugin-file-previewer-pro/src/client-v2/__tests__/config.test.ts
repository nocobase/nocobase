/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearCachedConfig,
  getCachedConfig,
  loadPreviewerConfig,
  normalizePreviewerConfig,
  pickPreviewerConfigRecord,
  savePreviewerConfig,
  setCachedConfig,
  type PreviewerConfigApiClient,
} from '../../shared/config';
import { DEFAULT_BASEMETAS_URL, DEFAULT_KKFILEVIEW_URL } from '../../shared/constants';

const createApi = (response?: unknown) => {
  const request = vi.fn().mockResolvedValue(response ?? { data: { data: [] } });
  return { request } as unknown as PreviewerConfigApiClient & { request: ReturnType<typeof vi.fn> };
};

beforeEach(() => {
  clearCachedConfig();
});

describe('normalizePreviewerConfig', () => {
  it('falls back to the default config when there is no record', () => {
    expect(normalizePreviewerConfig(null)).toMatchObject({
      previewType: 'microsoft',
      kkFileViewUrl: DEFAULT_KKFILEVIEW_URL,
      basemetasUrl: DEFAULT_BASEMETAS_URL,
      customExtensions: '',
    });
  });

  it('keeps known values and fills the missing service urls', () => {
    const config = normalizePreviewerConfig({ id: 7, previewType: 'kkfileview', kkFileViewUrl: ' http://kk:8012 ' });
    expect(config.id).toBe(7);
    expect(config.previewType).toBe('kkfileview');
    expect(config.kkFileViewUrl).toBe('http://kk:8012');
    expect(config.basemetasUrl).toBe(DEFAULT_BASEMETAS_URL);
  });

  it('falls back to microsoft for an unknown preview type', () => {
    expect(normalizePreviewerConfig({ previewType: 'unknown-service' }).previewType).toBe('microsoft');
  });

  it('migrates the legacy kkFileViewExtensions field', () => {
    expect(normalizePreviewerConfig({ kkFileViewExtensions: 'pdf,dwg' }).customExtensions).toBe('pdf,dwg');
  });

  it('prefers customExtensions over the legacy field', () => {
    expect(
      normalizePreviewerConfig({ kkFileViewExtensions: 'pdf,dwg', customExtensions: 'docx' }).customExtensions,
    ).toBe('docx');
  });
});

describe('pickPreviewerConfigRecord', () => {
  it('reads the record from a list envelope', () => {
    expect(pickPreviewerConfigRecord({ data: { data: [{ id: 1 }] } })).toEqual({ id: 1 });
  });

  it('reads a bare record and returns null for empty lists', () => {
    expect(pickPreviewerConfigRecord({ data: { data: { id: 2 } } })).toEqual({ id: 2 });
    expect(pickPreviewerConfigRecord({ data: { data: [] } })).toBeNull();
    expect(pickPreviewerConfigRecord(null)).toBeNull();
  });
});

describe('config cache', () => {
  it('returns the default config before anything is cached', () => {
    expect(getCachedConfig().previewType).toBe('microsoft');
  });

  it('stores a normalized snapshot', () => {
    expect(setCachedConfig({ previewType: 'basemetas' }).previewType).toBe('basemetas');
    expect(getCachedConfig().previewType).toBe('basemetas');
  });

  it('resets to the default config', () => {
    setCachedConfig({ previewType: 'kkfileview' });
    clearCachedConfig();
    expect(getCachedConfig().previewType).toBe('microsoft');
  });
});

describe('loadPreviewerConfig', () => {
  it('loads the first record into the cache', async () => {
    const api = createApi({ data: { data: [{ id: 3, previewType: 'kkfileview' }] } });
    const config = await loadPreviewerConfig(api);
    expect(api.request).toHaveBeenCalledWith({ url: 'filePreviewer:list', skipNotify: true });
    expect(config.id).toBe(3);
    expect(getCachedConfig().previewType).toBe('kkfileview');
  });

  it('keeps the defaults when the request fails', async () => {
    const api = { request: vi.fn().mockRejectedValue(new Error('offline')) } as unknown as PreviewerConfigApiClient;
    const config = await loadPreviewerConfig(api);
    expect(config.previewType).toBe('microsoft');
  });
});

describe('savePreviewerConfig', () => {
  it('updates the existing record and refreshes the cache', async () => {
    const api = createApi();
    const saved = await savePreviewerConfig(api, { id: 9, previewType: 'kkfileview', customExtensions: 'pdf' });
    expect(api.request).toHaveBeenCalledWith(
      expect.objectContaining({ url: 'filePreviewer:update?filterByTk=9', method: 'PATCH' }),
    );
    expect(saved.previewType).toBe('kkfileview');
    expect(getCachedConfig().customExtensions).toBe('pdf');
  });

  it('creates a record when there is no id yet', async () => {
    const api = createApi();
    await savePreviewerConfig(api, { previewType: 'basemetas' });
    expect(api.request).toHaveBeenCalledWith(expect.objectContaining({ url: 'filePreviewer:create', method: 'POST' }));
  });
});
