/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { SequelizeDataSource } from '@nocobase/data-source-manager';
import { createMockDatabase, MockServer } from '@nocobase/test';
import { prepareApp } from './prepare';

describe('compound actions with ACL', () => {
  let app: MockServer;
  let userId: number;

  beforeEach(async () => {
    app = await prepareApp();

    app.collection({
      name: 'posts',
      fields: [
        { type: 'string', name: 'slug', unique: true },
        { type: 'string', name: 'title' },
        { type: 'string', name: 'secret' },
      ],
    });

    app.collection({
      name: 'tickets',
      fields: [
        { type: 'string', name: 'title' },
        { type: 'text', name: 'website', interface: 'url' },
        { type: 'text', name: 'description' },
        { type: 'json', name: 'metadata' },
        { type: 'string', name: 'notes', interface: 'richText' },
        { type: 'belongsTo', name: 'assignee', target: 'users', foreignKey: 'assigneeId', targetKey: 'id' },
      ],
    });

    await app.db.sync();

    const user = await app.db.getRepository('users').findOne();
    userId = user.get('id');

    const role = app.acl.define({ role: 'create-only' });
    role.grantAction('posts:create', {});

    app.resourcer.use(
      (ctx, next) => {
        ctx.state.currentRole = 'create-only';
        ctx.state.currentRoles = ['create-only'];
        return next();
      },
      {
        before: 'acl',
        after: 'auth',
      },
    );
  });

  afterEach(async () => {
    await app.destroy();
  });

  it('rejects firstOrCreate when an existing record lacks view permission', async () => {
    await app.db.getRepository('posts').create({
      values: {
        slug: 'existing-post',
        title: 'private title',
      },
    });

    const viewResponse = await (await app.agent().login(userId)).resource('posts').get({
      filter: {
        slug: 'existing-post',
      },
    });
    expect(viewResponse.statusCode).toBe(403);

    const response = await (await app.agent().login(userId)).resource('posts').firstOrCreate({
      filterKeys: ['slug'],
      values: {
        slug: 'existing-post',
      },
    });

    expect(response.statusCode).toBe(403);

    const created = await (await app.agent().login(userId)).resource('posts').firstOrCreate({
      filterKeys: ['slug'],
      values: { slug: 'created-post', title: 'created title' },
    });
    expect(created.statusCode).toBe(200);

    app.acl.getRole('create-only').grantAction('posts:view', {
      filter: { slug: 'existing-post' },
      fields: ['slug'],
    });
    const allowed = await (await app.agent().login(userId)).resource('posts').firstOrCreate({
      filterKeys: ['slug'],
      fields: ['slug', 'title'],
      values: { slug: 'existing-post' },
    });
    expect(allowed.statusCode).toBe(200);
    expect(allowed.body.data.slug).toBe('existing-post');
    expect(allowed.body.data).not.toHaveProperty('title');

    await app.db.getRepository('posts').create({ values: { slug: 'outside-scope' } });
    const outsideScope = await (await app.agent().login(userId)).resource('posts').firstOrCreate({
      filterKeys: ['slug'],
      values: { slug: 'outside-scope' },
    });
    expect(outsideScope.statusCode).toBe(403);
    expect(await app.db.getRepository('posts').count({ filter: { slug: 'outside-scope' } })).toBe(1);
  });

  it('rejects updateOrCreate when an existing record lacks update permission', async () => {
    const post = await app.db.getRepository('posts').create({
      values: {
        slug: 'existing-post',
        title: 'original title',
      },
    });

    const updateResponse = await (await app.agent().login(userId)).resource('posts').update({
      filterByTk: post.get('id'),
      values: {
        title: 'updated directly',
      },
    });
    expect(updateResponse.statusCode).toBe(403);

    const response = await (await app.agent().login(userId)).resource('posts').updateOrCreate({
      filterKeys: ['slug'],
      values: {
        slug: 'existing-post',
        title: 'updated through compound action',
      },
    });

    expect(response.statusCode).toBe(403);
    await post.reload();
    expect(post.get('title')).toBe('original title');

    const created = await (await app.agent().login(userId)).resource('posts').updateOrCreate({
      filterKeys: ['slug'],
      values: { slug: 'created-post', title: 'created title' },
    });
    expect(created.statusCode).toBe(200);

    app.acl.getRole('create-only').grantAction('posts:update', {
      filter: { slug: 'existing-post' },
      fields: ['title'],
    });
    const allowed = await (await app.agent().login(userId)).resource('posts').updateOrCreate({
      filterKeys: ['slug'],
      values: {
        slug: 'existing-post',
        title: 'allowed title',
        secret: 'forbidden secret',
      },
    });
    expect(allowed.statusCode).toBe(200);
    await post.reload();
    expect(post.get('title')).toBe('allowed title');
    expect(post.get('secret')).toBeNull();

    await app.db.getRepository('posts').create({ values: { slug: 'outside-scope', title: 'original' } });
    const outsideScope = await (await app.agent().login(userId)).resource('posts').updateOrCreate({
      filterKeys: ['slug'],
      values: { slug: 'outside-scope', title: 'forbidden' },
    });
    expect(outsideScope.statusCode).toBe(403);
    const unchanged = await app.db.getRepository('posts').findOne({ filter: { slug: 'outside-scope' } });
    expect(unchanged.get('title')).toBe('original');
  });

  it('rejects relation fields in filterKeys for compound actions', async () => {
    const appRole = app.acl.getRole('create-only');
    appRole.grantAction('tickets:create', { fields: ['title', 'assignee'] });

    const users = app.db.getRepository('users');
    const victim = await users.create({
      values: {
        username: `compound_victim_${Date.now()}`,
        password: 'old-password',
        nickname: 'Compound victim',
      },
    });
    const beforePassword = victim.get('password');
    const agent = await app.agent().login(userId);

    for (const action of ['firstOrCreate', 'updateOrCreate']) {
      const response = await agent.resource('tickets')[action]({
        filterKeys: ['title', 'assignee'],
        updateAssociationValues: ['assignee'],
        values: {
          title: `attack-${action}`,
          assignee: { id: victim.id, password: 'new-password' },
        },
      });

      expect(response.statusCode).toBe(400);
      expect(await app.db.getRepository('tickets').count({ filter: { title: `attack-${action}` } })).toBe(0);
      await victim.reload();
      expect(victim.get('password')).toBe(beforePassword);
    }
  });

  it('matches an existing record by a URL stored as text in both compound actions', async () => {
    const role = app.acl.getRole('create-only');
    role.grantAction('tickets:view', {});
    role.grantAction('tickets:update', {});
    const tickets = app.db.getRepository('tickets');
    const website = 'https://example.org/tickets/42?view=details';
    const existing = await tickets.create({ values: { website, title: 'original' } });
    const agent = await app.agent().login(userId);

    const found = await agent.resource('tickets').firstOrCreate({ filterKeys: ['website'], values: { website } });
    expect(found.statusCode).toBe(200);
    expect(found.body.data.id).toBe(existing.get('id'));

    const updated = await agent.resource('tickets').updateOrCreate({
      filterKeys: ['website'],
      values: { website, title: 'updated' },
    });
    expect(updated.statusCode).toBe(200);
    await existing.reload();
    expect(existing.get('title')).toBe('updated');
    expect(await tickets.count()).toBe(1);
  });

  it('rejects large fields in compound keys without discarding part of the lookup', async () => {
    const role = app.acl.getRole('create-only');
    role.grantAction('tickets:create', {});
    role.grantAction('tickets:update', {});
    role.grantAction('tickets:view', {});
    const tickets = app.db.getRepository('tickets');
    const existing = await tickets.create({ values: { title: 'weekly', description: 'old' } });
    const agent = await app.agent().login(userId);

    for (const action of ['firstOrCreate', 'updateOrCreate']) {
      for (const key of ['description', 'metadata', 'notes']) {
        const response = await agent.resource('tickets')[action]({
          filterKeys: ['title', key],
          values: { title: 'weekly', description: 'new', metadata: { week: 2 }, notes: 'new' },
        });
        expect(response.statusCode).toBe(400);
      }
    }
    expect(await tickets.count()).toBe(1);
    await existing.reload();
    expect(existing.get('description')).toBe('old');
  });

  it('matches generated primary and foreign keys while allowing large fields in the payload', async () => {
    const role = app.acl.getRole('create-only');
    role.grantAction('tickets:view', {});
    role.grantAction('tickets:update', {});
    const tickets = app.db.getRepository('tickets');
    const existing = await tickets.create({ values: { title: 'weekly', assigneeId: userId } });
    const agent = await app.agent().login(userId);

    const found = await agent.resource('tickets').firstOrCreate({
      filterKeys: ['id'],
      values: { id: existing.get('id') },
    });
    expect(found.statusCode).toBe(200);
    expect(found.body.data.id).toBe(existing.get('id'));
    const updated = await agent.resource('tickets').updateOrCreate({
      filterKeys: ['assigneeId', 'title'],
      values: { assigneeId: userId, title: 'weekly', description: 'updated', metadata: { week: 2 } },
    });
    expect(updated.statusCode).toBe(200);
    await existing.reload();
    expect(existing.get('description')).toBe('updated');
    expect(existing.get('metadata')).toEqual({ week: 2 });
    expect(await tickets.count()).toBe(1);
  });

  it('rejects empty, unknown, and path filterKeys', async () => {
    const appRole = app.acl.getRole('create-only');
    appRole.grantAction('tickets:create', { fields: ['title', 'assignee'] });
    const agent = await app.agent().login(userId);

    for (const filterKeys of [[], ['missingField'], ['title.value'], ['title', 'assignee.password']]) {
      const response = await agent.resource('tickets').firstOrCreate({
        filterKeys,
        values: { title: 'invalid-filter-key' },
      });
      expect(response.statusCode).toBe(400);
    }
  });

  it('still finds an existing record by scalar filterKeys and does not update nested user values', async () => {
    const appRole = app.acl.getRole('create-only');
    appRole.grantAction('tickets:create', { fields: ['title', 'assignee'] });
    appRole.grantAction('tickets:view', { fields: ['id', 'title'] });

    const users = app.db.getRepository('users');
    const victim = await users.create({
      values: {
        username: `compound_nested_victim_${Date.now()}`,
        password: 'old-password',
        nickname: 'Nested victim',
      },
    });
    const beforePassword = victim.get('password');
    const agent = await app.agent().login(userId);

    const created = await agent.resource('tickets').firstOrCreate({
      filterKeys: ['title'],
      updateAssociationValues: ['assignee'],
      values: {
        title: 'normal-ticket',
        assignee: { id: victim.id, password: 'new-password' },
      },
    });
    expect(created.statusCode).toBe(200);
    const ticketId = created.body.data.id;

    const repeated = await agent.resource('tickets').firstOrCreate({
      filterKeys: ['title'],
      values: { title: 'normal-ticket' },
    });
    expect(repeated.statusCode).toBe(200);
    expect(repeated.body.data.id).toBe(ticketId);

    await victim.reload();
    expect(victim.get('password')).toBe(beforePassword);
  });

  it('enforces actual action permissions for external data sources', async () => {
    const database = await createMockDatabase({ tablePrefix: 'compound_acl_ds_' });
    const dataSource = new SequelizeDataSource({
      name: 'compound-acl-ds',
      resourceManager: { prefix: app.resourcer.options.prefix },
      collectionManager: { database },
    });
    dataSource.collectionManager.defineCollection({
      name: 'externalPosts',
      tableName: 'externalPosts',
      fields: [
        { type: 'string', name: 'slug', field: 'slug', rawType: 'VARCHAR(255)', unique: true },
        { type: 'string', name: 'title', field: 'title', rawType: 'VARCHAR(255)' },
        { type: 'text', name: 'body', field: 'body', rawType: 'TEXT' },
      ],
    });
    await dataSource.collectionManager.sync();
    await app.dataSourceManager.add(dataSource);

    const role = dataSource.acl.define({ role: 'external-create-only' });
    role.grantAction('externalPosts:create', {});
    let externalRoleName = 'external-create-only';
    dataSource.resourceManager.use(
      (ctx, next) => {
        ctx.state.currentRole = externalRoleName;
        ctx.state.currentRoles = [externalRoleName];
        return next();
      },
      { before: 'acl', after: 'auth' },
    );

    const repository = dataSource.collectionManager.getRepository('externalPosts');
    const existing = await repository.create({ values: { slug: 'existing', title: 'private' } });
    const agent = await app.agent().login(userId);
    const submit = (action: 'firstOrCreate' | 'updateOrCreate', values: Record<string, string>, filterKey = 'slug') =>
      agent
        .post(`${app.resourcer.options.prefix || ''}/externalPosts:${action}`)
        .set('x-data-source', 'compound-acl-ds')
        .query({ 'filterKeys[]': filterKey })
        .send(values);

    const invalid = await submit('firstOrCreate', { slug: 'long', body: 'content' }, 'body');
    expect(invalid.statusCode).toBe(400);
    expect(await repository.count({ filter: { slug: 'long' } })).toBe(0);

    const readResponse = await submit('firstOrCreate', { slug: 'existing' });
    expect(readResponse.statusCode).toBe(403);

    const updateResponse = await submit('updateOrCreate', { slug: 'existing', title: 'overwritten' });
    expect(updateResponse.statusCode).toBe(403);
    await existing.reload();
    expect(existing.get('title')).toBe('private');

    const created = await submit('updateOrCreate', { slug: 'created', title: 'allowed' });
    expect(created.statusCode).toBe(200);

    dataSource.acl.define({ role: 'external-no-access' });
    externalRoleName = 'external-no-access';
    const deniedCreate = await submit('updateOrCreate', { slug: 'denied', title: 'forbidden' });
    expect(deniedCreate.statusCode).toBe(403);
    expect(await repository.count({ filter: { slug: 'denied' } })).toBe(0);
  });
});
