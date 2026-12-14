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
  IMAGE_EXTS,
  KKFILEVIEW_DEFAULT_EXTENSIONS,
  MAX_PREVIEW_FILE_SIZE,
  OFFICE_EXTS,
  OFFICE_MIME_TYPES,
} from './constants';
import type { FilePreviewerConfig } from './config';

/**
 * Minimal shape of a previewable file. Accepts a file-manager attachment record or a bare URL string.
 * All fields are optional so the helpers stay tolerant of partial records coming from different call sites.
 */
export interface OfficePreviewFileObject {
  url?: string;
  mimetype?: string;
  extname?: string;
  name?: string;
  filename?: string;
  title?: string;
  size?: number;
}

export type OfficePreviewFile = string | OfficePreviewFileObject | null | undefined;

export interface PreviewWarning {
  messageKey: string;
  descriptionKey?: string;
  type: 'warning' | 'error';
}

export interface PreviewState {
  url: string;
  warnings: PreviewWarning[];
  iframeError: boolean;
}

const getFileUrlValue = (file: OfficePreviewFile): string => {
  return (typeof file === 'string' ? file : file?.url) || '';
};

/** Extensions kkFileView 5 renders in the browser with Luckysheet/LuckyExcel instead of converting them. */
const SPREADSHEET_EXTENSIONS = ['xls', 'xlsx', 'xlsm', 'xlsb', 'csv', 'tsv', 'ods', 'et', 'ett'];

const isSpreadsheetFile = (file: OfficePreviewFile): boolean => SPREADSHEET_EXTENSIONS.includes(getOfficeFileExt(file));

export const getOfficeFileExt = (file: OfficePreviewFile): string => {
  const value = typeof file === 'string' ? file : file?.extname || file?.name || file?.filename || file?.url || '';
  const clean = value.split('?')[0].split('#')[0];
  const index = clean.lastIndexOf('.');
  return index !== -1 ? clean.slice(index + 1).toLowerCase() : '';
};

export const resolveFileUrl = (file: OfficePreviewFile): string => {
  const url = getFileUrlValue(file);
  if (!url) {
    return '';
  }
  const isAbsolute = url.startsWith('https://') || url.startsWith('http://');
  return isAbsolute ? url : `${location.origin}/${url.replace(/^\//, '')}`;
};

export const getAbsoluteFileUrl = (file: OfficePreviewFile): string => {
  const url = getFileUrlValue(file);
  if (!url) {
    return '';
  }
  try {
    const isAbsolute = url.startsWith('https://') || url.startsWith('http://');
    const baseUrl = isAbsolute ? url : new URL(url, location.origin).href;
    return new URL(baseUrl).href;
  } catch {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      return url;
    }
    return `${location.origin}${url.startsWith('/') ? '' : '/'}${url}`;
  }
};

export const getOfficePreviewUrl = (file: OfficePreviewFile): string => {
  const src = resolveFileUrl(file);
  if (!src) {
    return '';
  }
  const url = new URL('https://view.officeapps.live.com/op/embed.aspx');
  url.searchParams.set('src', src);
  return url.href;
};

export const isOfficeFile = (file: OfficePreviewFile): boolean => {
  if (file && typeof file === 'object' && file.mimetype && OFFICE_MIME_TYPES.includes(file.mimetype)) {
    return true;
  }
  const ext = getOfficeFileExt(file);
  return !!ext && OFFICE_EXTS.includes(ext);
};

export const isImageOrPdf = (file: OfficePreviewFile): boolean => {
  if (file && typeof file === 'object' && file.mimetype) {
    if (file.mimetype.startsWith('image/') || file.mimetype === 'application/pdf') {
      return true;
    }
  }
  const ext = getOfficeFileExt(file);
  return !!ext && [...IMAGE_EXTS, 'pdf'].includes(ext);
};

export const isPrivateNetwork = (hostname: string): boolean => {
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname.startsWith('192.168.') ||
    hostname.startsWith('10.') ||
    !!hostname.match(/^172\.(1[6-9]|2[0-9]|3[0-1])\./) ||
    hostname.endsWith('.local')
  );
};

export const safeBase64Encode = (str: string): string => {
  try {
    const encoded = encodeURIComponent(str).replace(/%([0-9A-F]{2})/g, (_match, hex: string) =>
      String.fromCharCode(parseInt(hex, 16)),
    );
    return btoa(encoded);
  } catch (error) {
    console.error('Base64 encoding failed:', error);
    return '';
  }
};

export const getFileNameWithExt = (file: OfficePreviewFile): string => {
  if (typeof file === 'string') {
    return file.split('/').pop() || '';
  }
  let filename = file?.title || file?.filename || file?.name || '';
  if (file?.extname && !filename.toLowerCase().endsWith(file.extname.toLowerCase())) {
    filename = `${filename}${file.extname}`;
  }
  return filename;
};

export const encodeUrlForKKFileView = (url: string): string => {
  if (!url) {
    return '';
  }
  const isAsciiOnly = [...url].every((char) => char.charCodeAt(0) < 128);
  if (isAsciiOnly) {
    return encodeURIComponent(btoa(url));
  }
  return encodeURIComponent(safeBase64Encode(url));
};

