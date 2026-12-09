/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

/**
 * Isomorphic constants shared by the v1 (`client`) and v2 (`client-v2`) runtimes
 * and by the server. Keep this file free of React, browser and Node APIs.
 */

/** Settings resource shared by the server ACL and the client data access layer. */
export const PREVIEWER_RESOURCE = 'filePreviewer';

export const PREVIEW_TYPES = ['microsoft', 'kkfileview', 'basemetas'] as const;

export type PreviewType = (typeof PREVIEW_TYPES)[number];

export const DEFAULT_KKFILEVIEW_URL = 'http://localhost:8012';

export const DEFAULT_BASEMETAS_URL = 'https://fileview.basemetas.cn';

/** Fallback configuration used before the settings record is loaded. */
export const DEFAULT_PREVIEWER_CONFIG = {
  previewType: 'microsoft' as PreviewType,
  kkFileViewUrl: DEFAULT_KKFILEVIEW_URL,
  basemetasUrl: DEFAULT_BASEMETAS_URL,
  customExtensions: '',
};

export const OFFICE_MIME_TYPES = [
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/msword',
  'application/vnd.ms-excel',
  'application/vnd.ms-powerpoint',
  'application/vnd.oasis.opendocument.text',
];

export const OFFICE_EXTS = ['docx', 'xlsx', 'pptx', 'odt', 'doc', 'xls', 'ppt'];

export const IMAGE_EXTS = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg'];

/** Extensions handled by kkFileView / BaseMetas when no custom list is configured. */
export const KKFILEVIEW_DEFAULT_EXTENSIONS = [
  ...OFFICE_EXTS,
  'pdf',
  'txt',
  'md',
  'xml',
  'json',
  'java',
  'py',
  'js',
  'css',
  'html',
  'zip',
  'rar',
  'tar',
  'gz',
  '7z',
  'dwg',
  'autocad',
];

/** Browser-side preview limit for third-party preview services. */
export const MAX_PREVIEW_FILE_SIZE = 30 * 1024 * 1024;
