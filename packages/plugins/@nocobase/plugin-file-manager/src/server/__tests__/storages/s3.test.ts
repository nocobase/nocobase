/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import path from 'path';
import { Readable } from 'stream';
import { vi } from 'vitest';
import { MockServer } from '@nocobase/test';
import S3Storage from '../../storages/s3';
import { FILE_FIELD_NAME } from '../../../constants';
import { getApp, requestFile } from '..';
import Database from '@nocobase/database';
import PluginFileManagerServer from '../../server';

const itif = process.env.AWS_SECRET_ACCESS_KEY ? it : it.skip;

describe('S3 XML responses', () => {
  function createStorage(handle: ReturnType<typeof vi.fn>) {
    return new S3Storage({
      ...S3Storage.defaults(),
      baseUrl: '',
      renameMode: 'none',
      options: {
        region: 'us-east-1',
        accessKeyId: 'test',
        secretAccessKey: 'test',
        bucket: 'test-bucket',
        requestHandler: { handle },
      },
    });
  }

  function xmlResponse(body: string, statusCode = 200) {
    return {
      response: {
        statusCode,
        headers: { 'content-type': 'application/xml' },
        body: Readable.from([Buffer.from(body)]),
      },
    };
  }

  it('completes a multipart stream of unknown length and reports the final file size', async () => {
    const part = { response: { statusCode: 200, headers: { etag: '"part"' } } };
    const handle = vi
      .fn()
      .mockResolvedValueOnce(
        xmlResponse('<InitiateMultipartUploadResult><UploadId>a&amp;b</UploadId></InitiateMultipartUploadResult>'),
      )
      .mockResolvedValueOnce(part)
      .mockResolvedValueOnce(part)
      .mockResolvedValueOnce(
        xmlResponse('<CompleteMultipartUploadResult><ETag>"final"</ETag></CompleteMultipartUploadResult>'),
      );
    const partSize = 5 * 1024 * 1024;
    const file = { originalname: 'test.bin', stream: Readable.from([Buffer.alloc(partSize), Buffer.alloc(1)]) };
    const done = vi.fn();
    await createStorage(handle).make()._handleFile({}, file, done);

    expect(handle.mock.calls.map(([request]) => request.method)).toEqual(['POST', 'PUT', 'PUT', 'POST']);
    expect(done).toHaveBeenCalledWith(null, expect.objectContaining({ size: partSize + 1, etag: '"final"' }));
    expect(handle.mock.calls[1][0].query.uploadId).toBe('a&b');
  });

  it('preserves the error code and message from a failed copy', async () => {
    const handle = vi
      .fn()
      .mockResolvedValue(
        xmlResponse('<Error><Code>AccessDenied</Code><Message>Copy &amp; read denied</Message></Error>', 403),
      );
    const storage = createStorage(handle);
    const source = { title: 'source', path: '', filename: 'a' };
    const target = { title: 'target', path: '', filename: 'b' };
    await expect(storage.copy(source, target)).rejects.toMatchObject({
      name: 'AccessDenied',
      message: 'Copy & read denied',
    });
  });
});

describe('storage:s3', () => {
  let app: MockServer;
  let agent;
  let db: Database;
  let AttachmentRepo;
  let StorageRepo;
  let storage;
  let plugin: PluginFileManagerServer;

  beforeEach(async () => {
    app = await getApp();
    agent = app.agent();
    db = app.db;
    plugin = app.pm.get(PluginFileManagerServer) as PluginFileManagerServer;

    AttachmentRepo = db.getCollection('attachments').repository;
    StorageRepo = db.getCollection('storages').repository;

    storage = await StorageRepo.create({
      values: {
        ...S3Storage.defaults(),
        name: 's3',
        default: true,
        path: 'test/path',
      },
    });
  });

  afterEach(async () => {
    await app.destroy();
  });

  describe('direct attachment', () => {
    itif('upload file should be ok', async () => {
      const { body } = await agent.resource('attachments').create({
        [FILE_FIELD_NAME]: path.resolve(__dirname, '../files/text.txt'),
      });

      const attachment = await AttachmentRepo.findOne({
        filterByTk: body.data.id,
        appends: ['storage'],
      });

      const matcher = {
        title: 'text',
        extname: '.txt',
        path: 'test/path',
        size: 13,
        mimetype: 'text/plain',
        meta: {},
        storageId: storage.id,
      };

      // 文件上传和解析是否正常
      expect(body.data).toMatchObject(matcher);
      // 文件的 url 是否正常生成
      expect(body.data.url).toBe(`/files/main/main/attachments/${body.data.id}`);
      expect(await plugin.getFileURL(body.data)).toBe(
        `${attachment.storage.baseUrl}/${body.data.path}/${body.data.filename}`,
      );
      // 文件的数据是否正常保存
      expect(attachment).toMatchObject(matcher);

      // 通过 url 是否能正确访问
      const content = await requestFile(await plugin.getFileURL(attachment), agent);
      expect(content.text).toBe('Hello world!\n');
    });
  });

  describe('destroy', () => {
    itif('destroy record should also delete file', async () => {
      const { body } = await agent.resource('attachments').create({
        [FILE_FIELD_NAME]: path.resolve(__dirname, '../files/text.txt'),
      });
      const storageUrl = await plugin.getFileURL(body.data);
      // 通过 url 是否能正确访问
      const content1 = await requestFile(storageUrl, agent);
      expect(content1.text).toBe('Hello world!\n');

      const res = await agent.resource('attachments').destroy({
        filterByTk: body.data.id,
      });

      expect(res.statusCode).toBe(200);
      const count = await AttachmentRepo.count();
      expect(count).toBe(0);

      const content2 = await requestFile(storageUrl, agent);
      console.log(content2.status, storageUrl);
      expect(content2.status).toBe(403);
    });

    itif('destroy record should not delete file when paranoid', async () => {
      const paranoidStorage = await StorageRepo.create({
        values: {
          ...S3Storage.defaults(),
          name: 's3-2',
          path: 'test/nocobase',
          paranoid: true,
          default: true,
        },
      });

      const { body } = await agent.resource('attachments').create({
        [FILE_FIELD_NAME]: path.resolve(__dirname, '../files/text.txt'),
      });
      const storageUrl = await plugin.getFileURL(body.data);
      // 通过 url 是否能正确访问
      const content1 = await requestFile(storageUrl, agent);
      expect(content1.text).toBe('Hello world!\n');

      const res = await agent.resource('attachments').destroy({
        filterByTk: body.data.id,
      });

      expect(res.statusCode).toBe(200);
      const count = await AttachmentRepo.count();
      expect(count).toBe(0);

      const content2 = await requestFile(storageUrl, agent);
      expect(content2.status).toBe(200);
    });
  });
});