/** Detect http content on an https page. The current protocol is injectable so the check stays testable. */
export const isMixedContent = (contentUrl: string, currentProtocol: string = location.protocol): boolean => {
  if (currentProtocol !== 'https:') {
    return false;
  }
  try {
    return new URL(contentUrl).protocol === 'http:';
  } catch {
    return false;
  }
};

const getExtensionList = (raw?: string): string[] => {
  return (raw || '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
};

/**
 * Core logic to determine the preview URL and warnings for a given file and config.
 * Returns i18n keys so callers can translate in their own context.
 */
export const getPreviewState = (
  file: OfficePreviewFile,
  config: FilePreviewerConfig | null,
  /** URL resolved by the server (token-protected proxy) that the preview service is allowed to fetch. */
  fileUrlOverride?: string,
): PreviewState => {
  if (!file || !config) {
    return { url: '', warnings: [], iframeError: false };
  }

  const warnings: PreviewWarning[] = [];
  const fileObj = typeof file === 'string' ? { url: file } : file;

  if (fileObj?.size && fileObj.size > MAX_PREVIEW_FILE_SIZE) {
    return {
      url: '',
      warnings: [
        {
          messageKey: 'File too large',
          descriptionKey: 'The file size exceeds 30MB. Please download it for viewing.',
          type: 'warning',
        },
      ],
      iframeError: false,
    };
  }

  if (config.previewType === 'microsoft') {
    if (!isOfficeFile(file)) {
      return {
        url: '',
        warnings: [{ messageKey: 'File type not supported by Microsoft Preview', type: 'error' }],
        iframeError: true,
      };
    }

    const officeFileUrl = fileUrlOverride || getAbsoluteFileUrl(file);
    const url = getOfficePreviewUrl(officeFileUrl);
    if (isPrivateNetwork(location.hostname)) {
      warnings.push({
        messageKey: 'Public access required',
        descriptionKey: 'Microsoft Online Preview requires public network access',
        type: 'warning',
      });
    }
    return { url, warnings, iframeError: false };
  }

  const fallbackUrl = config.previewType === 'basemetas' ? DEFAULT_BASEMETAS_URL : DEFAULT_KKFILEVIEW_URL;
  const serviceUrl = (config.previewType === 'basemetas' ? config.basemetasUrl : config.kkFileViewUrl) || fallbackUrl;
  const mixedContent = isMixedContent(serviceUrl);
  if (mixedContent) {
    warnings.push({
      messageKey: 'Mixed Content Warning',
      descriptionKey:
        config.previewType === 'basemetas'
          ? 'Your site is HTTPS but BaseMetas is HTTP. Preview will fail.'
          : 'Your site is HTTPS but KKFileView is HTTP. Preview will fail.',
      type: 'error',
    });
  }

  const fileUrl = fileUrlOverride || getAbsoluteFileUrl(file);
  const fileName = getFileNameWithExt(file);

  if (config.previewType === 'basemetas') {
    const displayName = encodeURIComponent(fileObj?.title || fileName);
    const url = `${serviceUrl}/preview/view?url=${encodeURIComponent(fileUrl)}&fileName=${encodeURIComponent(
      fileName,
    )}&displayName=${displayName}`;
    return { url: mixedContent ? '' : url, warnings, iframeError: mixedContent };
  }

  // kkFileView 5 renders spreadsheets in the browser with Luckysheet/LuckyExcel instead of converting them, and those
  // workbooks - cells stored as inline strings are the usual trigger - come back as an empty sheet. The service-side HTML
  // conversion renders the same file correctly (it is what the preview page's own "跳转HTML预览" link switches to), so ask
  // for it explicitly for spreadsheet extensions.
  const spreadsheetQuery = isSpreadsheetFile(file) ? '&officePreviewType=html' : '';
  const url = `${serviceUrl}/onlinePreview?url=${encodeUrlForKKFileView(fileUrl)}&fullfilename=${encodeURIComponent(
    fileName,
  )}${spreadsheetQuery}`;
  return { url: mixedContent ? '' : url, warnings, iframeError: mixedContent };
};

/**
 * Determine whether a file should be previewed by this plugin, based on the configured preview type and
 * extension lists.
 */
export const shouldPreviewFile = (file: OfficePreviewFile, config: FilePreviewerConfig | null): boolean => {
  if (!config) {
    return isOfficeFile(file);
  }

  const extensions = getExtensionList(config.customExtensions || config.kkFileViewExtensions);

  // Custom extensions are an explicit user override.
  if (extensions.length > 0) {
    return extensions.includes(getOfficeFileExt(file));
  }

  // Images and PDFs are handled by the built-in previewers.
  if (isImageOrPdf(file)) {
    return false;
  }

  if (config.previewType === 'kkfileview' || config.previewType === 'basemetas') {
    return KKFILEVIEW_DEFAULT_EXTENSIONS.includes(getOfficeFileExt(file));
  }

  return isOfficeFile(file);
};
