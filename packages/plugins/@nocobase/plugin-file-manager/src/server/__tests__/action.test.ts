/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { promises as fs } from 'fs';
import os from 'os';
import path from 'path';
import querystring from 'querystring';
import { APIClient } from '@nocobase/sdk';
import { createDirectUploadStorage, getApp } from '.';
import { FILE_FIELD_NAME, FILE_SIZE_LIMIT_DEFAULT, STORAGE_TYPE_LOCAL } from '../../constants';
import PluginFileManagerServer from '../server';
import { getDocumentRoot, normalizeLocalStoragePath } from '../storages/local';

const { LOCAL_STORAGE_BASE_URL, LOCAL_STORAGE_DEST = 'storage/uploads' } = process.env;

const DEFAULT_LOCAL_BASE_URL = LOCAL_STORAGE_BASE_URL || `/storage/uploads`;

function getStorageDestPath(storage) {
  return path.join(getDocumentRoot(storage), storage.path || '');
}

describe('local storage path validation', () => {
  it('should normalize windows path separators', () => {
    expect(normalizeLocalStoragePath('windows\\path')).toBe('windows/path');
  });

  it('should reject null byte path', () => {
    expect(() => normalizeLocalStoragePath('safe\0path')).toThrow('Invalid local storage path');
  });

  it('should reject non-string path', () => {
    expect(() => normalizeLocalStoragePath(1)).toThrow('Invalid local storage path');
  });
});

