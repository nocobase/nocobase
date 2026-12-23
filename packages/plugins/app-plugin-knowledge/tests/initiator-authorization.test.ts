import { afterEach, describe, expect, it } from 'vitest';
import {
  createKnowledgeHarness,
  ADMIN,
  READER,
  type KnowledgeHarness,
} from './harness.js';

const space = { scope: 'project', scopeId: 'p1' } as const;
let h: KnowledgeHarness;
afterEach(async () => {
  await h?.close();
});

describe('actor authorization policy', () => {
  for (const policy of [undefined, 'initiator'] as const) {
    it(`uses ${policy ?? 'the default actor intersection'} for space and custom document ACLs`, async () => {
      h = await createKnowledgeHarness({ actorAuthorization: policy });
      h.projects.set('p1', { id: 'p1', name: 'Project', leadUserId: 'lead' });
      h.levels.set('admin', ADMIN);
      h.levels.set('member', READER);
      const lead = h.user('lead');
      const doc = await h.knowledge.docs.create(lead, {
        ...space,
        title: 'Restricted',
        content: 'Original',
      });
      await h.knowledge.permissions.replace(lead, doc.id, {
        mode: 'custom',
        entries: [{ subject: { type: 'user', id: 'member' }, level: 'edit' }],
      });
      const reader = h.agent('member', 'a1', 'run1');
      const leadAgent = h.agent('lead', 'a1', 'run2');
      if (!policy) {
        await expect(
          h.knowledge.docs.update(reader, doc.id, {
            content: 'Denied',
            expectedVersion: 1,
          }),
        ).rejects.toBeTruthy();
        await expect(
          h.knowledge.docs.create(leadAgent, { ...space, title: 'Denied' }),
        ).rejects.toBeTruthy();
        return;
      }
      // The initiator supplies ACL subjects, but edit and manage are kept from an actor nobody gave them to.
      expect((await h.knowledge.docs.get(reader, doc.id)).access).toMatchObject(
        { read: true, propose: true, edit: false, manage: false },
      );
      await expect(
        h.knowledge.docs.update(reader, doc.id, {
          content: 'Denied',
          expectedVersion: 1,
        }),
      ).rejects.toBeTruthy();
      await expect(
        h.knowledge.docs.create(leadAgent, { ...space, title: 'Denied' }),
      ).rejects.toBeTruthy();
      const made = await h.knowledge.docs.create(lead, {
        ...space,
        title: 'By owner',
        content: 'Body',
      });
      // Online agents keep the default ceiling even when the host enables run initiator authorization.
      const online = {
        userId: 'lead',
        actor: { kind: 'online-agent', id: 'online' },
      };
      await expect(
        h.knowledge.docs.create(online, { ...space, title: 'Denied' }),
      ).rejects.toBeTruthy();
      await expect(
        h.knowledge.docs.archive(online, made.id),
      ).rejects.toBeTruthy();
      // Archived documents remain hidden to every actor, including run initiators.
      await h.knowledge.docs.archive(lead, made.id);
      await expect(
        h.knowledge.docs.get(leadAgent, made.id),
      ).rejects.toMatchObject({ code: 'DOC_NOT_FOUND' });
      await expect(
        h.knowledge.permissions.effective(leadAgent, made.id),
      ).rejects.toMatchObject({ code: 'DOC_NOT_FOUND' });
      expect(
        (
          await h.knowledge.docs.tree(leadAgent, space, { archived: true })
        ).spaces.flatMap((entry) => entry.docs),
      ).not.toEqual(
        expect.arrayContaining([expect.objectContaining({ id: made.id })]),
      );
      // Managing the space as a person does not delegate permission changes.
      await expect(
        h.knowledge.permissions.replace(leadAgent, doc.id, {
          mode: 'inherit',
          entries: [],
        }),
      ).rejects.toBeTruthy();
    });
  }

  it('edits and manages where the actor was explicitly given it and the person may', async () => {
    h = await createKnowledgeHarness();
    h.projects.set('p1', {
      id: 'p1',
      name: 'Led',
      leadUserId: 'admin',
      seenBy: ['admin'],
    });
    h.projects.set('p2', { id: 'p2', name: 'Unrelated', leadUserId: 'other' });
    h.levels.set('admin', ADMIN);
    h.levels.set('member', READER);
    const admin = h.user('admin');
    const other = { scope: 'project', scopeId: 'p2' } as const;
    const given = (
      userId: string,
      action: 'edit' | 'manage',
      related = false,
    ) => ({
      userId,
      actor: { kind: 'agent', id: 'a1', granted: [{ action, related }] },
    });
    const doc = await h.knowledge.docs.create(admin, {
      ...space,
      title: 'Handbook',
      content: 'Original',
    });
    const outside = await h.knowledge.docs.create(admin, {
      ...other,
      title: 'Outside',
      content: 'Original',
    });

    const editor = given('admin', 'edit');
    const edited = await h.knowledge.docs.update(editor, doc.id, {
      content: 'Changed',
      expectedVersion: 1,
    });
    expect(edited.access).toMatchObject({ edit: true, manage: false });
    await expect(
      h.knowledge.permissions.get(editor, doc.id),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
    // It restores what it archived; an actor that only proposes never sees it.
    await h.knowledge.docs.archive(editor, doc.id);
    await expect(
      h.knowledge.docs.get(h.agent('admin', 'a1'), doc.id),
    ).rejects.toMatchObject({ code: 'DOC_NOT_FOUND' });
    await h.knowledge.docs.restore(editor, doc.id);

    // Only in the related spaces.
    const related = given('admin', 'edit', true);
    expect((await h.knowledge.docs.get(related, doc.id)).access.edit).toBe(
      true,
    );
    expect((await h.knowledge.docs.get(related, outside.id)).access.edit).toBe(
      false,
    );

    // Never past the person.
    h.projects.get('p1')!.seenBy?.push('member');
    expect(
      (await h.knowledge.docs.get(given('member', 'manage'), doc.id)).access,
    ).toMatchObject({ edit: false, manage: false });

    const manager = given('admin', 'manage');
    await h.knowledge.permissions.replace(manager, doc.id, {
      mode: 'custom',
      entries: [{ subject: { type: 'user', id: 'member' }, level: 'read' }],
    });
    expect((await h.knowledge.docs.get(manager, doc.id)).access.manage).toBe(
      true,
    );
    await h.knowledge.chunking.set(manager, space, {
      headingDepth: 2,
      target: 1000,
      max: 2000,
    });
    await expect(
      h.knowledge.chunking.set(editor, space, null),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });
});
