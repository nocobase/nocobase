/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import Database, { Collection as DBCollection } from '@nocobase/database';
import { createMockServer, MockServer } from '@nocobase/test';

describe('createdBy/updatedBy', () => {
  let api: MockServer;
  let db: Database;
  let Collection: DBCollection;
  let Field: DBCollection;

  beforeEach(async () => {
    api = await createMockServer({
      plugins: ['auth', 'acl', 'field-sort', 'users', 'data-source-main', 'error-handler', 'data-source-manager'],
    });
    db = api.db;

    Collection = db.getCollection('collections');
    Field = db.getCollection('fields');
  });

  afterEach(async () => {
    await api.destroy();
  });

  it('should add createdBy field', async () => {
    await Collection.repository.create({
      values: {
        name: 'a',
        autoGenId: true,
        timestamps: false,
        title: 'A',
      },
      context: {},
    });

    const A = db.getCollection('a');

    await Field.repository.create({
      values: {
        name: 'xxxxxx',
        type: 'belongsTo',
        collectionName: 'a',
        target: 'users',
        foreignKey: 'createdById',
        uiSchema: {
          type: 'object',
          title: '{{t("Created by")}}',
          'x-component': 'AssociationField',
          'x-component-props': { fieldNames: { value: 'id', label: 'nickname' } },
          'x-read-pretty': true,
        },
        interface: 'createdBy',
      },
      context: {},
    });

    const currentUser = await db.getCollection('users').model.create();

    await A.repository.create({
      context: {
        state: {
          currentUser,
        },
      },
    });

    const p2 = await A.repository.findOne({
      appends: ['xxxxxx'],
    });

    const data = p2.toJSON();
    expect(data.xxxxxx.id).toBe(currentUser.id);
  });

  it('applies the same rule to named audit associations on nested records', async () => {
    const users = db.getRepository('users');
    const actor = await users.create({ values: { nickname: 'Writer' } });
    const other = await users.create({ values: { nickname: 'Other' } });
    const notes = db.collection({
      name: 'notes',
      fields: [
        { name: 'body', type: 'string' },
        { name: 'author', type: 'belongsTo', interface: 'createdBy', target: 'users', foreignKey: 'createdById' },
      ],
    });
    db.collection({
      name: 'folders',
      fields: [{ name: 'notes', type: 'hasMany', target: 'notes', foreignKey: 'folderId' }],
    });
    await db.sync();
    const agent = await api.agent().login(actor);
    const response = await agent.resource('folders').create({
      values: { notes: [{ body: 'Note', author: { id: other.id, nickname: 'Ignored' } }] },
      updateAssociationValues: ['notes', 'notes.author'],
    });
    expect(response.status).toBe(200);
    const note = await notes.repository.findOne({ appends: ['author'] });
    expect(note.get('author').get('id')).toBe(actor.id);
    expect((await other.reload()).get('nickname')).toBe('Other');
  });

  it('protects audit fields on API updates while keeping regular user relations editable', async () => {
    const posts = db.collection({
      name: 'posts',
      createdBy: true,
      updatedBy: true,
      fields: [
        { type: 'string', name: 'title' },
        { type: 'belongsTo', name: 'reviewer', target: 'users' },
      ],
    });
    await db.sync();
    const users = db.getRepository('users');
    const creator = await users.create({ values: { nickname: 'Creator' } });
    const editor = await users.create({ values: { nickname: 'Editor' } });
    const post = await posts.repository.create({ context: { state: { currentUser: creator } } });
    const agent = await api.agent().login(editor);
    const response = await agent.resource('posts').update({
      filterByTk: post.id,
      values: {
        title: 'Revised',
        createdById: editor.id,
        updatedById: creator.id,
        createdBy: { id: editor.id },
        updatedBy: { id: creator.id, nickname: 'Ignored' },
        reviewer: { id: creator.id },
      },
      updateAssociationValues: ['createdBy', 'updatedBy'],
    });
    expect(response.status).toBe(200);
    await post.reload();
    expect(post.get()).toMatchObject({
      title: 'Revised',
      createdById: creator.id,
      updatedById: editor.id,
      reviewerId: creator.id,
    });
    expect((await creator.reload()).get('nickname')).toBe('Creator');
  });

  it('keeps the applicant when a workflow creates an approval with hooks disabled', async () => {
    const approvals = db.collection({
      name: 'approvals',
      createdBy: true,
      fields: [{ type: 'belongsTo', name: 'createdBy', target: 'users', foreignKey: 'createdById', interface: 'm2o' }],
    });
    await db.sync();
    const applicant = await db.getRepository('users').create({ values: { nickname: 'Applicant' } });
    const approval = await approvals.repository.create({
      values: { createdById: applicant.id },
      context: { state: { currentUser: applicant } },
      hooks: false,
    });
    await approval.reload();
    expect(approval.get('createdById')).toBe(applicant.id);
  });

  it('keeps server assignments with a current user and defaults omitted fields to the actor', async () => {
    const posts = db.collection({
      name: 'posts',
      createdBy: true,
      updatedBy: true,
      fields: [{ type: 'string', name: 'title' }],
    });
    await db.sync();
    const users = db.getRepository('users');
    const actor = await users.create({ values: { nickname: 'Actor' } });
    const author = await users.create({ values: { nickname: 'Author' } });
    const context = { state: { currentUser: actor } };
    const post = await posts.repository.create({
      values: { createdBy: { id: author.id, nickname: 'Ignored' }, title: 'Draft' },
      context,
    });
    await post.reload();
    expect(post.get()).toMatchObject({ createdById: author.id, updatedById: actor.id });
    expect((await author.reload()).get('nickname')).toBe('Author');

    await posts.repository.update({
      filterByTk: post.id,
      values: { updatedById: author.id, title: 'Published' },
      context,
      hooks: false,
    });
    await post.reload();
    expect(post.get('updatedById')).toBe(author.id);

    await posts.repository.update({
      filterByTk: post.id,
      values: { updatedBy: author.id, title: 'Revised' },
      context,
    });
    await post.reload();
    expect(post.get('updatedById')).toBe(author.id);

    await posts.repository.update({ filterByTk: post.id, values: { title: 'Archived' }, context });
    await post.reload();
    expect(post.get()).toMatchObject({ createdById: author.id, updatedById: actor.id });
  });

  it('allows a background job without an actor to backfill audit IDs and retain them on later edits', async () => {
    const posts = db.collection({
      name: 'posts',
      createdBy: true,
      updatedBy: true,
      fields: [{ type: 'string', name: 'title' }],
    });
    await db.sync();
    const users = db.getRepository('users');
    const creator = await users.create({ values: { nickname: 'Creator' } });
    const editor = await users.create({ values: { nickname: 'Editor' } });
    const post = await posts.repository.create({ values: { title: 'Imported' } });
    await posts.repository.update({
      filterByTk: post.id,
      values: { createdById: creator.id, updatedById: editor.id },
    });
    await posts.repository.update({ filterByTk: post.id, values: { title: 'Indexed' } });
    await post.reload();
    expect(post.get()).toMatchObject({ title: 'Indexed', createdById: creator.id, updatedById: editor.id });
  });

  describe('collection definition', () => {
    it('case 1', async () => {
      const Post = db.collection({
        name: 'posts',
        createdBy: true,
        updatedBy: true,
      });
      expect(Post.hasField('createdBy')).toBeTruthy();
      expect(Post.hasField('updatedBy')).toBeTruthy();
    });

    it('case 2', async () => {
      const Post = db.collection({
        name: 'posts',
        createdBy: true,
        updatedBy: true,
      });
      await db.sync();
      const currentUser = await db.getCollection('users').model.create();
      await Post.repository.create({
        context: {
          state: {
            currentUser,
          },
        },
      });
      const p2 = await Post.repository.findOne({
        appends: ['createdBy', 'updatedBy'],
      });

      const data = p2.toJSON();
      expect(data.createdBy.id).toBe(currentUser.id);
      expect(data.updatedBy.id).toBe(currentUser.id);
    });

    it('case 3', async () => {
      const Post = db.collection({
        name: 'posts',
        createdBy: true,
        updatedBy: true,
      });
      await db.sync();
      const user1 = await db.getCollection('users').model.create();
      const user2 = await db.getCollection('users').model.create();
      const p1 = await Post.repository.create({
        context: {
          state: {
            currentUser: user1,
          },
        },
      });
      await Post.repository.update({
        values: {},
        filterByTk: p1.id,
        context: {
          state: {
            currentUser: user2,
          },
        },
      });
      const p2 = await Post.repository.findOne({
        appends: ['createdBy', 'updatedBy'],
      });
      const data = p2.toJSON();
      expect(data.createdBy.id).toBe(user1.get('id'));
      expect(data.updatedBy.id).toBe(user2.get('id'));
    });
  });
});
