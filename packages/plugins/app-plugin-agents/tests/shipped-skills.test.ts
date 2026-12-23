import { chmod, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { shippedRepo } from '../server/core/skills/shipped.js';
import type { ShippedSkillsDeclaration } from '../server/tokens.js';
import { createHarness, skillMd, type Harness } from './harness.js';

const ADMIN = ['agents.skills/manage', 'agents.skills/read'];
const CRM = { id: 'crm', name: 'NocoCRM' };

let h: Harness;
let root: string;
beforeEach(async () => {
  h = await createHarness();
  root = await mkdtemp(path.join(tmpdir(), 'shipped-skills-'));
});
afterEach(async () => {
  await h.close();
  await rm(root, { recursive: true, force: true });
});

/** Writes a release's `ai/skills` and declares it, as an application does on start. */
async function start(
  version: string,
  skills: Readonly<Record<string, string>>,
  options: Partial<ShippedSkillsDeclaration> = {},
) {
  const directory = path.join(root, version);
  for (const [name, body] of Object.entries(skills)) {
    await mkdir(path.join(directory, name, 'scripts'), { recursive: true });
    await writeFile(
      path.join(directory, name, 'SKILL.md'),
      skillMd(name, 'When to use it.', body),
    );
    const script = path.join(directory, name, 'scripts/check.sh');
    await writeFile(script, `echo ${body}\n`);
    await chmod(script, 0o755);
  }
  const results = await h.services.skills.declareShipped({
    app: CRM,
    version,
    directory,
    ...options,
  });
  return Object.fromEntries(results.map((item) => [item.name, item.outcome]));
}

const find = async (slug: string) =>
  (await h.services.skills.list()).find((skill) => skill.slug === slug);

async function edit(slug: string, name = slug, body = 'Mine.') {
  const skill = (await find(slug))!;
  return h.services.skills.save(skill.id, 'alice', {
    content: skillMd(name, 'When to use it.', body),
    files: [],
    expectedRevision: skill.version,
  });
}

describe('skills an application ships', () => {
  it('installs them with their files and source, and writes nothing on the next start', async () => {
    expect(await start('1.0.0', { leads: 'One' })).toEqual({
      leads: 'installed',
    });
    const skill = (await find('leads'))!;
    expect(skill).toMatchObject({
      version: 1,
      createdById: null,
      scripts: ['scripts/check.sh'],
      shipped: { app: CRM, version: '1.0.0', modified: false, update: null },
    });
    const conn = h.services.tx.read();
    const before = await shippedRepo(conn).findMany({});
    h.clock.advance(60_000);
    expect(await start('1.0.1', { leads: 'One' })).toEqual({
      leads: 'unchanged',
    });
    expect(await shippedRepo(conn).findMany({})).toEqual(before);
    expect(await h.services.skills.versions(skill.id)).toHaveLength(1);
  });

  it('updates an unchanged skill with the application and says so in its history', async () => {
    await start('1.0.0', { leads: 'One' });
    expect(await start('1.1.0', { leads: 'Two', deals: 'New' })).toEqual({
      leads: 'updated',
      deals: 'installed',
    });
    const skill = (await find('leads'))!;
    expect(skill).toMatchObject({
      version: 2,
      shipped: { version: '1.1.0', modified: false, update: null },
    });
    expect((await h.services.skills.get(skill.id)).content).toContain('Two');
    expect(
      (await h.services.skills.versions(skill.id)).map(({ app }) => app),
    ).toEqual([
      { name: 'NocoCRM', version: '1.1.0' },
      { name: 'NocoCRM', version: '1.0.0' },
    ]);
  });

  it('leaves changed, renamed and deleted skills alone on every later start', async () => {
    const release = (body: string) => ({
      edited: body,
      moved: body,
      gone: body,
    });
    await start('1.0.0', release('One'));
    await edit('edited');
    await edit('moved', 'my-moved', 'One');
    await h.services.skills.remove((await find('gone'))!.id);
    for (const version of ['1.1.0', '1.2.0'])
      expect(await start(version, release(version))).toEqual({
        edited: 'kept',
        moved: 'kept',
        gone: 'deleted',
      });
    expect(
      (await h.services.skills.list()).map(({ slug, version, shipped }) => ({
        slug,
        version,
        update: shipped?.update?.version,
      })),
    ).toEqual([
      { slug: 'edited', version: 2, update: '1.2.0' },
      { slug: 'my-moved', version: 2, update: '1.2.0' },
    ]);
  });

  it('updates again once the shipped content is restored', async () => {
    await start('1.0.0', { leads: 'One' });
    const { id } = await edit('leads');
    await h.services.skills.restore(id, 1, 'alice', 2);
    expect(await start('1.1.0', { leads: 'Two' })).toEqual({
      leads: 'updated',
    });
  });

  it('leaves a skill a person created under the same name', async () => {
    await h.services.skills.create('alice', {
      content: skillMd('leads', 'Hers.'),
    });
    expect(await start('1.0.0', { leads: 'One' })).toEqual({
      leads: 'nameTaken',
    });
    expect(await find('leads')).toMatchObject({ version: 1, shipped: null });
  });

  it('takes over skills the application added itself, with what people did to them', async () => {
    const add = async (name: string) =>
      (
        await h.services.skills.create(null, {
          content: skillMd(name, 'When to use it.', 'Old'),
        })
      ).id;
    const previousIds = {
      untouched: await add('untouched'),
      edited: await add('edited'),
      moved: await add('moved'),
      gone: await add('gone'),
      replaced: await add('replaced'),
      'replaced-edited': await add('replaced-edited'),
    };
    await edit('edited');
    await edit('replaced-edited');
    await edit('moved', 'my-moved', 'Old');
    await h.services.skills.remove(previousIds.gone);
    const release = {
      untouched: 'New',
      edited: 'New',
      moved: 'New',
      gone: 'New',
    };
    const options = { previousIds, retired: ['replaced', 'replaced-edited'] };
    expect(await start('2.0.0', release, options)).toEqual({
      untouched: 'updated',
      edited: 'kept',
      moved: 'kept',
      gone: 'deleted',
      replaced: 'retired',
      'replaced-edited': 'kept',
    });
    expect(await find('replaced')).toBeUndefined();
    expect(await find('replaced-edited')).toMatchObject({ shipped: null });
    expect(await find('edited')).toMatchObject({
      shipped: { version: null, modified: true, update: { version: '2.0.0' } },
    });
    expect(await start('2.0.0', release, options)).toMatchObject({
      untouched: 'unchanged',
      gone: 'deleted',
    });
  });

  it('refuses an unusable directory before writing anything', async () => {
    await expect(
      start('1.0.0', { leads: 'One' }, { names: ['leads', 'missing'] }),
    ).rejects.toThrow('missing');
    await writeFile(
      path.join(root, '1.0.0/leads/SKILL.md'),
      skillMd('other', 'Another name.'),
    );
    await expect(
      h.services.skills.declareShipped({
        app: CRM,
        version: '1.0.0',
        directory: path.join(root, '1.0.0'),
      }),
    ).rejects.toMatchObject({ details: { reason: 'mismatch' } });
    expect(await h.services.skills.list()).toEqual([]);
  });

  it('installs once when two instances start together', async () => {
    await mkdir(path.join(root, '1.0.0'));
    const outcomes = await Promise.all([
      start('1.0.0', { leads: 'One' }),
      start('1.0.0', { leads: 'One' }),
    ]);
    expect(outcomes.map(({ leads }) => leads).sort()).toEqual([
      'installed',
      'unchanged',
    ]);
    expect(await h.services.skills.list()).toHaveLength(1);
  });

  it('keeps the offered files from being collected', async () => {
    await start('1.0.0', { leads: 'One' });
    const { id } = await edit('leads');
    await start('1.1.0', { leads: 'Two' });
    h.clock.advance(10 * 86_400_000);
    await h.services.skills.collectGarbage(1000);
    expect((await h.services.skills.shippedUpdate(id)).files).toEqual([
      expect.objectContaining({ content: 'echo Two\n', executable: true }),
    ]);
  });
});

describe('the newer version offered for a changed skill', () => {
  let id: string;
  let hash: string;
  beforeEach(async () => {
    await start('1.0.0', { leads: 'One' });
    id = (await edit('leads')).id;
    await start('1.1.0', { leads: 'Two' });
    hash = (await find('leads'))!.shipped!.update!.hash;
  });
  const call = (method: string, verb: string, body?: unknown, can = ADMIN) =>
    h.request(method, `/agents/skills/${id}/${verb}`, {
      user: 'bob',
      can,
      ...(body ? { body } : {}),
    });

  it('is compared, then taken as a new version that follows the application again', async () => {
    const offered = await call('GET', 'shippedUpdate');
    expect(offered.body.data).toMatchObject({
      app: CRM,
      version: '1.1.0',
      hash,
      name: 'leads',
      content: expect.stringContaining('Two'),
    });
    const applied = await call('POST', 'applyShippedUpdate', {
      hash,
      expectedRevision: 2,
    });
    expect(applied.body.data).toMatchObject({
      version: 3,
      updatedById: 'bob',
      shipped: { version: '1.1.0', modified: false, update: null },
    });
    expect((await call('GET', 'shippedUpdate')).status).toBe(404);
    expect(await start('1.2.0', { leads: 'Three' })).toEqual({
      leads: 'updated',
    });
  });

  it('stops being offered once dismissed, until the application ships another', async () => {
    const kept = await call('POST', 'dismissShippedUpdate', { hash });
    expect(kept.body.data).toMatchObject({
      version: 2,
      shipped: { modified: true, update: null },
    });
    await start('1.1.0', { leads: 'Two' });
    expect((await find('leads'))?.shipped?.update).toBeNull();
    await start('1.2.0', { leads: 'Three' });
    expect((await find('leads'))?.shipped?.update?.version).toBe('1.2.0');
  });

  it('is refused when the skill or the offer moved on, and without permission to edit', async () => {
    const apply = (body: unknown, can?: string[]) =>
      call('POST', 'applyShippedUpdate', body, can);
    expect((await apply({ hash, expectedRevision: 1 })).status).toBe(409);
    const readOnly = ['agents.skills/read'];
    expect((await apply({ hash, expectedRevision: 2 }, readOnly)).status).toBe(
      403,
    );
    expect(
      (await call('POST', 'dismissShippedUpdate', { hash }, readOnly)).status,
    ).toBe(403);
    await start('1.2.0', { leads: 'Three' });
    expect((await apply({ hash, expectedRevision: 2 })).status).toBe(409);
    expect((await find('leads'))?.version).toBe(2);
  });
});
