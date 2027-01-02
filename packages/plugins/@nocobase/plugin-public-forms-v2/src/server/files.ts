/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Context } from '@nocobase/actions';
import type { Application } from '@nocobase/server';
import type PluginFileManagerServer from '@nocobase/plugin-file-manager';
import { koaMulter as multer } from '@nocobase/utils';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import type { FileRule, FormField, UploadResult } from '../common/types';
import { PublicFormV2Error } from './errors';
import { randomToken, type Session } from './security';

const MB = 1024 * 1024;
const DAY = 24 * 60 * 60 * 1000;
/** Visitors may replace files while filling in the form, so a few more than the limit can be uploaded. */
const SPARE_UPLOADS = 10;

type FileType = { mimetype: string; matches: (head: Buffer) => boolean };

const startsWith =
  (...bytes: number[]) =>
  (head: Buffer) =>
    head.subarray(0, bytes.length).equals(Buffer.from(bytes));
const isZip = startsWith(0x50, 0x4b, 0x03, 0x04);
const isText = (head: Buffer) => !head.includes(0);
const jpeg: FileType = { mimetype: 'image/jpeg', matches: startsWith(0xff, 0xd8, 0xff) };
const office = (type: string): FileType => ({
  mimetype: `application/vnd.openxmlformats-officedocument.${type}`,
  matches: isZip,
});

/** The stored MIME type comes from here. The one sent by the browser is never used. */
const TYPES: Record<string, FileType> = {
  jpg: jpeg,
  jpeg,
  png: { mimetype: 'image/png', matches: startsWith(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a) },
  gif: { mimetype: 'image/gif', matches: startsWith(0x47, 0x49, 0x46, 0x38) },
  webp: {
    mimetype: 'image/webp',
    matches: (head) => head.toString('latin1', 0, 4) === 'RIFF' && head.toString('latin1', 8, 12) === 'WEBP',
  },
  pdf: { mimetype: 'application/pdf', matches: (head) => head.toString('latin1', 0, 5) === '%PDF-' },
  docx: office('wordprocessingml.document'),
  xlsx: office('spreadsheetml.sheet'),
  pptx: office('presentationml.presentation'),
  zip: { mimetype: 'application/zip', matches: isZip },
  txt: { mimetype: 'text/plain', matches: isText },
  csv: { mimetype: 'text/csv', matches: isText },
};

export function detectType(extension: string, head: Buffer, allowed: string[]) {
  const type = allowed.includes(extension) ? TYPES[extension] : undefined;
  return type?.matches(head) ? type.mimetype : null;
}

async function readHead(filePath: string) {
  const handle = await fs.open(filePath);
  try {
    const { buffer, bytesRead } = await handle.read(Buffer.alloc(4100), 0, 4100, 0);
    return buffer.subarray(0, bytesRead);
  } finally {
    await handle.close();
  }
}

export class FormFiles {
  constructor(private readonly app: Application) {}

  private get fileManager() {
    return this.app.pm.get('file-manager') as unknown as PluginFileManagerServer;
  }

  private get uploads() {
    return this.app.db.getRepository('publicFormsV2Uploads');
  }

  /** The limits of the storage still apply when they are stricter than those of the form. */
  private storageRules(rule: FileRule) {
    const name = rule.storage || this.app.db.getCollection(rule.target)?.options.storage;
    const storages = [...this.fileManager.storagesCache.values()];
    const storage = storages.find((item) => item.name === name) || storages.find((item) => item.default);
    const mimetypes = String(storage?.rules?.mimetype || '*')
      .split(',')
      .map((item) => item.trim());
    return {
      maxBytes: Math.min(rule.maxSizeMB * MB, Number(storage?.rules?.size) || Infinity),
      accepts: (mimetype: string) =>
        mimetypes.some(
          (item) =>
            item === '*' ||
            item === '*/*' ||
            item === mimetype ||
            (item.endsWith('/*') && mimetype.startsWith(item.slice(0, -1))),
        ),
    };
  }

