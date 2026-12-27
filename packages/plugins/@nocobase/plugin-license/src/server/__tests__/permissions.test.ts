/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createMockServer, type MockServer } from '@nocobase/test';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { getLicenseValidate, isLicenseKeyExists, saveLicenseKey } from '../utils';

vi.mock('../utils', () => ({
  getInstanceId: vi.fn(async () => 'test-instance'),
  isLicenseKeyExists: vi.fn(async () => true),
  getLicenseValidate: vi.fn(async () => ({ keyData: {}, envMatch: true, domainMatch: true })),
  getLicenseStatus: vi.fn(async () => 'active'),
  saveLicenseKey: vi.fn(),
}));

describe('License settings permissions', () => {
  let app: MockServer;

  beforeAll(async () => {
    app = await createMockServer({
      acl: true,
      plugins: [
        'acl',
        'error-handler',
        'field-sort',
        'users',
        'auth',
        'data-source-main',
        'data-source-manager',
        'license',
      ],
    });
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterAll(async () => {
    await app.destroy();
  });

  it.each([
    { name: 'member', status: 403 },
    { name: 'designer', snippets: ['ui.*'], status: 403 },
    { name: 'excluded', snippets: ['pm.*', '!pm.license-settings'], status: 403 },
    { name: 'licenseManager', snippets: ['pm.license-settings'], status: 200 },
    { name: 'admin', status: 200 },
  ])('returns $status for license validation and key submission as $name', async ({ name, snippets, status }) => {
    if (snippets) {
      await app.db.getRepository('roles').create({ values: { name, snippets } });
    }
    const user = await app.db.getRepository('users').create({ values: { roles: [name] } });
    const agent = await app.agent().login(user, name);

    const validation = await agent.get('/license:license-validate');
    const submission = await agent.post('/license:license-key').send({ licenseKey: 'test-key' });
    expect([validation.status, submission.status]).toEqual([status, status]);
    if (status === 403) {
      expect(isLicenseKeyExists).not.toHaveBeenCalled();
      expect(getLicenseValidate).not.toHaveBeenCalled();
      expect(saveLicenseKey).not.toHaveBeenCalled();
    } else {
      expect(validation.body.data.keyExist).toBe(true);
      expect(saveLicenseKey).toHaveBeenCalledWith('test-key', expect.anything());
    }
  });

  it('keeps the other license actions available to signed-in users', async () => {
    const user = await app.db.getRepository('users').create({ values: { roles: ['member'] } });
    const agent = await app.agent().login(user, 'member');
    expect((await agent.get('/license:instance-id')).status).toBe(200);
    expect((await agent.get('/license:is-exists')).status).toBe(200);
    vi.mocked(isLicenseKeyExists).mockResolvedValueOnce(false);
    expect((await agent.get('/license:service-validate')).status).toBe(200);
  });

  it('denies anonymous access to license validation and key submission', async () => {
    const agent = app.agent();
    expect((await agent.get('/license:license-validate')).status).toBe(401);
    expect((await agent.post('/license:license-key').send({ licenseKey: 'test-key' })).status).toBe(401);
  });
});