describe('action', () => {
  let app;
  let agent;
  let db;
  let StorageRepo;
  let AttachmentRepo;
  let local1;
  let defaultStorage;
  let plugin: PluginFileManagerServer;

  beforeEach(async () => {
    app = await getApp();
    agent = app.agent();
    db = app.db;

    AttachmentRepo = db.getCollection('attachments').repository;
    StorageRepo = db.getCollection('storages').repository;
    plugin = app.pm.get(PluginFileManagerServer) as PluginFileManagerServer;
    defaultStorage = await StorageRepo.findOne();
    local1 = await StorageRepo.create({
      values: {
        name: 'local1',
        title: 'local1',
        type: STORAGE_TYPE_LOCAL,
        baseUrl: DEFAULT_LOCAL_BASE_URL,
        rules: {
          size: 1024,
        },
        paranoid: true,
      },
    });
  });

  afterEach(async () => {
    await app.destroy();
  });

  describe('compound actions', () => {
    describe.each(['firstOrCreate', 'updateOrCreate'])('%s', (action) => {
      it('rejects business-only values on a file collection before creating a record', async () => {
        const storage = await StorageRepo.create({ values: { name: 'reports', type: 's3', rules: {} } });
        db.getCollection('files').options.storage = storage.name;

        const response = await agent
          .post(`/files:${action}?filterKeys[]=title`)
          .set('X-Locale', 'en-US')
          .send({ title: 'Report' });
        expect(response.status).toBe(400);
        expect(response.text).toContain('File collections do not support this action.');
        expect(await db.getRepository('files').count()).toBe(0);
      });

      it('preserves an existing file after switching to direct upload storage', async () => {
        const upload = await agent.resource('files').upload({ file: path.resolve(__dirname, './files/text.txt') });
        expect(upload.status).toBe(200);
        const { id, title, storageId, filename } = upload.body.data;
        const storage = await createDirectUploadStorage(app);
        db.getCollection('files').options.storage = storage.name;

        const response = await agent
          .post(`/files:${action}?filterKeys[]=id`)
          .set('X-Locale', 'zh-CN')
          .send({ id, title: 'Renamed' });
        expect(response.status).toBe(400);
        expect(response.text).toContain('文件表不支持此操作。');
        const repo = db.getRepository('files');
        expect(await repo.count()).toBe(1);
        expect((await repo.findById(id)).get()).toMatchObject({ title, storageId, filename });
      });

      it('rejects multipart requests before storing another file', async () => {
        const file = path.resolve(__dirname, './files/text.txt');
        const attachments = agent.resource('attachments');
        const upload = await attachments.upload({ file });
        expect(upload.status).toBe(200);
        const dest = getStorageDestPath(defaultStorage);
        const before = await fs.readdir(dest);

        const response = await agent
          .post(`/attachments:${action}?filterKeys[]=title`)
          .attach(FILE_FIELD_NAME, await fs.readFile(file), path.basename(file));
        expect(response.status).toBe(400);
        expect((await fs.readdir(dest)).sort()).toEqual(before.sort());
        expect(await AttachmentRepo.count()).toBe(1);
      });

      it('rejects actions targeting a file collection through an association', async () => {
        const user = await db.getRepository('users').findOne();
        const files = agent.resource('users.files', user.id);
        const draft = await files.create({ values: { title: 'Draft' } });
        expect(draft.status).toBe(200);

        const response = await files[action]({
          filterKeys: ['filename'],
          values: { title: 'Report', filename: 'report.txt' },
        });
        expect(response.status).toBe(400);
        const repo = db.getRepository('files');
        expect(await repo.count()).toBe(1);
        expect((await repo.findById(draft.body.data.id)).title).toBe('Draft');
      });
    });

    it('keeps both actions available on a regular collection with an attachment field', async () => {
      db.collection({
        name: 'reports',
        fields: [
          { name: 'title', type: 'string' },
          { name: 'document', type: 'belongsTo', target: 'attachments' },
        ],
      });
      await db.sync();
      const reports = agent.resource('reports');
      const created = await reports.firstOrCreate({ filterKeys: ['title'], values: { title: 'Draft' } });
      expect(created.status).toBe(200);
      const { id } = created.body.data;
      const updated = await reports.updateOrCreate({ filterKeys: ['id'], values: { id, title: 'Final' } });
      expect(updated.status).toBe(200);
      expect((await db.getRepository('reports').findById(id)).title).toBe('Final');
    });
  });

  describe('create / upload', () => {
    describe('business fields on file collections', () => {
      it.each(['local', 's3', 'ali-oss', 'tx-cos'])(
        'rejects non-multipart upload but saves business fields through create for %s',
        async (type) => {
          await createDirectUploadStorage(app, { isDefault: true });
          const storage = await StorageRepo.create({ values: { name: 'reports', type, rules: {} } });
          db.getCollection('files').options.storage = storage.name;

          const values = {
            title: 'Report',
            filename: 'report.txt',
            path: 'inbox',
            url: 'https://example.com/report.txt',
            preview: 'https://example.com/preview',
            storage: { id: storage.id },
            storageId: storage.id,
            extname: '.txt',
            mimetype: 'text/plain',
            size: 12,
          };
          const repo = db.getRepository('files');
          expect((await agent.post('/files:upload').send(values)).status).toBe(415);
          expect((await agent.post('/files:upload').send({ title: 'Report' })).status).toBe(415);
          expect((await agent.post('/files:upload').type('form').send({ title: 'Report' })).status).toBe(415);
          expect(await repo.count()).toBe(0);

          const response = await agent.post('/files:create').send(values);
          expect(response.status).toBe(200);
          const row = await repo.findById(response.body.data.id);
          expect(row.title).toBe('Report');
          for (const field of ['filename', 'path', 'storageId', 'url', 'preview', 'extname', 'mimetype', 'size']) {
            expect(row.get(field)).toBeNull();
          }
          expect(await repo.count()).toBe(1);
        },
      );

      it('uses the field storage even when the default provider supports direct upload', async () => {
        await createDirectUploadStorage(app, { isDefault: true });
        db.collection({
          name: 'customers',
          fields: [{ name: 'avatar', type: 'belongsTo', target: 'attachments', storage: local1.name }],
        });
        const response = await agent
          .post('/attachments:create?attachmentField=customers.avatar')
          .set('X-Locale', 'zh-CN')
          .send({ filename: 'avatar.png' });
        expect(response.status).toBe(400);
        expect(response.text).toContain('请通过上传文件设置文件存储信息');
        const upload = await agent
          .post('/attachments:upload?attachmentField=customers.avatar')
          .set('X-Locale', 'zh-CN')
          .send({ title: 'Avatar' });
        expect(upload.status).toBe(415);
        expect(upload.text).toContain('请使用 multipart/form-data 上传文件');
        expect(await AttachmentRepo.count()).toBe(0);
      });

      it('accepts a direct upload for a field with a direct provider when the default is local', async () => {
        const storage = await createDirectUploadStorage(app);
        db.collection({
          name: 'customers',
          fields: [{ name: 'avatar', type: 'belongsTo', target: 'attachments', storage: storage.name }],
        });
        const response = await agent.resource('attachments').upload({
          attachmentField: 'customers.avatar',
          values: { title: 'Avatar', filename: 'avatar.png' },
        });
        expect(response.status).toBe(200);
        expect(response.body.data).toMatchObject({ filename: 'avatar.png', storageId: storage.id });
      });

      it('creates and duplicates business fields without duplicating the stored file', async () => {
        db.getCollection('files').addField('department', { type: 'string' });
        await db.sync();
        const files = agent.resource('files');
        const uploaded = await files.upload({ file: path.resolve(__dirname, './files/text.txt') });
        expect(uploaded.status).toBe(200);
        const filterByTk = uploaded.body.data.id;
        const values = { title: 'Receipt', department: 'Sales' };
        const updated = await files.update({
          filterByTk,
          values: { ...values, filename: 'unused.txt', storageId: local1.id },
        });
        expect(updated.status).toBe(200);

        const created = await files.create({ values: { title: 'Report', department: 'Finance' } });
        expect(created.status).toBe(200);
        const template = await files.get({
          filterByTk,
          fields: ['title', 'department', 'filename', 'storageId'],
          isTemplate: true,
        });
        expect(template.body.data).toMatchObject({ ...values, filename: uploaded.body.data.filename });
        const copy = await files.create({ values: template.body.data });
        expect(copy.status).toBe(200);
        const repo = db.getRepository('files');
        expect(await repo.count()).toBe(3);
        expect((await repo.findById(created.body.data.id)).get()).toMatchObject({
          title: 'Report',
          department: 'Finance',
          storageId: null,
          filename: null,
        });
        expect((await repo.findById(copy.body.data.id)).get()).toMatchObject({
          ...values,
          storageId: null,
          filename: null,
        });
        expect((await repo.findById(filterByTk)).get()).toMatchObject({
          ...values,
          filename: uploaded.body.data.filename,
          storageId: uploaded.body.data.storageId,
        });
        expect((await files.update({ filterByTk, values: { filename: 'unused.txt' } })).status).toBe(400);
      });

      it('filters each row in a batch without stripping nested business fields', async () => {
        const files = db.getCollection('files');
        files.addField('details', { type: 'jsonb' });
        await db.sync();
        const details = { path: 'Finance / team', size: 5, url: 'https://example.org/department' };
        const response = await agent.post('/files:create').send([
          { title: 'April', details, filename: 'april.txt' },
          { title: 'May', details, size: 12, path: 'monthly' },
        ]);
        expect(response.status).toBe(200);
        expect(response.body.data).toHaveLength(2);
        const saved = await files.repository.find({ sort: ['id'] });
        expect(saved).toHaveLength(2);
        for (const [i, title] of ['April', 'May'].entries()) {
          expect(saved[i].get()).toMatchObject({
            title,
            details,
            filename: null,
            path: null,
            size: null,
            storageId: null,
          });
        }
      });

      it('preserves the original storage when editing a title after a storage configuration change', async () => {
        const files = agent.resource('files');
        const uploaded = await files.create({ file: path.resolve(__dirname, './files/text.txt') });
        expect(uploaded.status).toBe(200);
        const { id, storageId, filename } = uploaded.body.data;
        db.getCollection('files').options.storage = local1.name;
        const response = await files.update({ filterByTk: id, values: { title: 'Edited' } });
        expect(response.status).toBe(200);
        const saved = await db.getRepository('files').findById(id);
        expect(saved.get()).toMatchObject({ title: 'Edited', storageId, filename });
      });

      it('can create and duplicate a business record linked to a custom file collection', async () => {
        db.collection({
          name: 'reports',
          fields: [
            { name: 'title', type: 'string' },
            { name: 'document', type: 'belongsTo', target: 'files', foreignKey: 'documentId' },
          ],
        });
        await db.sync();
        const upload = await agent.resource('files').create({ file: path.resolve(__dirname, './files/text.txt') });
        expect(upload.status).toBe(200);

        const reports = agent.resource('reports');
        const values = { title: 'Report', documentId: upload.body.data.id };
        const created = await reports.create({ values });
        expect(created.status).toBe(200);
        const template = await reports.get({
          filterByTk: created.body.data.id,
          fields: Object.keys(values),
          isTemplate: true,
        });
        const copy = await reports.create({ values: template.body.data });
        expect(copy.status).toBe(200);
        expect(copy.body.data).toMatchObject(values);
        expect(copy.body.data.id).not.toBe(created.body.data.id);
        expect(await db.getRepository('files').count()).toBe(1);
      });
    });

    describe('default storage', async () => {
      it('should be create file record', async () => {
        const Plugin = app.pm.get(PluginFileManagerServer) as PluginFileManagerServer;
        const model = await Plugin.createFileRecord({
          collectionName: 'attachments',
          filePath: path.resolve(__dirname, './files/text.txt'),
        });
        const matcher = {
          title: 'text',
          extname: '.txt',
          path: '',
          // size: 13,
          meta: {},
          storageId: defaultStorage.id,
        };
        expect(model.toJSON()).toMatchObject(matcher);
      });

      it('should be local2 storage', async () => {
        const storage = await StorageRepo.create({
          values: {
            name: 'local2',
            type: STORAGE_TYPE_LOCAL,
            baseUrl: DEFAULT_LOCAL_BASE_URL,
            rules: {
              size: 1024,
            },
            paranoid: true,
          },
        });
        const Plugin = app.pm.get(PluginFileManagerServer) as PluginFileManagerServer;
        const model = await Plugin.createFileRecord({
          collectionName: 'attachments',
          storageName: 'local2',
          filePath: path.resolve(__dirname, './files/text.txt'),
        });
        const matcher = {
          title: 'text',
          extname: '.txt',
          path: '',
          // size: 13,
          meta: {},
          storageId: storage.id,
        };
        expect(model.toJSON()).toMatchObject(matcher);
      });

      it('should be custom values', async () => {
        const Plugin = app.pm.get(PluginFileManagerServer) as PluginFileManagerServer;
        const model = await Plugin.createFileRecord({
          collectionName: 'attachments',
          filePath: path.resolve(__dirname, './files/text.txt'),
          values: {
            size: 22,
          },
        });
        const matcher = {
          title: 'text',
          extname: '.txt',
          path: '',
          size: 22,
          meta: {},
          storageId: defaultStorage.id,
        };
        expect(model.toJSON()).toMatchObject(matcher);
      });

      it('should be upload file', async () => {
        const Plugin = app.pm.get(PluginFileManagerServer) as PluginFileManagerServer;
        const data = await Plugin.uploadFile({
          filePath: path.resolve(__dirname, './files/text.txt'),
          documentRoot: 'storage/backups/test',
        });
        const matcher = {
          title: 'text',
          extname: '.txt',
          path: '',
          meta: {},
          storageId: defaultStorage.id,
        };
        expect(data).toMatchObject(matcher);
      });

      it('upload file should be ok', async () => {
        const { body } = await agent.resource('attachments').create({
          [FILE_FIELD_NAME]: path.resolve(__dirname, './files/text.txt'),
        });

        const matcher = {
          title: 'text',
          extname: '.txt',
          path: '',
          // size: 13,
          mimetype: 'text/plain',
          meta: {},
          storageId: defaultStorage.id,
        };

        // 文件上传和解析是否正常
        expect(body.data).toMatchObject(matcher);
        // 文件的 url 是否正常生成
        expect(body.data.url).toBe(`/files/main/main/attachments/${body.data.id}${body.data.extname}`);
        const storageUrl = await plugin.getFileURL(body.data);
        expect(storageUrl).toBe(`${DEFAULT_LOCAL_BASE_URL}/${body.data.filename}`);

        const Attachment = db.getModel('attachments');
        const attachment = await Attachment.findOne({
          where: { id: body.data.id },
          include: ['storage'],
        });
        // 文件的数据是否正常保存
        expect(attachment).toMatchObject(matcher);

        // 关联的存储引擎是否正确
        const storage = await attachment.getStorage();
        expect(storage.get()).toMatchObject({
          type: STORAGE_TYPE_LOCAL,
          rules: { size: FILE_SIZE_LIMIT_DEFAULT },
          path: '',
          baseUrl: DEFAULT_LOCAL_BASE_URL,
          default: true,
        });

        const destPath = getStorageDestPath(storage);
        const file = await fs.readFile(`${destPath}/${attachment.filename}`);
        // 文件是否保存到指定路径
        expect(file.toString().includes('Hello world!')).toBeTruthy();

        // 默认 local storage 的静态访问需要至少一个端到端校验，确保静态文件中间件仍可通过最终 URL 访问
        const res = await agent.get(storageUrl);
        expect(res.text).toContain('Hello world!');
      });

      it('should force uploaded XML files to download when served locally', async () => {
        const { body, status } = await agent.resource('attachments').create({
          [FILE_FIELD_NAME]: path.resolve(__dirname, './files/svg-as-xml.xml'),
        });

        expect(status).toBe(200);
        expect(body.data.extname).toBe('.xml');

        const storageUrl = await plugin.getFileURL(body.data);
        const res = await agent.get(storageUrl);
        expect(res.headers['content-disposition']).toBe('attachment');
        expect(res.headers['content-security-policy']).toBe('sandbox');
        expect(res.headers['x-content-type-options']).toBe('nosniff');
      });

      it('filename with special character (URL)', async () => {
        const rawText = '[]中文报告! 1%~50.4% (123) {$#}';
        const rawFilename = `${rawText}.txt`;
        const { body } = await agent.resource('attachments').create({
          [FILE_FIELD_NAME]: path.resolve(__dirname, `./files/${rawFilename}`),
        });

        const matcher = {
          title: rawText,
          extname: '.txt',
          path: '',
          mimetype: 'text/plain',
          meta: {},
          storageId: defaultStorage.id,
        };

        // 文件上传和解析是否正常
        expect(body.data).toMatchObject(matcher);
        // 文件的 url 是否正常生成
        expect(body.data.url).toBe(`/files/main/main/attachments/${body.data.id}${body.data.extname}`);
        const encodedFilename = querystring.escape(rawText);
        expect(await plugin.getFileURL(body.data)).toContain(`${DEFAULT_LOCAL_BASE_URL}/${encodedFilename}`);

        // 文件的 url 是否正常访问
        // TODO: mock-server is not start within gateway, static url can not be accessed
        // const res2 = await agent.get(`${DEFAULT_LOCAL_BASE_URL}${body.data.path}/${encodedFilename}`);
        // expect(res2.text).toBe(rawText);
      });

      it('associates the default storage with a direct-upload record', async () => {
        const storage = await createDirectUploadStorage(app, { isDefault: true });
        db.collection({
          name: 'customers',
          fields: [
            {
              name: 'avatar',
              type: 'belongsTo',
              target: 'attachments',
            },
          ],
        });
        const record = {
          title: 'text',
          extname: '.txt',
          path: '',
          meta: {},
        };
        const { status, body } = await agent.resource('attachments').create({
          attachmentField: 'customers.avatar',
          values: record,
        });
        expect(status).toBe(200);
        expect(body.data).toMatchObject({ ...record, storageId: storage.id });
      });
    });

    describe('specific storage', () => {
      it('preserves the field storage when the SDK creates a direct-upload record in a sub-application', async () => {
        await app.destroy();
        app = await getApp({ name: 'sub-app' });
        agent = app.agent();
        db = app.db;
        const storage = await createDirectUploadStorage(app);
        db.collection({
          name: 'customers',
          fields: [{ name: 'file', type: 'belongsTo', target: 'attachments', storage: storage.name }],
        });
        await db.sync();

        const baseURL = 'https://localhost/apps/sub-app/api';
        const api: APIClient = new APIClient({
          appName: 'sub-app',
          baseURL,
          adapter: async (config) => {
            // Exercise the SDK serializer even when the installed Axios predates the version in yarn.lock.
            const paramsSerializer =
              typeof config.paramsSerializer === 'function'
                ? { serialize: config.paramsSerializer }
                : config.paramsSerializer;
            const url = new URL(api.axios.getUri({ ...config, paramsSerializer }));
            expect(url.pathname).toBe('/apps/sub-app/api/attachments:create');
            const values: Record<string, unknown> = JSON.parse(config.data);
            const response = await agent.post(`/attachments:create${url.search}`).send(values);
            return {
              config,
              data: response.body,
              headers: response.headers,
              status: response.status,
              statusText: 'OK',
            };
          },
        });

        const response = await api.request<{ data: { storageId: number } }>({
          url: 'attachments:create',
          method: 'post',
          params: new URLSearchParams({ attachmentField: 'customers.file' }),
          data: { filename: 'direct-upload.txt', storageId: storage.id },
        });

        expect(response.status).toBe(200);
        expect(response.data.data.storageId).toBe(storage.id);
      });

      it.each(['multipart', 'direct'])(
        'uses the attachment field storage for custom file collections (%s)',
        async (mode) => {
          const storage = mode === 'multipart' ? local1 : await createDirectUploadStorage(app);
          db.collection({
            name: 'files',
            template: 'file',
            fields: [
              { type: 'string', name: 'title' },
              { type: 'string', name: 'filename' },
              { type: 'string', name: 'extname' },
              { type: 'integer', name: 'size' },
              { type: 'string', name: 'mimetype' },
              { type: 'string', name: 'path' },
              { type: 'string', name: 'url' },
              { type: 'belongsTo', name: 'storage', target: 'storages' },
              { type: 'jsonb', name: 'meta', defaultValue: {} },
            ],
          });
          db.collection({
            name: 'customers',
            fields: [{ name: 'file', type: 'belongsTo', target: 'files', storage: storage.name }],
          });
          await db.sync();

          const check = await agent
            .resource('storages')
            .check({ fileCollectionName: 'files', storageName: storage.name });
          expect(check.body.data.storage.id).toBe(storage.id);

          const response = await agent.resource('files').create({
            attachmentField: 'customers.file',
            ...(mode === 'multipart'
              ? { file: path.resolve(__dirname, './files/text.txt') }
              : { values: { filename: 'direct-upload.txt', storageId: storage.id } }),
          });

          expect(response.status).toBe(200);
          expect(response.body.data.storageId).toBe(storage.id);
        },
      );

      it('fail as 400 because file size greater than rules', async () => {
        db.collection({
          name: 'customers',
          fields: [
            {
              name: 'avatar',
              type: 'belongsTo',
              target: 'attachments',
              storage: 'local1',
            },
          ],
        });

        const response = await agent.resource('attachments').create({
          attachmentField: 'customers.avatar',
          file: path.resolve(__dirname, './files/image.jpg'),
        });
        expect(response.status).toBe(400);
      });

      it('fail as 400 because file mimetype does not match', async () => {
        const textStorage = await StorageRepo.create({
          values: {
            name: 'local2',
            type: STORAGE_TYPE_LOCAL,
            baseUrl: DEFAULT_LOCAL_BASE_URL,
            rules: {
              mimetype: ['text/*'],
            },
          },
        });

        db.collection({
          name: 'customers',
          fields: [
            {
              name: 'avatar',
              type: 'belongsTo',
              target: 'attachments',
              storage: textStorage.name,
            },
          ],
        });

        // await db.sync();

        const response = await agent.resource('attachments').create({
          attachmentField: 'customers.avatar',
          file: path.resolve(__dirname, './files/image.jpg'),
        });

        expect(response.status).toBe(400);
      });

      it('upload file with wrong extension but correct mime type should be ok', async () => {
        const imageStorage = await StorageRepo.create({
          values: {
            name: 'imageStorage',
            type: STORAGE_TYPE_LOCAL,
            baseUrl: DEFAULT_LOCAL_BASE_URL,
            rules: {
              mimetype: 'image/png',
            },
          },
        });

        db.collection({
          name: 'customers',
          fields: [
            {
              name: 'avatar',
              type: 'belongsTo',
              target: 'attachments',
              storage: imageStorage.name,
            },
          ],
        });

        const { body, status } = await agent.resource('attachments').create({
          attachmentField: 'customers.avatar',
          [FILE_FIELD_NAME]: path.resolve(__dirname, './files/image.txt'),
        });

        expect(status).toBe(200);
        expect(body.data.mimetype).toBe('image/png');
        expect(body.data.size).toBe(255);

        const attachment = await AttachmentRepo.findById(body.data.id);
        const destPath = getStorageDestPath(imageStorage);
        const stats = await fs.stat(path.join(destPath, attachment.filename));
        expect(stats.size).toBe(255);
      });

      it('rejects a forged image upload whose active content filename is not allowed', async () => {
        const imageStorage = await StorageRepo.create({
          values: {
            name: 'imageOnlyStorage',
            type: STORAGE_TYPE_LOCAL,
            baseUrl: DEFAULT_LOCAL_BASE_URL,
            rules: {
              mimetype: ['image/*'],
            },
          },
        });

        db.collection({
          name: 'customers',
          fields: [
            {
              name: 'avatar',
              type: 'belongsTo',
              target: 'attachments',
              storage: imageStorage.name,
            },
          ],
        });

        const forgedHtml = Buffer.concat([
          Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
          Buffer.from('ddddddddddddddddddd<img src=axxxx onerror="onerror=alert(1)" s>'),
        ]);
        for (const filename of ['custom_name.html', 'custom_name.xml']) {
          const response = await agent
            .post(`/attachments:create?${querystring.stringify({ attachmentField: 'customers.avatar' })}`)
            .attach(FILE_FIELD_NAME, forgedHtml, {
              filename,
              contentType: 'image/jpeg',
            });

          expect(response.status).toBe(400);
        }
      });

      it('allows a forged image upload when its active content filename is explicitly allowed', async () => {
        const imageStorage = await StorageRepo.create({
          values: {
            name: 'imageAndHtmlStorage',
            type: STORAGE_TYPE_LOCAL,
            baseUrl: DEFAULT_LOCAL_BASE_URL,
            rules: {
              mimetype: ['image/*', 'text/html'],
            },
          },
        });

        db.collection({
          name: 'customers',
          fields: [
            {
              name: 'avatar',
              type: 'belongsTo',
              target: 'attachments',
              storage: imageStorage.name,
            },
          ],
        });

        const forgedHtml = Buffer.concat([
          Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
          Buffer.from('ddddddddddddddddddd<img src=axxxx onerror="onerror=alert(1)" s>'),
        ]);
        const response = await agent
          .post(`/attachments:create?${querystring.stringify({ attachmentField: 'customers.avatar' })}`)
          .attach(FILE_FIELD_NAME, forgedHtml, {
            filename: 'custom_name.html',
            contentType: 'image/jpeg',
          });

        expect(response.status).toBe(200);
        expect(response.body.data).toMatchObject({
          extname: '.html',
          mimetype: 'image/jpeg',
        });
      });

      it('upload to storage which is not default', async () => {
        const BASE_URL = `/storage/uploads/another`;
        const urlPath = 'test/path';

        // 动态添加 storage
        const storage = await StorageRepo.create({
          values: {
            name: 'local_private',
            type: STORAGE_TYPE_LOCAL,
            rules: {
              mimetype: ['text/*'],
            },
            path: urlPath,
            baseUrl: BASE_URL,
            options: {
              documentRoot: 'storage/uploads/another',
            },
          },
        });

        db.collection({
          name: 'customers',
          fields: [
            {
              name: 'file',
              type: 'belongsTo',
              target: 'attachments',
              storage: storage.name,
            },
          ],
        });

        const { body } = await agent.resource('attachments').create({
          attachmentField: 'customers.file',
          file: path.resolve(__dirname, './files/text.txt'),
        });

        // 文件的 url 是否正常生成
        expect(body.data.url).toBe(`/files/main/main/attachments/${body.data.id}${body.data.extname}`);
        expect(await plugin.getFileURL(body.data)).toBe(`${BASE_URL}/${urlPath}/${body.data.filename}`);
        const destPath = getStorageDestPath(storage);
        const content = await fs.readFile(path.join(destPath, body.data.filename), 'utf8');
        expect(content.includes('Hello world!')).toBe(true);
      });

      it('path with heading or tailing slash', async () => {
        const BASE_URL = `/storage/uploads/another`;
        const urlPath = 'test/path';

        // 动态添加 storage
        const storage = await StorageRepo.create({
          values: {
            name: 'local_private',
            type: STORAGE_TYPE_LOCAL,
            rules: {
              mimetype: ['text/*'],
            },
            path: `/${urlPath}//`,
            baseUrl: BASE_URL,
            options: {
              documentRoot: 'storage/uploads/another',
            },
          },
        });

        db.collection({
          name: 'customers',
          fields: [
            {
              name: 'file',
              type: 'belongsTo',
              target: 'attachments',
              storage: storage.name,
            },
          ],
        });

        const { body } = await agent.resource('attachments').create({
          attachmentField: 'customers.file',
          file: path.resolve(__dirname, './files/text.txt'),
        });

        // 文件的 url 是否正常生成
        expect(body.data.url).toBe(`/files/main/main/attachments/${body.data.id}${body.data.extname}`);
        expect(await plugin.getFileURL(body.data)).toBe(`${BASE_URL}/${urlPath}/${body.data.filename}`);
        const destPath = getStorageDestPath(storage);
        const content = await fs.readFile(path.join(destPath, body.data.filename), 'utf8');
        expect(content.includes('Hello world!')).toBe(true);
      });

      it('path longer than 255', async () => {
        const BASE_URL = `/storage/uploads/another`;
        const urlPath =
          'extreme-test/max-long-path-1234567890-1234567890-1234567890-1234567890-1234567890-1234567890-1234567890-1234567890-1234567890-1234567890-1234567890-1234567890-1234567890-1234567890-1234567890-1234567890-1234567890-1234567890-1234567890-1234567890-1234567890-1234567890';

        // 动态添加 storage
        const storage = await StorageRepo.create({
          values: {
            name: 'local_private',
            type: STORAGE_TYPE_LOCAL,
            rules: {
              mimetype: ['text/*'],
            },
            path: urlPath,
            baseUrl: BASE_URL,
            options: {
              documentRoot: 'storage/uploads/another',
            },
          },
        });

        db.collection({
          name: 'customers',
          fields: [
            {
              name: 'file',
              type: 'belongsTo',
              target: 'attachments',
              storage: storage.name,
            },
          ],
        });

        const { body } = await agent.resource('attachments').create({
          attachmentField: 'customers.file',
          file: path.resolve(__dirname, './files/text.txt'),
        });

        // 文件的 url 是否正常生成
        expect(body.data.url).toBe(`/files/main/main/attachments/${body.data.id}${body.data.extname}`);
        expect(await plugin.getFileURL(body.data)).toBe(`${BASE_URL}/${urlPath}/${body.data.filename}`);
        const destPath = getStorageDestPath(storage);
        const content = await fs.readFile(path.join(destPath, body.data.filename), 'utf8');
        expect(content.includes('Hello world!')).toBe(true);
      });

      it('upload should reject unsafe local storage path at write destination', async () => {
        const Plugin = app.pm.get(PluginFileManagerServer) as PluginFileManagerServer;
        const storage = Plugin.storagesCache.get(defaultStorage.id);
        if (!storage) {
          throw new Error('Default storage not found');
        }
        storage.path = '../outside';

        await expect(
          Plugin.uploadFile({
            filePath: path.resolve(__dirname, './files/text.txt'),
          }),
        ).rejects.toThrow('Access denied');
      });
    });
  });

  describe('rules', () => {
    it.skip('file size smaller than limit', async () => {
      const storage = await StorageRepo.create({
        values: {
          name: 'local_private',
          type: STORAGE_TYPE_LOCAL,
          rules: {
            size: 13,
          },
          baseUrl: '/storage/uploads',
          options: {
            documentRoot: 'storage/uploads',
          },
        },
      });

      db.collection({
        name: 'customers',
        fields: [
          {
            name: 'file',
            type: 'belongsTo',
            target: 'attachments',
            storage: storage.name,
          },
        ],
      });

      const res1 = await agent.resource('attachments').create({
        attachmentField: 'customers.file',
        file: path.resolve(__dirname, './files/text.txt'),
      });
      // console.log('-------', res1);
      expect(res1.status).toBe(200);
    });
  });

  describe('destroy', () => {
    it('destroy one existing file with `paranoid`', async () => {
      db.collection({
        name: 'customers',
        fields: [
          {
            name: 'file',
            type: 'belongsTo',
            target: 'attachments',
            storage: 'local1',
          },
        ],
      });

      await db.sync();

      const { body } = await agent.resource('attachments').create({
        [FILE_FIELD_NAME]: path.resolve(__dirname, './files/text.txt'),
        attachmentField: 'customers.file',
      });

      const { data: attachment } = body;

      // 关联的存储引擎是否正确
      const storage = await StorageRepo.findById(attachment.storageId);

      const destPath = getStorageDestPath(storage);
      const file = await fs.stat(path.join(destPath, attachment.filename));
      expect(file).toBeTruthy();

      const res2 = await agent.resource('attachments').destroy({ filterByTk: attachment.id });

      const attachmentExists = await AttachmentRepo.findById(attachment.id);
      expect(attachmentExists).toBeNull();

      const fileExists = await fs.stat(path.join(destPath, attachment.filename)).catch(() => false);
      expect(fileExists).toBeTruthy();
    });

    it('destroy one existing file', async () => {
      const { body } = await agent.resource('attachments').create({
        [FILE_FIELD_NAME]: path.resolve(__dirname, './files/text.txt'),
      });

      const { data: attachment } = body;

      const storage = await StorageRepo.findById(attachment.storageId);

      const destPath = getStorageDestPath(storage);
      const file = await fs.stat(path.join(destPath, attachment.filename));
      expect(file).toBeTruthy();

      const res2 = await agent.resource('attachments').destroy({ filterByTk: attachment.id });

      const attachmentExists = await AttachmentRepo.findById(attachment.id);
      expect(attachmentExists).toBeNull();

      const fileExists = await fs.stat(path.join(destPath, attachment.filename)).catch(() => false);
      expect(fileExists).toBeFalsy();
    });

    it('destroy multiple existing files', async () => {
      const { body: f1 } = await agent.resource('attachments').create({
        [FILE_FIELD_NAME]: path.resolve(__dirname, './files/text.txt'),
      });

      const { body: f2 } = await agent.resource('attachments').create({
        [FILE_FIELD_NAME]: path.resolve(__dirname, './files/text.txt'),
      });

      const storage = await StorageRepo.findOne({
        filter: {
          name: 'local1',
        },
      });

      const destPath = getStorageDestPath(storage);
      const file1 = await fs.stat(path.join(destPath, f1.data.filename));
      expect(file1).toBeTruthy();

      const res2 = await agent.resource('attachments').destroy({ filter: { id: [f1.data.id, f2.data.id] } });

      const attachmentExists = await AttachmentRepo.count();
      expect(attachmentExists).toBe(0);

      const file1Exists = await fs.stat(path.join(destPath, f1.data.filename)).catch(() => false);
      expect(file1Exists).toBeFalsy();

      const file2Exists = await fs.stat(path.join(destPath, f2.data.filename)).catch(() => false);
      expect(file2Exists).toBeFalsy();
    });

    it('destroy record without file exists should be ok', async () => {
      const { body } = await agent.resource('attachments').create({
        [FILE_FIELD_NAME]: path.resolve(__dirname, './files/text.txt'),
      });

      const { data: attachment } = body;

      const storage = await StorageRepo.findById(attachment.storageId);

      const destPath = getStorageDestPath(storage);
      const filePath = path.join(destPath, attachment.filename);
      const file = await fs.stat(filePath);
      expect(file).toBeTruthy();
      await fs.unlink(filePath);

      const res2 = await agent.resource('attachments').destroy({ filterByTk: attachment.id });
      expect(res2.status).toBe(200);

      const attachmentExists = await AttachmentRepo.findById(attachment.id);
      expect(attachmentExists).toBeNull();
    });

    it('should block path traversal update before delete', async () => {
      const { body } = await agent.resource('attachments').create({
        [FILE_FIELD_NAME]: path.resolve(__dirname, './files/text.txt'),
      });

      const { data: attachment } = body;

      const storage = await StorageRepo.findById(attachment.storageId);
      const destPath = getStorageDestPath(storage);

      const outsideDir = path.resolve(destPath, '..');
      await fs.mkdir(outsideDir, { recursive: true });
      const outsideFilePath = path.join(outsideDir, `blocked-delete-${Date.now()}.txt`);
      await fs.writeFile(outsideFilePath, 'blocked');

      try {
        const relative = path.relative(destPath, outsideFilePath);
        const res = await agent.resource('attachments').update({
          filterByTk: attachment.id,
          values: {
            path: path.dirname(relative),
            filename: path.basename(relative),
          },
        });
        expect(res.status).toBe(400);

        const outsideExists = await fs.stat(outsideFilePath).catch(() => false);
        expect(outsideExists).toBeTruthy();
      } finally {
        await fs.unlink(outsideFilePath).catch(() => null);
      }
    });
  });

  describe('association', () => {
    it('has-many', async () => {
      const UserRepo = db.getRepository('users');
      const user = await UserRepo.findOne();
      const FileRepo = db.getRepository('users.files', user.id);
      const f1s = await FileRepo.count();
      expect(f1s).toBe(0);
      const { body } = await agent.resource('users.files', user.id).create({
        [FILE_FIELD_NAME]: path.resolve(__dirname, './files/text.txt'),
      });
      const f2s = await FileRepo.find({});
      expect(f2s.length).toBe(1);
      expect(f2s[0].userId).toBe(user.id);

      await agent.resource('users.files', user.id).destroy({ filterByTk: body.data.id });
      const f3s = await FileRepo.count();
      expect(f3s).toBe(0);
    });
  });

  describe('storage actions', () => {
    it('should reject unsafe local storage documentRoot on create', async () => {
      const { status } = await agent.resource('storages').create({
        values: {
          name: 'unsafe_create',
          type: STORAGE_TYPE_LOCAL,
          baseUrl: DEFAULT_LOCAL_BASE_URL,
          options: {
            documentRoot: path.resolve(process.cwd(), '..', 'unsafe-local-storage'),
          },
        },
      });

      expect(status).toBe(400);
    });

    it('should reject unsafe local storage documentRoot on update', async () => {
      const { status } = await agent.resource('storages').update({
        filterByTk: defaultStorage.id,
        values: {
          options: {
            documentRoot: '..',
          },
        },
      });

      expect(status).toBe(400);

      const storage = await StorageRepo.findById(defaultStorage.id);
      expect(storage.options.documentRoot).toBe(LOCAL_STORAGE_DEST);
    });

    it('should keep trusted existing absolute local storage documentRoot usable', async () => {
      const documentRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'nocobase-local-storage-'));

      try {
        const storage = await StorageRepo.create({
          values: {
            name: 'external_local',
            type: STORAGE_TYPE_LOCAL,
            rules: {
              mimetype: ['text/*'],
            },
            path: 'trusted/path',
            baseUrl: '/external-local',
            options: {
              documentRoot,
            },
          },
        });

        db.collection({
          name: 'externalFiles',
          fields: [
            {
              name: 'file',
              type: 'belongsTo',
              target: 'attachments',
              storage: storage.name,
            },
          ],
        });

        const { body, status } = await agent.resource('attachments').create({
          attachmentField: 'externalFiles.file',
          [FILE_FIELD_NAME]: path.resolve(__dirname, './files/text.txt'),
        });

        expect(status).toBe(200);
        const content = await fs.readFile(path.join(documentRoot, 'trusted/path', body.data.filename), 'utf8');
        expect(content.includes('Hello world!')).toBe(true);
      } finally {
        await fs.rm(documentRoot, { recursive: true, force: true });
      }
    });

    it('should reject unsafe local storage path on create', async () => {
      const { status } = await agent.resource('storages').create({
        values: {
          name: 'unsafe_path_create',
          type: STORAGE_TYPE_LOCAL,
          baseUrl: DEFAULT_LOCAL_BASE_URL,
          path: '../outside',
        },
      });

      expect(status).toBe(400);
    });

    it('should reject unsafe local storage path on update', async () => {
      const { status } = await agent.resource('storages').update({
        filterByTk: defaultStorage.id,
        values: {
          path: '../outside',
        },
      });

      expect(status).toBe(400);
    });

    describe('getBasicInfo', () => {
      it('get default storage', async () => {
        const { body, status } = await agent.resource('storages').getBasicInfo();
        expect(status).toBe(200);
        expect(body.data).toMatchObject({ id: defaultStorage.id });
      });

      it('get storage by unexisted id as 404', async () => {
        const { body, status } = await agent.resource('storages').getBasicInfo({ filterByTk: -1 });
        expect(status).toBe(404);
      });

      it('get by storage local id', async () => {
        const { body, status } = await agent.resource('storages').getBasicInfo({ filterByTk: local1.id });
        expect(status).toBe(200);
        expect(body.data).toMatchObject({
          id: local1.id,
          title: local1.title,
          name: local1.name,
          type: local1.type,
          rules: local1.rules,
        });
      });

      it('get storage by name', async () => {
        const { body, status } = await agent.resource('storages').getBasicInfo({ filterByTk: local1.name });
        expect(status).toBe(200);
        expect(body.data).toMatchObject({
          id: local1.id,
          title: local1.title,
          name: local1.name,
          type: local1.type,
          rules: local1.rules,
        });
      });
    });
  });
});
