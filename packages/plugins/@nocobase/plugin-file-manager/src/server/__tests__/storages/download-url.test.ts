/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { AttachmentModel, StorageModel } from '../../storages';
import AliOssStorage from '../../storages/ali-oss';
import S3Storage from '../../storages/s3';
import TxCosStorage from '../../storages/tx-cos';

const file = {
  filename: '报告.pdf',
  path: 'documents',
} as AttachmentModel;

function expectDownloadUrl(value: string) {
  const url = new URL(value);
  expect(url.searchParams.get('response-content-disposition')).toContain('attachment');
  expect(url.searchParams.get('response-content-disposition')).toContain("filename*=UTF-8''%E6%8A%A5%E5%91%8A.pdf");
}

describe('storage download URLs', () => {
  it('signs an S3 download URL with response content disposition', async () => {
    const storage = new S3Storage({
      type: 's3',
      name: 's3',
      title: 'S3',
      baseUrl: 'https://bucket.example.com',
      path: '',
      options: {
        region: 'us-east-1',
        endpoint: 'https://s3.example.com',
        accessKeyId: 'access-key',
        secretAccessKey: 'secret-key',
        bucket: 'bucket',
      },
    } as StorageModel);

    expectDownloadUrl(await storage.getFileURL(file, false, { download: true }));
  });

  function createAliOssStorage(options: Record<string, unknown> = {}) {
    return new AliOssStorage({
      type: 'ali-oss',
      name: 'ali-oss',
      title: 'Ali OSS',
      baseUrl: 'https://bucket.oss-cn-hangzhou.aliyuncs.com',
      path: '',
      options: {
        region: 'oss-cn-hangzhou',
        accessKeyId: 'access-key',
        accessKeySecret: 'secret-key',
        bucket: 'bucket',
        ...options,
      },
    });
  }

  it('uses V4 for existing Ali OSS storage and keeps the original object path and download filename', async () => {
    const storage = createAliOssStorage();
    expect(storage.make().client.options.authorizationV4).toBe(true);
    const url = new URL(await storage.getFileURL(file, false, { download: true }));
    expectDownloadUrl(url.href);
    expect(decodeURIComponent(url.pathname)).toBe('/documents/报告.pdf');
    expect(url.searchParams.get('x-oss-signature-version')).toBe('OSS4-HMAC-SHA256');
    expect(url.searchParams.get('x-oss-signature')).toBeTruthy();
    expect(url.searchParams.get('x-oss-expires')).toBe('900');
    expect(decodeURI(await storage.getFileURL(file))).toBe(
      'https://bucket.oss-cn-hangzhou.aliyuncs.com/documents/报告.pdf',
    );
  });

  it('keeps the internal OSS endpoint while signing with the bucket region', async () => {
    const storage = createAliOssStorage({ region: 'oss-cn-shanghai-internal', signedUrlExpires: 60 });
    const url = new URL(await storage.getFileURL(file, false, { download: true }));
    expect(url.hostname).toBe('bucket.oss-cn-shanghai-internal.aliyuncs.com');
    expect(url.searchParams.get('x-oss-credential')).toContain('/cn-shanghai/oss/aliyun_v4_request');
    expect(url.searchParams.get('x-oss-expires')).toBe('60');
  });

  it('limits long-lived Ali OSS download URLs to the V4 maximum of seven days', async () => {
    const storage = createAliOssStorage({ signedUrlExpires: 864000 });
    const url = new URL(await storage.getFileURL(file, false, { download: true }));
    expect(url.searchParams.get('x-oss-expires')).toBe('604800');
  });

  it('signs a Tencent COS download URL with response content disposition', async () => {
    const storage = new TxCosStorage({
      type: 'tx-cos',
      name: 'tx-cos',
      title: 'Tencent COS',
      baseUrl: 'https://bucket.cos.ap-guangzhou.myqcloud.com',
      path: '',
      options: {
        Region: 'ap-guangzhou',
        SecretId: 'secret-id',
        SecretKey: 'secret-key',
        Bucket: 'bucket-1250000000',
      },
    } as StorageModel);

    expectDownloadUrl(await storage.getFileURL(file, false, { download: true }));
  });
});
