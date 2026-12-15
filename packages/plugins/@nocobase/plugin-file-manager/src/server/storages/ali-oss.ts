/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { promisify } from 'util';
import Path from 'path';
import crypto from 'crypto';

import { AttachmentModel, getDownloadContentDisposition, GetFileURLOptions, StorageType } from '.';
import { STORAGE_TYPE_ALI_OSS } from '../../constants';
import { cloudFilenameGetter, getFileKey } from '../utils';

const ERROR_NO_CLIENT = new Error('oss client undefined');
const MAX_V4_URL_EXPIRES = 7 * 24 * 60 * 60;

// keep same signature as multer native
function getRandomFilename(req, file, cb) {
  crypto.pseudoRandomBytes(16, function (err, raw) {
    cb(err, err ? undefined : `${raw.toString('hex')}${Path.extname(file.originalname)}`);
  });
}

class AliYunOssStorage {
  client;
  getDestination: Function;
  getFilename: Function;
  constructor({ config, destination = '', filename = getRandomFilename }) {
    const OSS = require('ali-oss');
    this.client = new OSS(config);
    this.getDestination = typeof destination === 'string' ? (req, file, cb) => cb(null, destination) : destination;
    this.getFilename = filename;
  }

  _handleFile(req, file, cb) {
    if (!this.client) {
      return cb(ERROR_NO_CLIENT);
    }

    const getDestination = promisify(this.getDestination);
    const getFilename = promisify(this.getFilename);

    let size = 0;

    Promise.all([getDestination(req, file), getFilename(req, file)])
      .then(([destination, filename]) => {
        // add listener here because if put in upper scope,
        // the uploaded file will be 0 byte (very weird!).
        file.stream.on('data', (chunk) => {
          size += Buffer.byteLength(chunk);
        });

        const options: Record<string, any> = {};
        if (file.mimetype === 'text/plain') {
          options.mime = 'text/plain; charset=utf-8'; // force text/plain to have utf-8 charset
        }
        return this.client.putStream(`${destination}/${filename}`, file.stream, options);
      })
      .then((result) => {
        const { url, name } = result;
        const lastSlashIndex = name.lastIndexOf('/');
        const path = name.substr(0, lastSlashIndex);
        // eslint-disable-next-line promise/no-callback-in-promise
        cb(null, {
          destination: path,
          filename: name.substr(lastSlashIndex + 1),
          path,
          size,
          url,
        });
      })
      // eslint-disable-next-line promise/no-callback-in-promise
      .catch(cb);
  }

  async _removeFile(req, file, cb) {
    if (!this.client) {
      return cb(ERROR_NO_CLIENT);
    }
    try {
      const result = await this.client.delete(file.filename);
      cb(null, result);
    } catch (error) {
      cb(error);
    }
  }
}

export default class extends StorageType {
  static defaults() {
    return {
      title: '阿里云对象存储',
      type: STORAGE_TYPE_ALI_OSS,
      name: 'ali-oss-1',
      baseUrl: process.env.ALI_OSS_STORAGE_BASE_URL,
      options: {
        region: process.env.ALI_OSS_REGION,
        accessKeyId: process.env.ALI_OSS_ACCESS_KEY_ID,
        accessKeySecret: process.env.ALI_OSS_ACCESS_KEY_SECRET,
        bucket: process.env.ALI_OSS_BUCKET,
      },
    };
  }

  make() {
    const options = { ...this.storage.options };
    // Older configurations may include the internal endpoint suffix in the region. V4 signs the region alone.
    if (options.region?.endsWith('-internal')) {
      options.region = options.region.replace(/-internal$/, '');
      options.internal = true;
    }
    return new AliYunOssStorage({
      config: { timeout: 600_000, ...options, authorizationV4: true },
      filename: cloudFilenameGetter(this.storage),
    });
  }

  async getFileURL(file: AttachmentModel, preview = false, options: GetFileURLOptions = {}) {
    if (!options.download) {
      return super.getFileURL(file, preview, options);
    }
    const { client } = this.make();
    const expires = Math.floor(Number(this.storage.options.signedUrlExpires));
    return client.signatureUrlV4(
      'GET',
      expires > 0 ? Math.min(expires, MAX_V4_URL_EXPIRES) : 900,
      {
        queries: { 'response-content-disposition': getDownloadContentDisposition(file.filename) },
      },
      getFileKey(file),
    );
  }

  async exists(record: AttachmentModel): Promise<boolean> {
    const { client } = this.make();
    try {
      await client.head(getFileKey(record));
      return true;
    } catch (error) {
      if (['NoSuchKey', 'NotFoundError'].includes((error as Error).name)) {
        return false;
      }
      throw error;
    }
  }

  async copy(source: AttachmentModel, target: AttachmentModel): Promise<void> {
    const { client } = this.make();
    await client.copy(getFileKey(target), getFileKey(source));
  }

  async delete(records: AttachmentModel[]): Promise<[number, AttachmentModel[]]> {
    const { client } = this.make();
    const { deleted } = await client.deleteMulti(records.map(getFileKey));
    return [deleted.length, records.filter((record) => !deleted.find((item) => item.Key === getFileKey(record)))];
  }
}