  async upload(ctx: Context, session: Session, field: FormField, rule: FileRule): Promise<UploadResult> {
    const owner = { formKey: session.formKey, sessionId: session.id, fieldName: field.name };
    if ((await this.uploads.count({ filter: { ...owner, claimedAt: null } })) >= rule.maxCount + SPARE_UPLOADS) {
      throw new PublicFormV2Error('TOO_MANY_FILES', 'Too many files');
    }
    if (!ctx.request.is('multipart/form-data')) {
      throw new PublicFormV2Error('INVALID_REQUEST', 'A file is required');
    }
    const storage = this.storageRules(rule);
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'public-forms-v2-'));
    try {
      const receive = multer({
        dest: directory,
        limits: { files: 1, fields: 1, parts: 2, fileSize: storage.maxBytes },
      });
      try {
        await receive.single('file')(ctx, async () => undefined);
      } catch (error) {
        const tooLarge = (error as { code?: string }).code === 'LIMIT_FILE_SIZE';
        throw new PublicFormV2Error(tooLarge ? 'FILE_TOO_LARGE' : 'INVALID_REQUEST', 'The file was not accepted');
      }
      const file = (ctx as unknown as { file?: { path: string; originalname: string; size: number } }).file;
      if (!file) {
        throw new PublicFormV2Error('INVALID_REQUEST', 'A file is required');
      }
      const original = path.basename(Buffer.from(file.originalname, 'latin1').toString('utf8'));
      const extension = path.extname(original).slice(1).toLowerCase();
      const mimetype = detectType(extension, await readHead(file.path), rule.types);
      if (!mimetype || !storage.accepts(mimetype)) {
        throw new PublicFormV2Error('FILE_TYPE_NOT_ALLOWED', 'This file type is not allowed');
      }
      // The name on disk is generated here. The name given by the visitor is only kept as the title.
      const filePath = path.join(directory, `file.${extension}`);
      await fs.rename(file.path, filePath);
      const title = path
        .basename(original, path.extname(original))
        // eslint-disable-next-line no-control-regex
        .replace(/[\u0000-\u001f<>:"/\\|?*]/g, '_')
        .slice(0, 150);
      const record = await this.fileManager.createFileRecord({
        collectionName: rule.target,
        filePath,
        storageName: rule.storage,
        values: { title, mimetype },
      });
      const token = randomToken(24);
      await this.uploads.create({
        values: { ...owner, token, fileCollection: rule.target, fileId: String(record.get('id')) },
      });
      return { id: token, name: `${title}.${extension}`, size: file.size };
    } finally {
      await fs.rm(directory, { recursive: true, force: true });
    }
  }

  /** Reserves the files for one submission. Returns null when any of them is not an unused upload of this session. */
  async claim(session: Session, field: FormField, rule: FileRule, tokens: string[]) {
    const where = {
      token: tokens,
      formKey: session.formKey,
      sessionId: session.id,
      fieldName: field.name,
      fileCollection: rule.target,
    };
    const { model } = this.app.db.getCollection('publicFormsV2Uploads');
    return this.app.db.sequelize.transaction(async (transaction) => {
      const rows = await model.findAll({ where: { ...where, claimedAt: null }, lock: true, transaction });
      if (rows.length !== tokens.length) {
        return null;
      }
      await model.update({ claimedAt: new Date() }, { where, transaction });
      return tokens.map((token) => rows.find((row) => row.get('token') === token)?.get('fileId') as string);
    });
  }

  async release(tokens: string[]) {
    if (tokens.length) {
      await this.app.db
        .getCollection('publicFormsV2Uploads')
        .model.update({ claimedAt: null }, { where: { token: tokens } });
    }
  }

  /** Deletes files that were uploaded but never submitted, together with their stored content. */
  async cleanUp(now = Date.now()) {
    const expired = await this.uploads.find({
      filter: { claimedAt: null, createdAt: { $lt: new Date(now - DAY) } },
      limit: 500,
    });
    for (const row of expired) {
      const files = this.app.db.getCollection(row.get('fileCollection'));
      if (files) {
        await files.repository.destroy({ filterByTk: row.get('fileId') });
      }
      await row.destroy();
    }
    await this.uploads.destroy({ filter: { claimedAt: { $lt: new Date(now - DAY) } } });
    return expired.length;
  }
}
