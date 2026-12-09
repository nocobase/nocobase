/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import {
  DEFAULT_BASEMETAS_URL,
  DEFAULT_KKFILEVIEW_URL,
  DEFAULT_PREVIEWER_CONFIG,
  PREVIEWER_RESOURCE,
  PREVIEW_TYPES,
  type PreviewType,
} from './constants';

export interface FilePreviewerConfig {
  id?: string | number;
  previewType: PreviewType;
  kkFileViewUrl?: string;
  /** @deprecated use customExtensions instead */
  kkFileViewExtensions?: string;
  customExtensions?: string;
  basemetasUrl?: string;
}

export type PreviewerRequestMethod = 'GET' | 'POST' | 'PATCH';

/**
 * The minimal API client surface this module needs. Both `@nocobase/client` and `@nocobase/client-v2` provide an
 * `apiClient` that satisfies it, so the settings record is read and written the same way from both runtimes.
 */
export interface PreviewerConfigApiClient {
  request(params: {
    url: string;
    method?: PreviewerRequestMethod;
    data?: Record<string, unknown>;
    skipNotify?: boolean;
  }): Promise<unknown>;
}

const isRecord = (value: unknown): value is Record<string, unknown> => {
  return !!value && typeof value === 'object' && !Array.isArray(value);
};

const toPreviewType = (value: unknown): PreviewType => {
  return PREVIEW_TYPES.includes(value as PreviewType) ? (value as PreviewType) : DEFAULT_PREVIEWER_CONFIG.previewType;
};

const toTrimmedString = (value: unknown, fallback = ''): string => {
  return typeof value === 'string' ? value.trim() : fallback;
};

/** Fill in every field the previewers rely on, so callers never deal with partially filled records. */
export const normalizePreviewerConfig = (record: Record<string, unknown> | null | undefined): FilePreviewerConfig => {
  if (!isRecord(record)) {
    return { ...DEFAULT_PREVIEWER_CONFIG };
  }

  const legacyExtensions = toTrimmedString(record.kkFileViewExtensions);
  const customExtensions = toTrimmedString(record.customExtensions, legacyExtensions);

  return {
    id: typeof record.id === 'string' || typeof record.id === 'number' ? record.id : undefined,
    previewType: toPreviewType(record.previewType),
    kkFileViewUrl: toTrimmedString(record.kkFileViewUrl, DEFAULT_KKFILEVIEW_URL) || DEFAULT_KKFILEVIEW_URL,
    basemetasUrl: toTrimmedString(record.basemetasUrl, DEFAULT_BASEMETAS_URL) || DEFAULT_BASEMETAS_URL,
    customExtensions,
    kkFileViewExtensions: legacyExtensions,
  };
};

/** Extract the first settings record from a `list` response, tolerating the common response envelopes. */
export const pickPreviewerConfigRecord = (payload: unknown): Record<string, unknown> | null => {
  const body = isRecord(payload) && 'data' in payload ? payload.data : payload;
  const data = isRecord(body) && 'data' in body ? body.data : body;

  if (Array.isArray(data)) {
    return isRecord(data[0]) ? data[0] : null;
  }

  return isRecord(data) ? data : null;
};

let cachedConfig: FilePreviewerConfig | null = null;

export const getCachedConfig = (): FilePreviewerConfig => {
  return cachedConfig || { ...DEFAULT_PREVIEWER_CONFIG };
};

export const setCachedConfig = (config: Record<string, unknown> | FilePreviewerConfig | null): FilePreviewerConfig => {
  cachedConfig = config ? normalizePreviewerConfig(config as Record<string, unknown>) : null;
  return getCachedConfig();
};

export const clearCachedConfig = () => {
  cachedConfig = null;
};

/**
 * Read the settings record from the server and populate the module-level cache used by the `match` functions.
 * Failures are swallowed on purpose: the plugin must keep working with the default settings.
 */
export const loadPreviewerConfig = async (api: PreviewerConfigApiClient): Promise<FilePreviewerConfig> => {
  try {
    const response = await api.request({
      url: `${PREVIEWER_RESOURCE}:list`,
      skipNotify: true,
    });
    setCachedConfig(pickPreviewerConfigRecord(response));
  } catch (error) {
    console.warn('[file-previewer-pro] failed to load settings, falling back to defaults', error);
  }
  return getCachedConfig();
};

let pendingConfigLoad: Promise<FilePreviewerConfig> | null = null;

/**
 * Load the settings at most once per page session. Unlike {@link loadPreviewerConfig} this is safe to call while the
 * user is still anonymous: a failed request is not cached, so the next call (after sign-in) tries again.
 */
export const ensurePreviewerConfig = async (api: PreviewerConfigApiClient): Promise<FilePreviewerConfig> => {
  if (cachedConfig) {
    return cachedConfig;
  }
  if (!pendingConfigLoad) {
    pendingConfigLoad = loadPreviewerConfig(api)
      .then((config) => {
        if (!cachedConfig) {
          pendingConfigLoad = null;
        }
        return config;
      })
      .catch((error) => {
        pendingConfigLoad = null;
        throw error;
      });
  }
  return pendingConfigLoad;
};

export interface PreviewFileUrlParams {
  fileId: string | number;
  collection?: string;
}

/**
 * Ask the plugin's server for a short-lived URL that an external preview service can fetch without a NocoBase session.
 * Returns null when the file has no id (e.g. a bare URL picked up from a link) or when signing fails, in which case the
 * caller falls back to the plain file URL.
 */
export const requestPreviewFileUrl = async (
  api: PreviewerConfigApiClient,
  { fileId, collection = 'attachments' }: PreviewFileUrlParams,
): Promise<string | null> => {
  try {
    const response = await api.request({
      url: `${PREVIEWER_RESOURCE}:createPreviewUrl?filterByTk=${encodeURIComponent(
        String(fileId),
      )}&collection=${encodeURIComponent(collection)}`,
      skipNotify: true,
    });
    const body = isRecord(response) && 'data' in response ? response.data : response;
    const payload = isRecord(body) && 'data' in body ? body.data : body;
    const relativeUrl = isRecord(payload) && typeof payload.url === 'string' ? payload.url : '';
    if (!relativeUrl) {
      return null;
    }
    // The server returns a same-origin path; prefix it with the browser origin so the preview service gets an address
    // it can actually reach (the server-side host header may be an internal proxy address).
    if (relativeUrl.startsWith('/') && typeof window !== 'undefined') {
      return `${window.location.origin}${relativeUrl}`;
    }
    return relativeUrl;
  } catch (error) {
    console.warn('[file-previewer-pro] failed to create a preview URL', error);
    return null;
  }
};

/** Persist the settings to the single settings record and refresh the cache. */
export const savePreviewerConfig = async (
  api: PreviewerConfigApiClient,
  values: FilePreviewerConfig,
): Promise<FilePreviewerConfig> => {
  const data = values as unknown as Record<string, unknown>;

  if (values.id != null) {
    await api.request({
      url: `${PREVIEWER_RESOURCE}:update?filterByTk=${values.id}`,
      method: 'PATCH',
      data,
    });
  } else {
    await api.request({
      url: `${PREVIEWER_RESOURCE}:create`,
      method: 'POST',
      data,
    });
  }

  return setCachedConfig(values);
};
