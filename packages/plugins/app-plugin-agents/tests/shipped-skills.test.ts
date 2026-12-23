import { chmod, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SKILL_FILE_MAX_BYTES } from '../shared/skills.js';
import { shippedRepo } from '../server/core/skills/shipped.js';
import type { ShippedSkillsDeclaration } from '../server/tokens.js';
import { createHarness, skillMd, type Harness } from './harness.js';

const ADMIN = ['agents.skills/manage', 'agents.skills/read'];
const ACME = { id: 'acme', name: 'Acme' };

// What the `nocobase` CLI sets in the process a command runs in.
const CLI_APPLICATION = Symbol.for('@nocobase/app-cli.application');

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

/** Writes a release's `ai/skills`. */
async function release(
  version: string,
  skills: Readonly<Record<string, string>>,
): Promise<void> {
  const directory = path.join(root, version);
  await mkdir(directory, { recursive: true });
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
}

/** Declares a release's skills, as an application does on start. */
async function declare(
  version: string,
  options: Partial<ShippedSkillsDeclaration> = {},
) {
  const results = await h.services.skills.declareShipped({
    app: ACME,
    version,
    directory: path.join(root, version),
    ...options,
  });
  return Object.fromEntries(results.map((item) => [item.name, item.outcome]));
}

async function start(
  version: string,
  skills: Readonly<Record<string, string>>,
  options: Partial<ShippedSkillsDeclaration> = {},
) {
  await release(version, skills);
  return declare(version, options);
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
      shipped: { app: ACME, version: '1.0.0', modified: false, update: null },
    });
    const conn = h.services.tx.read();
    const before = await shippedRepo(conn).findMany({});
    h.clock.advance(60_000);
    expect(await declare('1.0.0')).toEqual({ leads: 'unchanged' });
    expect(await shippedRepo(conn).findMany({})).toEqual(before);
    // A later release that ships the same content makes no version of it.
    expect(await start('1.0.1', { leads: 'One' })).toEqual({
      leads: 'unchanged',
    });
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
      { name: 'Acme', version: '1.1.0' },
      { name: 'Acme', version: '1.0.0' },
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

  it('leaves a skill already there under the same name, whoever created it', async () => {
    const content = skillMd('leads', 'Someone else’s.');
    for (const creator of ['alice', null]) {
      const { id } = await h.services.skills.create(creator, { content });
      expect(await start('1.0.0', { leads: 'One' })).toEqual({
        leads: 'nameTaken',
      });
      expect(await find('leads')).toMatchObject({ version: 1, shipped: null });
      await h.services.skills.remove(id);
    }
  });

  it('changes nothing for an older release or a CLI command', async () => {
    const old = { same: 'One', edited: 'One', dropped: 'One' };
    await start('1.0.0', old);
    await edit('edited');
    await start(
      '1.10.0',
      { same: 'Two', edited: 'Two' },
      { retired: ['dropped'] },
    );
    const state = async () => ({
      skills: await h.services.skills.list(),
      records: await shippedRepo(h.services.tx.read()).findMany({}),
    });
    const before = await state();
    const skipped = { same: 'skipped', edited: 'skipped', dropped: 'skipped' };
    expect(await declare('1.0.0')).toEqual(skipped);
    // A pre-release comes before its release.
    expect(await start('1.10.0-beta.2', old)).toEqual(skipped);
    vi.stubGlobal(CLI_APPLICATION, {});
    expect(await start('2.0.0', old)).toEqual(skipped);
    vi.unstubAllGlobals();
    expect(await state()).toEqual(before);
    expect(await find('edited')).toMatchObject({
      shipped: { update: { version: '1.10.0' } },
    });
  });

  it('ends at the newer release when two start together', async () => {
    await start('1.0.0', { leads: 'One', deals: 'One' });
    await edit('deals');
    await release('1.1.0', { leads: 'Two', deals: 'Two' });
    await release('1.2.0', { leads: 'Three', deals: 'Three' });
    await Promise.all([declare('1.2.0'), declare('1.1.0')]);
    expect(await find('leads')).toMatchObject({
      shipped: { version: '1.2.0', modified: false, update: null },
    });
    expect(await find('deals')).toMatchObject({
      shipped: { update: { version: '1.2.0' } },
    });
  });

  it('ships a retired skill again, unless its name is taken', async () => {
    const both = { again: 'One', kept: 'One' };
    await start('1.0.0', both);
    await edit('kept');
    const retired = { retired: ['again', 'kept'] };
    expect(await start('1.1.0', {}, retired)).toEqual({
      again: 'retired',
      kept: 'kept',
    });
    expect(await start('1.2.0', both)).toEqual({
      again: 'installed',
      kept: 'nameTaken',
    });
    expect(await find('kept')).toMatchObject({ version: 2, shipped: null });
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

  it.each<[string, Partial<ShippedSkillsDeclaration>]>([
    ['an empty application id', { app: { id: ' ', name: 'Acme' } }],
    ['a long application name', { app: { id: 'acme', name: 'A'.repeat(201) } }],
    ['a version that has no order', { version: 'latest' }],
    ['a long version', { version: `1.0.0-${'a'.repeat(64)}` }],
    ['a skill both shipped and retired', { retired: ['old', 'leads'] }],
  ])('refuses %s before writing anything', async (_, options) => {
    await start('1.0.0', { old: 'One' });
    const before = await h.services.skills.list();
    await expect(
      start('1.1.0', { leads: 'One' }, { retired: ['old'], ...options }),
    ).rejects.toMatchObject({ code: 'INVALID_REQUEST' });
    expect(await h.services.skills.list()).toEqual(before);
  });

  it('refuses files a skill cannot hold before writing anything', async () => {
    await release('1.0.0', { a: 'One', leads: 'One' });
    await writeFile(
      path.join(root, '1.0.0/leads/large.bin'),
      new Uint8Array(SKILL_FILE_MAX_BYTES + 1),
    );
    await expect(declare('1.0.0')).rejects.toMatchObject({
      details: { reason: 'tooLarge', path: 'large.bin' },
    });
    expect(await h.services.skills.list()).toEqual([]);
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
        app: ACME,
        version: '1.0.0',
        directory: path.join(root, '1.0.0'),
      }),
    ).rejects.toMatchObject({ details: { reason: 'mismatch' } });
    expect(await h.services.skills.list()).toEqual([]);
  });

  it('installs once when two instances start together', async () => {
    await release('1.0.0', { leads: 'One' });
    const outcomes = await Promise.all([declare('1.0.0'), declare('1.0.0')]);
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

  it('keeps no content of a deleted skill', async () => {
    await start('1.0.0', { leads: 'One' });
    await h.services.skills.remove((await find('leads'))!.id);
    const record = () =>
      shippedRepo(h.services.tx.read()).findOne({ filter: { name: 'leads' } });
    const empty = { latestContent: null, latestManifest: null };
    expect(await record()).toMatchObject(empty);
    expect(await start('1.1.0', { leads: 'Two' })).toEqual({
      leads: 'deleted',
    });
    expect(await record()).toMatchObject(empty);
    h.clock.advance(10 * 86_400_000);
    expect(await h.services.skills.collectGarbage(1000)).toBe(2);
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
      app: ACME,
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

  it('is refused with 400 while another skill has the shipped name', async () => {
    await edit('leads', 'my-leads');
    await h.services.skills.create('alice', {
      content: skillMd('leads', 'Hers.'),
    });
    const refused = await call('POST', 'applyShippedUpdate', {
      hash,
      expectedRevision: 3,
    });
    expect(refused.status).toBe(400);
    expect(refused.body.error.metadata.problems).toEqual([
      expect.objectContaining({ field: 'name', reason: 'taken' }),
    ]);
    expect(await find('my-leads')).toMatchObject({ version: 3 });
  });

  it('is still offered, as an automatic update, once the shipped version is restored', async () => {
    await h.services.skills.restore(id, 1, 'alice', 2);
    expect((await h.services.skills.list([id]))[0]?.shipped).toMatchObject({
      modified: false,
      update: { version: '1.1.0' },
    });
    expect(await declare('1.1.0')).toEqual({ leads: 'updated' });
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
