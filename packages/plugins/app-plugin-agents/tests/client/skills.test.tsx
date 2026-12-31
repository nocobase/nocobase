import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { SkillInput, SkillSave, SkillView } from '../../shared/skills.js';
import { SkillSettingsContext } from '../../client/lib/skill-settings-context.js';
import {
  draftOf,
  entryProblem,
  removeEntry,
  renameEntry,
  treeOf,
} from '../../client/pages/skills/workbench/model.js';
import {
  api,
  callsTo,
  clientMocks,
  FakeApiError,
  granted,
  resetApi,
} from './fake-client.js';
import { skill, skillDetail } from './fixtures.js';
import { renderPage, renderRoute } from './render.js';

vi.mock('@nocobase/app-client', () => clientMocks.appClient());
vi.mock('@nocobase/i18n/client', () => clientMocks.i18n());
vi.mock('@nocobase/app-plugin-authorization/client', () =>
  clientMocks.authorization(),
);

const { SkillsPage } = await import('../../client/pages/skills/index.js');
const { SkillDetailPage } =
  await import('../../client/pages/skills/detail/index.js');
const { NewSkillPage } = await import('../../client/pages/skills/new.js');

const AT = '2026-10-01T08:00:00.000Z';
const CONTENT =
  '---\nname: pr-etiquette\ndescription: When to use it\n---\n# Pull requests\n\nKeep them small.';

describe('skill workbench model', () => {
  const draft = draftOf({
    content: CONTENT,
    files: [
      {
        path: 'scripts/check.sh',
        hash: 'b'.repeat(64),
        size: 7,
        executable: false,
        content: 'echo ok',
      },
      {
        path: 'notes.md',
        hash: 'c'.repeat(64),
        size: 1,
        executable: false,
        content: 'n',
      },
    ],
  });

  it('builds the tree with folders first and checks names against what is there', () => {
    expect(
      treeOf(draft).map((node) => [node.kind, node.path, node.children.length]),
    ).toEqual([
      ['folder', 'scripts', 1],
      ['file', 'notes.md', 0],
    ]);
    expect(entryProblem(draft, '', 'notes.md', 'file')).toBe('taken');
    expect(entryProblem(draft, '', 'scripts', 'file')).toBe('taken');
    expect(entryProblem(draft, '', 'SKILL.md', 'file')).toBe('reserved');
    expect(entryProblem(draft, 'scripts', 'a/b', 'file')).toBe('invalid');
    expect(entryProblem(draft, 'scripts', ' ', 'file')).toBe('required');
    expect(entryProblem(draft, 'references', 'guide.md', 'file')).toBeNull();
    // Renaming an entry to its own name is no change.
    expect(entryProblem(draft, '', 'notes.md', 'file', 'notes.md')).toBeNull();
  });

  it('renames and removes a folder with everything in it', () => {
    const renamed = renameEntry(draft, 'scripts', 'bin');
    expect(renamed.files.map((file) => file.path)).toEqual([
      'bin/check.sh',
      'notes.md',
    ]);
    expect(removeEntry(renamed, 'bin').files.map((file) => file.path)).toEqual([
      'notes.md',
    ]);
  });
});

/** An application's settings for a skill, naming what it was given. */
function ShownSettings({
  skillId,
  skill,
}: {
  readonly skillId: string;
  readonly skill: { readonly name: string };
}) {
  return <p>{`settings ${skillId} ${skill.name}`}</p>;
}

describe('skill pages', () => {
  let current: SkillView;
  beforeEach(() => {
    current = skillDetail('s1', {
      name: 'pr-etiquette',
      slug: 'pr-etiquette',
      version: 2,
      scriptCount: 1,
      scripts: ['scripts/check.sh'],
      compatibility: 'Needs git',
      content: CONTENT,
      files: [
        {
          path: 'logo.png',
          hash: 'a'.repeat(64),
          size: 2048,
          executable: false,
          content: null,
        },
        {
          path: 'scripts/check.sh',
          hash: 'b'.repeat(64),
          size: 7,
          executable: false,
          content: 'echo ok',
        },
      ],
      attachments: [
        { scope: 'global', scopeId: 'default', name: null },
        {
          scope: 'project',
          scopeId: 'p1',
          name: 'Visible project',
          href: '/projects/p1/settings',
        },
        { scope: 'workdir', scopeId: 'w1', name: 'Backend directory' },
        { scope: 'project', scopeId: 'hidden', name: null },
      ],
    });
    resetApi(
      {
        'agents/skills': () => [
          skill('s1', {
            name: 'pr-etiquette',
            version: 2,
            fileCount: 2,
            scriptCount: 1,
            scripts: ['scripts/check.sh'],
            compatibility: 'Needs git',
          }),
        ],
        'agents/skills/s1': () => current,
        'settings/agents/skillAttachments/global/default': () => ({
          skillIds: ['other'],
        }),
        'agents/skills/s1/versions': () => [
          {
            version: 2,
            name: 'pr-etiquette',
            description: 'When to use it',
            note: 'Shorter',
            createdById: 'u1',
            createdByName: 'Alice',
            createdAt: AT,
          },
          {
            version: 1,
            name: 'pr-etiquette',
            description: 'When to use it',
            note: null,
            createdById: 'u1',
            createdByName: 'Alice',
            createdAt: AT,
          },
        ],
        'agents/skills/s1/versions/1': () => ({
          version: 1,
          name: 'pr-etiquette',
          description: 'When to use it',
          note: null,
          createdById: 'u1',
          createdByName: 'Alice',
          createdAt: AT,
          content: CONTENT.replace('small', 'tiny'),
          files: [],
        }),
        'PATCH agents/skills/s1': (request) => {
          const save = request.json as SkillSave;
          current = { ...current, ...save, version: 3 };
          return current;
        },
        'POST agents/skills/uploads': () => ({
          id: 'd'.repeat(64),
          size: 5,
          text: true,
        }),
        'POST agents/skills/s1/versions/1/restore': () => ({
          ...current,
          version: 3,
        }),
      },
      ['agents.skills/read', 'agents.skills/manage'],
    );
  });

  it('keeps the create actions in the header while there is no skill, and withholds them while the list is unknown', async () => {
    let fail = true;
    api.routes['agents/skills'] = () => {
      if (fail) throw new FakeApiError(503);
      return [];
    };
    renderPage(<SkillsPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'skills.loadFailed',
    );
    expect(screen.queryByRole('button', { name: 'skills.new' })).toBeNull();
    fail = false;
    await userEvent.click(screen.getByRole('button', { name: 'list.retry' }));
    expect(await screen.findByText('skills.emptyTitle')).toBeInTheDocument();
    expect(screen.queryByTestId('skills-search')).toBeNull();
    const create = screen.getAllByRole('button', { name: 'skills.new' });
    expect(create).toHaveLength(1);
    expect(create[0]!.closest('[data-slot="list-placeholder"]')).toBeNull();
  });

  it('offers to clear a search that matches no skill', async () => {
    renderPage(<SkillsPage />);
    await screen.findByTestId('skill-s1');
    await userEvent.type(screen.getByTestId('skills-search'), 'nothing');
    expect(await screen.findByText('skills.noMatch')).toBeVisible();
    expect(screen.queryByText('skills.emptyTitle')).toBeNull();
    await userEvent.click(
      screen.getByRole('button', { name: 'list.clearFilters' }),
    );
    expect(await screen.findByTestId('skill-s1')).toBeInTheDocument();
  });

  it('lists skills with links, compatibility and version', async () => {
    renderPage(<SkillsPage />);
    const row = await screen.findByTestId('skill-s1');
    expect(
      within(row).getByRole('link', { name: 'pr-etiquette' }),
    ).toHaveAttribute('href', '/s1');
    expect(within(row).getByText('v2')).toBeInTheDocument();
    expect(within(row).queryByText('skills.scriptsNote')).toBeNull();
    expect(
      within(row).getByText('skills.compatibility(value=Needs git)'),
    ).toBeInTheDocument();
  });

  describe('a skill the application ships', () => {
    const hash = 'e'.repeat(64);
    const shipped = {
      app: { id: 'acme', name: 'Acme' },
      version: '1.0.0',
      modified: true,
      update: { version: '1.1.0', hash },
    };
    beforeEach(() => {
      current = { ...current, shipped };
      api.routes['agents/skills'] = () => [current];
      api.routes['agents/skills/s1/shippedUpdate'] = () => ({
        app: shipped.app,
        version: '1.1.0',
        hash,
        name: 'pr-etiquette',
        description: 'When to use it',
        content: CONTENT.replace('small', 'tiny'),
        files: current.files,
      });
      const decided = (update: Partial<typeof shipped>) => () =>
        (current = {
          ...current,
          shipped: { ...shipped, update: null, ...update },
        });
      api.routes['POST agents/skills/s1/applyShippedUpdate'] = decided({
        version: '1.1.0',
        modified: false,
      });
      api.routes['POST agents/skills/s1/dismissShippedUpdate'] = decided({});
    });

    it('is tagged in the list, with its newer version', async () => {
      renderPage(<SkillsPage />);
      const row = await screen.findByTestId('skill-s1');
      expect(within(row).getByText('skills.shipped.tag')).toBeInTheDocument();
      expect(
        within(row).getByText('skills.shipped.available'),
      ).toBeInTheDocument();
    });

    it('is updated after comparing the two versions', async () => {
      renderRoute(<SkillDetailPage />, '/skills/:skillId', '/skills/s1');
      fireEvent.click(
        await screen.findByRole('button', { name: 'skills.shipped.compare' }),
      );
      const dialog = await screen.findByRole('dialog');
      expect(await within(dialog).findByText(/tiny/u)).toBeInTheDocument();
      fireEvent.click(
        within(dialog).getByRole('button', { name: /skills.shipped.update/u }),
      );
      await waitFor(() =>
        expect(screen.queryByTestId('skill-shipped-update')).toBeNull(),
      );
      expect(
        callsTo('POST', 'agents/skills/s1/applyShippedUpdate')[0]?.json,
      ).toEqual({ hash, expectedRevision: 2 });
    });

    it('is kept as it is, which withdraws the offer', async () => {
      renderRoute(<SkillDetailPage />, '/skills/:skillId', '/skills/s1');
      fireEvent.click(
        await screen.findByRole('button', { name: 'skills.shipped.keep' }),
      );
      await waitFor(() =>
        expect(screen.queryByTestId('skill-shipped-update')).toBeNull(),
      );
      expect(
        callsTo('POST', 'agents/skills/s1/dismissShippedUpdate')[0]?.json,
      ).toEqual({ hash });
    });

    it('says what to do when another skill has the name the update restores', async () => {
      api.routes['POST agents/skills/s1/applyShippedUpdate'] = () => {
        throw new FakeApiError(400, 'INVALID_REQUEST', {
          error: {
            metadata: {
              problems: [{ field: 'name', reason: 'taken', message: 'Taken.' }],
            },
          },
        });
      };
      renderRoute(<SkillDetailPage />, '/skills/:skillId', '/skills/s1');
      fireEvent.click(
        await screen.findByRole('button', { name: 'skills.shipped.compare' }),
      );
      const dialog = await screen.findByRole('dialog');
      await within(dialog).findByText(/tiny/u);
      fireEvent.click(
        within(dialog).getByRole('button', { name: /skills.shipped.update/u }),
      );
      expect(
        await within(dialog).findByText(
          'skills.shipped.nameTaken(name=pr-etiquette)',
        ),
      ).toBeInTheDocument();
    });

    it('titles and keeps what is being compared, when a release changed the offer meanwhile', async () => {
      const newer = 'f'.repeat(64);
      const offered = api.routes['agents/skills/s1/shippedUpdate'];
      api.routes['agents/skills/s1/shippedUpdate'] = (request) => ({
        ...(offered(request) as object),
        version: '1.2.0',
        hash: newer,
      });
      renderRoute(<SkillDetailPage />, '/skills/:skillId', '/skills/s1');
      fireEvent.click(
        await screen.findByRole('button', { name: 'skills.shipped.compare' }),
      );
      const dialog = await screen.findByRole('dialog', {
        name: /compareTitle.*1\.2\.0/u,
      });
      fireEvent.click(
        within(dialog).getByRole('button', { name: 'skills.shipped.keep' }),
      );
      await waitFor(() =>
        expect(
          callsTo('POST', 'agents/skills/s1/dismissShippedUpdate')[0]?.json,
        ).toEqual({ hash: newer }),
      );
    });

    it('offers no version to keep once the shipped one is restored', async () => {
      current = { ...current, shipped: { ...shipped, modified: false } };
      renderRoute(<SkillDetailPage />, '/skills/:skillId', '/skills/s1');
      const offer = await screen.findByTestId('skill-shipped-update');
      expect(offer).toHaveTextContent('skills.shipped.offerRestored');
      expect(
        within(offer).queryByRole('button', { name: 'skills.shipped.keep' }),
      ).toBeNull();
    });

    it('offers nothing to someone who may not edit it', async () => {
      current = { ...current, canEdit: false };
      renderRoute(<SkillDetailPage />, '/skills/:skillId', '/skills/s1');
      expect(await screen.findByText('skills.shipped.tag')).toBeInTheDocument();
      expect(screen.queryByTestId('skill-shipped-update')).toBeNull();
    });
  });

  it('shows a skill as a tree of files beside the one selected', async () => {
    renderRoute(<SkillDetailPage />, '/skills/:skillId', '/skills/s1');
    expect(await screen.findByText('Pull requests')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Visible project' }),
    ).toHaveAttribute('href', '/projects/p1/settings');
    expect(screen.getByText('Backend directory')).toBeInTheDocument();
    expect(screen.getByText('skills.unavailableTarget')).toBeInTheDocument();
    expect(screen.queryByText(/name: pr-etiquette/u)).toBeNull();
    expect(screen.queryByText('Coder')).not.toBeInTheDocument();
    expect(screen.queryByText('skills.mountedAgents')).not.toBeInTheDocument();
    expect(screen.queryByText('skills.scriptsNote')).toBeNull();
    const tree = screen.getByTestId('skill-tree');
    expect(within(tree).getByText('scripts')).toBeInTheDocument();
    expect(within(tree).getByText('check.sh')).toBeInTheDocument();
    // Only the `scripts` folder row carries the script mark, as an icon named "Script".
    expect(within(tree).queryByText('skills.scriptBadge')).toBeNull();
    expect(
      within(tree).getAllByTestId('skill-scripts-folder-icon'),
    ).toHaveLength(1);
    expect(
      within(tree).getByTestId('skill-scripts-folder-icon'),
    ).toHaveAccessibleName('skills.scriptBadge');
    // Read-only: no tree actions.
    expect(
      within(tree).queryByRole('button', { name: 'skills.tree.newFile' }),
    ).toBeNull();
    fireEvent.click(within(tree).getByText('check.sh'));
    expect(screen.getByText('echo ok')).toBeInTheDocument();
    // The open script's header keeps its badge.
    expect(screen.getByText('skills.scriptBadge')).toBeInTheDocument();
    fireEvent.click(within(tree).getByText('logo.png'));
    expect(
      screen.getByText('skills.binaryFile(size=2.0 KB)'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'skills.tree.download' }),
    ).toBeInTheDocument();
  });

  it('saves global membership immediately, preserves other skills and restores the switch on failure', async () => {
    let ids = ['other'];
    let fail = false;
    api.routes['settings/agents/skillAttachments/global/default'] = () => ({
      skillIds: ids,
    });
    api.routes['PUT settings/agents/skillAttachments/global/default'] = (
      request,
    ) => {
      if (fail) throw new FakeApiError(403);
      ids = [...(request.json as { skillIds: string[] }).skillIds];
      return { skillIds: ids };
    };
    const page = renderRoute(
      <SkillDetailPage />,
      '/skills/:skillId',
      '/skills/s1',
    );
    const toggle = await screen.findByRole('switch', {
      name: 'skills.globalMount',
    });
    expect(screen.queryByTestId('skill-editor')).toBeNull();
    await waitFor(() => expect(toggle).toBeEnabled());
    fireEvent.click(toggle);
    await waitFor(() => expect(toggle).toBeChecked());
    expect(ids).toEqual(['other', 's1']);
    expect(callsTo('agents/skills/s1', 'PATCH')).toHaveLength(0);
    page.unmount();
    renderRoute(<SkillDetailPage />, '/skills/:skillId', '/skills/s1');
    const reloaded = await screen.findByRole('switch', {
      name: 'skills.globalMount',
    });
    await waitFor(() => expect(reloaded).toBeChecked());
    fail = true;
    fireEvent.click(reloaded);
    await waitFor(() => expect(reloaded).toBeEnabled());
    expect(reloaded).toBeChecked();
    expect(ids).toEqual(['other', 's1']);
    fail = false;
    fireEvent.click(reloaded);
    await waitFor(() => expect(reloaded).not.toBeChecked());
    expect(ids).toEqual(['other']);
  });

  it('keeps mount controls available to managers when the skill has no mounts', async () => {
    current = { ...current, attachments: [] };
    renderRoute(<SkillDetailPage />, '/skills/:skillId', '/skills/s1');
    expect(await screen.findByText('skills.noAttachments')).toBeInTheDocument();
    expect(
      await screen.findByRole('switch', { name: 'skills.globalMount' }),
    ).toBeInTheDocument();
  });

  it('does not grant global settings to someone allowed to edit only their own skill', async () => {
    granted.delete('agents.skills/manage');
    granted.add('agents.agents/edit');
    renderRoute(<SkillDetailPage />, '/skills/:skillId', '/skills/s1');
    fireEvent.click(await screen.findByRole('button', { name: 'skills.edit' }));
    expect(screen.getByTestId('skill-editor')).toBeInTheDocument();
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    expect(
      callsTo('settings/agents/skillAttachments/global/default'),
    ).toHaveLength(0);
  });

  it('checks the front matter as it is typed, adds files from the tree and saves a new version', async () => {
    renderRoute(<SkillDetailPage />, '/skills/:skillId', '/skills/s1');
    fireEvent.click(await screen.findByRole('button', { name: 'skills.edit' }));
    expect(
      within(screen.getByTestId('skill-editor')).queryByRole('switch'),
    ).toBeNull();
    const save = () =>
      screen.getByRole('button', { name: 'skills.saveVersion' });

    fireEvent.change(screen.getByLabelText('skills.content'), {
      target: { value: '---\nname: PR Etiquette\n---\n# Pull requests' },
    });
    const problems = screen.getByTestId('skill-front-matter-problems');
    expect(
      within(problems).getByText(
        'skills.frontMatter.reasons.pattern(field=name)',
      ),
    ).toBeInTheDocument();
    expect(
      within(problems).getByText(
        'skills.frontMatter.reasons.required(field=description)',
      ),
    ).toBeInTheDocument();
    expect(save()).toBeDisabled();
    const content =
      '---\nname: pull-requests\ndescription: How we write PRs\ncompatibility: Needs git\n---\n# Pull requests\n\nKeep them very small.';
    fireEvent.change(screen.getByLabelText('skills.content'), {
      target: { value: content },
    });
    expect(screen.queryByTestId('skill-front-matter-problems')).toBeNull();

    // A new file, named against what is already there.
    const tree = screen.getByTestId('skill-tree');
    fireEvent.click(
      within(tree).getByRole('button', { name: 'skills.tree.newFile' }),
    );
    let dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('skills.entry.name'), {
      target: { value: 'logo.png' },
    });
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'common.create' }),
    );
    expect(
      within(dialog).getByText('skills.entry.problems.taken'),
    ).toBeInTheDocument();
    fireEvent.change(within(dialog).getByLabelText('skills.entry.name'), {
      target: { value: 'guide.md' },
    });
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'common.create' }),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    fireEvent.change(
      screen.getByLabelText('skills.fileContent(path=guide.md)'),
      { target: { value: '# Guide' } },
    );

    // A file dropped on a folder is uploaded into it.
    const folder = within(tree).getByText('scripts').closest('div')!;
    fireEvent.drop(folder, {
      dataTransfer: {
        types: ['Files'],
        files: [new File(['ls -l'], 'list.sh')],
      },
    });
    expect(await within(tree).findByText('list.sh')).toBeInTheDocument();
    expect(callsTo('POST', 'agents/skills/uploads')).toHaveLength(1);

    // Marking a file executable.
    fireEvent.click(within(tree).getByText('check.sh'));
    fireEvent.click(screen.getByRole('switch', { name: 'skills.executable' }));

    fireEvent.change(screen.getByLabelText('skills.note'), {
      target: { value: 'Tighter' },
    });
    await waitFor(() => expect(save()).toBeEnabled());
    fireEvent.click(save());
    await waitFor(() =>
      expect(callsTo('PATCH', 'agents/skills/s1')).toHaveLength(1),
    );
    expect(callsTo('PATCH', 'agents/skills/s1')[0]?.json).toEqual({
      content,
      files: [
        { path: 'logo.png', hash: 'a'.repeat(64) },
        { path: 'scripts/check.sh', content: 'echo ok', executable: true },
        { path: 'guide.md', content: '# Guide' },
        { path: 'scripts/list.sh', content: 'ls -l' },
      ],
      note: 'Tighter',
      expectedRevision: 2,
    });
    dialog = screen.queryByRole('dialog')!;
    expect(dialog).toBeNull();
  });

  it('lists what the server refuses in the front matter above the source', async () => {
    resetApi(
      {
        'agents/skills': () => [],
        'agents/skills/s1': () => current,
        'agents/skills/s1/versions': () => [],
        'PATCH agents/skills/s1': () => {
          throw new FakeApiError(400, 'INVALID_REQUEST', {
            error: {
              metadata: {
                problems: [
                  { field: 'name', reason: 'taken', message: 'Taken.' },
                ],
              },
            },
          });
        },
      },
      ['agents.skills/read', 'agents.skills/manage'],
    );
    renderRoute(<SkillDetailPage />, '/skills/:skillId', '/skills/s1');
    fireEvent.click(await screen.findByRole('button', { name: 'skills.edit' }));
    fireEvent.change(screen.getByLabelText('skills.content'), {
      target: { value: CONTENT.replace('pr-etiquette', 'deploy') },
    });
    fireEvent.click(screen.getByRole('button', { name: 'skills.saveVersion' }));
    expect(
      await screen.findByText('skills.frontMatter.reasons.taken(field=name)'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'skills.saveVersion' }),
    ).toBeDisabled();
    // Changing the name lets it be saved again.
    fireEvent.change(screen.getByLabelText('skills.content'), {
      target: { value: CONTENT.replace('pr-etiquette', 'deploy-2') },
    });
    expect(
      screen.queryByText('skills.frontMatter.reasons.taken(field=name)'),
    ).toBeNull();
  });

  it('keeps the draft when someone saved a version meanwhile, and loads the latest on request', async () => {
    resetApi(
      {
        'agents/skills': () => [],
        'agents/skills/s1': () => current,
        'agents/skills/s1/versions': () => [],
        'PATCH agents/skills/s1': () => {
          throw new FakeApiError(409, 'REVISION_CONFLICT');
        },
      },
      ['agents.skills/read'],
    );
    renderRoute(<SkillDetailPage />, '/skills/:skillId', '/skills/s1');
    fireEvent.click(await screen.findByRole('button', { name: 'skills.edit' }));
    // A creator who does not manage agents edits but does not delete.
    expect(screen.queryByRole('button', { name: 'skills.delete' })).toBeNull();
    const mine = `${CONTENT}\n\nMine`;
    fireEvent.change(screen.getByLabelText('skills.content'), {
      target: { value: mine },
    });
    fireEvent.click(screen.getByRole('button', { name: 'skills.saveVersion' }));
    expect(await screen.findByText('skills.conflictTitle')).toBeInTheDocument();
    expect(screen.getByLabelText('skills.content')).toHaveValue(mine);
    expect(
      screen.getByRole('button', { name: 'skills.saveVersion' }),
    ).toBeDisabled();
    current = { ...current, version: 3, content: CONTENT };
    fireEvent.click(screen.getByRole('button', { name: 'skills.loadLatest' }));
    expect(await screen.findByText('v3')).toBeInTheDocument();
    expect(screen.queryByLabelText('skills.content')).toBeNull();
  });

  it('shows a skill read-only to those the server says may not edit it', async () => {
    current = { ...current, canEdit: false };
    renderRoute(<SkillDetailPage />, '/skills/:skillId', '/skills/s1');
    expect(await screen.findByText('Pull requests')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'skills.edit' })).toBeNull();
    expect(screen.getByText('skills.readOnly')).toBeInTheDocument();
  });

  it('says why a skill is read only when the application explains it, and keeps the generic note otherwise', async () => {
    current = { ...current, canEdit: false };
    renderRoute(
      <SkillSettingsContext.Provider
        value={{
          Settings: ShownSettings,
          // A stand-in for the application's hook, which translates its note.

          useReadOnlyNote: (shown) =>
            shown.id === 's1' ? 'Built in: read only.' : undefined,
        }}
      >
        <SkillDetailPage />
      </SkillSettingsContext.Provider>,
      '/skills/:skillId',
      '/skills/s1',
    );
    expect(await screen.findByText('Built in: read only.')).toBeInTheDocument();
    expect(screen.queryByText('skills.readOnly')).toBeNull();
  });

  it('hides deleting a skill the server says may not be deleted, even from a manager', async () => {
    current = { ...current, canDelete: false };
    renderRoute(<SkillDetailPage />, '/skills/:skillId', '/skills/s1');
    expect(
      await screen.findByRole('button', { name: 'skills.edit' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'skills.delete' })).toBeNull();
  });

  it('lets the application hide the global mount and render its own settings with the skill', async () => {
    const seen: string[] = [];
    renderRoute(
      <SkillSettingsContext.Provider
        value={{
          Settings: ShownSettings,
          showGlobalMount: (shown) => {
            seen.push(shown.id);
            return false;
          },
        }}
      >
        <SkillDetailPage />
      </SkillSettingsContext.Provider>,
      '/skills/:skillId',
      '/skills/s1',
    );
    expect(
      await screen.findByText(`settings s1 ${current.name}`),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('switch', { name: 'skills.globalMount' }),
    ).toBeNull();
    expect(seen).toContain('s1');
  });

  it('compares an older version with the current one and restores it', async () => {
    renderRoute(<SkillDetailPage />, '/skills/:skillId', '/skills/s1');
    const old = await screen.findByTestId('skill-version-1');
    fireEvent.click(
      within(old).getByRole('button', { name: 'skills.versions.compare' }),
    );
    const dialog = await screen.findByRole('dialog');
    expect(
      await within(dialog).findByText('- Keep them tiny.'),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('+ Keep them small.')).toBeInTheDocument();
    fireEvent.keyDown(dialog, { key: 'Escape' });

    fireEvent.click(
      within(old).getByRole('button', { name: 'skills.versions.restore' }),
    );
    const confirm = await screen.findByRole('alertdialog');
    fireEvent.click(
      within(confirm).getByRole('button', { name: 'skills.versions.restore' }),
    );
    await waitFor(() =>
      expect(
        callsTo('POST', 'agents/skills/s1/versions/1/restore'),
      ).toHaveLength(1),
    );
    expect(
      callsTo('POST', 'agents/skills/s1/versions/1/restore')[0]?.json,
    ).toEqual({
      expectedRevision: 2,
    });
  });

  it('starts a new skill from a template and creates it from its SKILL.md', async () => {
    resetApi(
      {
        'POST agents/skills': (request) => ({
          ...current,
          id: 's9',
          name: 'release-notes',
          content: (request.json as SkillInput).content,
        }),
      },
      ['agents.skills/read', 'agents.skills/manage'],
    );
    renderRoute(<NewSkillPage />, '/skills/new', '/skills/new');
    const source = screen.getByLabelText('skills.content');
    expect((source as HTMLTextAreaElement).value).toContain('name: new-skill');
    expect((source as HTMLTextAreaElement).value).toContain(
      '## skills.template.whenToUse',
    );
    const content = (source as HTMLTextAreaElement).value.replace(
      'new-skill',
      'release-notes',
    );
    fireEvent.change(source, { target: { value: content } });
    fireEvent.click(screen.getByRole('button', { name: 'common.create' }));
    await waitFor(() =>
      expect(callsTo('POST', 'agents/skills')).toHaveLength(1),
    );
    expect(callsTo('POST', 'agents/skills')[0]?.json).toEqual({
      content,
      files: [],
    });
    expect(await screen.findByText('elsewhere')).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/skills/s9');
  });

  it('keeps the draft and says above it why creating failed', async () => {
    api.routes['POST agents/skills'] = () => {
      throw new FakeApiError(500);
    };
    renderRoute(<NewSkillPage />, '/skills/new', '/skills/new');
    const source = await screen.findByLabelText('skills.content');
    const draft = `${(source as HTMLTextAreaElement).value}\nMine`;
    fireEvent.change(source, { target: { value: draft } });
    fireEvent.click(screen.getByRole('button', { name: 'common.create' }));
    expect(await screen.findByTestId('skill-create-failed')).toHaveTextContent(
      'common.requestFailed',
    );
    expect(screen.getByLabelText('skills.content')).toHaveValue(draft);
  });

  it('creates and links relative to where the library is mounted, such as System settings', async () => {
    resetApi(
      {
        'POST agents/skills': (request) => ({
          ...current,
          id: 's9',
          name: 'release-notes',
          content: (request.json as SkillInput).content,
        }),
      },
      ['agents.skills/read', 'agents.skills/manage'],
    );
    const view = renderRoute(
      <NewSkillPage />,
      '/settings/skills/new',
      '/settings/skills/new',
    );
    const source = screen.getByLabelText('skills.content');
    fireEvent.change(source, {
      target: {
        value: (source as HTMLTextAreaElement).value.replace(
          'new-skill',
          'release-notes',
        ),
      },
    });
    fireEvent.click(screen.getByRole('button', { name: 'common.create' }));
    expect(await screen.findByTestId('location')).toHaveTextContent(
      '/settings/skills/s9',
    );
    view.unmount();

    renderRoute(
      <SkillDetailPage />,
      '/settings/skills/:skillId',
      '/settings/skills/s1',
    );
    const crumb = await screen.findByRole('link', { name: 'skills.title' });
    expect(crumb).toHaveAttribute('href', '/settings/skills');
  });

  it('keeps a draft when the skill is read again with a newer version while editing, and holds back saving', async () => {
    let ids: string[] = [];
    api.routes['settings/agents/skillAttachments/global/default'] = () => ({
      skillIds: ids,
    });
    api.routes['PUT settings/agents/skillAttachments/global/default'] = (
      request,
    ) => {
      ids = [...(request.json as { skillIds: string[] }).skillIds];
      // Someone else saved a version meanwhile; the page reads the skill again after the switch.
      current = { ...current, version: 3 };
      return { skillIds: ids };
    };
    renderRoute(<SkillDetailPage />, '/skills/:skillId', '/skills/s1');
    fireEvent.click(await screen.findByRole('button', { name: 'skills.edit' }));
    const mine = `${CONTENT}\n\nMine`;
    fireEvent.change(screen.getByLabelText('skills.content'), {
      target: { value: mine },
    });
    const toggle = screen.getByRole('switch', { name: 'skills.globalMount' });
    await waitFor(() => expect(toggle).toBeEnabled());
    fireEvent.click(toggle);
    expect(await screen.findByText('v3')).toBeInTheDocument();
    expect(screen.getByLabelText('skills.content')).toHaveValue(mine);
    expect(screen.getByText('skills.conflictTitle')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'skills.saveVersion' }),
    ).toBeDisabled();
  });

  it('asks before leaving an edited skill for another page', async () => {
    renderRoute(<SkillDetailPage />, '/skills/:skillId', '/skills/s1');
    fireEvent.click(await screen.findByRole('button', { name: 'skills.edit' }));
    fireEvent.change(screen.getByLabelText('skills.content'), {
      target: { value: `${CONTENT}\n\nMine` },
    });
    fireEvent.click(screen.getByRole('link', { name: 'Visible project' }));
    const confirm = await screen.findByRole('alertdialog');
    fireEvent.click(
      within(confirm).getByRole('button', {
        name: 'unsavedChanges.keepEditing',
      }),
    );
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    expect(screen.getByLabelText('skills.content')).toHaveValue(
      `${CONTENT}\n\nMine`,
    );
    fireEvent.click(screen.getByRole('link', { name: 'Visible project' }));
    fireEvent.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', {
        name: 'unsavedChanges.discard',
      }),
    );
    expect(await screen.findByText('elsewhere')).toBeInTheDocument();
  });

  it('tells who only reads skills that creating one needs managing skills', async () => {
    granted.delete('agents.skills/manage');
    renderRoute(<NewSkillPage />, '/skills/new', '/skills/new');
    expect(await screen.findByTestId('skill-new-forbidden')).toHaveTextContent(
      'skills.newForbidden',
    );
    expect(screen.queryByLabelText('skills.content')).toBeNull();
  });

  it('offers retrying versions that could not be read', async () => {
    let fail = true;
    api.routes['agents/skills/s1/versions'] = () => {
      if (fail) throw new FakeApiError(500);
      return [];
    };
    renderRoute(<SkillDetailPage />, '/skills/:skillId', '/skills/s1');
    expect(
      await screen.findByText('skills.versions.loadFailed'),
    ).toBeInTheDocument();
    fail = false;
    fireEvent.click(screen.getByRole('button', { name: 'common.retry' }));
    await waitFor(() =>
      expect(screen.queryByText('skills.versions.loadFailed')).toBeNull(),
    );
  });

  it('keeps the delete question open until the skill is deleted', async () => {
    let finish!: () => void;
    api.routes['DELETE agents/skills/s1'] = () =>
      new Promise<undefined>((resolve) => {
        finish = () => resolve(undefined);
      });
    renderRoute(<SkillDetailPage />, '/skills/:skillId', '/skills/s1');
    fireEvent.click(
      await screen.findByRole('button', { name: 'skills.delete' }),
    );
    const confirm = await screen.findByRole('alertdialog');
    fireEvent.click(
      within(confirm).getByRole('button', { name: 'skills.delete' }),
    );
    await waitFor(() =>
      expect(
        within(confirm).getByRole('button', { name: 'actions.cancel' }),
      ).toBeDisabled(),
    );
    finish();
    expect(await screen.findByText('elsewhere')).toBeInTheDocument();
  });

  it('marks globally attached skills in the list, and searches and filters by it', async () => {
    api.routes['agents/skills'] = () => [
      skill('s1', { name: 'pr-etiquette', description: 'Pull requests' }),
      skill('s2', { name: 'release-notes', description: 'Changelogs' }),
    ];
    api.routes['settings/agents/skillAttachments/global/default'] = () => ({
      skillIds: ['s2'],
    });
    renderPage(<SkillsPage />);
    await waitFor(() =>
      expect(
        within(screen.getByTestId('skill-s2')).getByTestId('skill-global'),
      ).toHaveTextContent('skills.globalMounted'),
    );
    expect(
      within(screen.getByTestId('skill-s1')).getByTestId('skill-global'),
    ).not.toHaveTextContent('skills.globalMounted');
    fireEvent.change(screen.getByTestId('skills-search'), {
      target: { value: 'changelog' },
    });
    expect(screen.queryByTestId('skill-s1')).toBeNull();
    expect(screen.getByTestId('skill-s2')).toBeInTheDocument();
    fireEvent.change(screen.getByTestId('skills-search'), {
      target: { value: '' },
    });
    await userEvent.click(screen.getByTestId('skills-mount-filter'));
    await userEvent.click(
      await screen.findByRole('option', { name: 'skills.filters.notGlobal' }),
    );
    await waitFor(() => expect(screen.queryByTestId('skill-s2')).toBeNull());
    expect(screen.getByTestId('skill-s1')).toBeInTheDocument();
  });

  it('says when global attachments could not be read instead of listing every skill as not attached', async () => {
    let fail = true;
    api.routes['settings/agents/skillAttachments/global/default'] = () => {
      if (fail) throw new FakeApiError(500);
      return { skillIds: ['s1'] };
    };
    renderPage(<SkillsPage />);
    const error = await screen.findByTestId('skills-global-error');
    expect(error).toHaveTextContent('skills.globalLoadFailed');
    expect(
      within(screen.getByTestId('skill-s1')).getByTestId('skill-global'),
    ).toHaveTextContent('?');
    expect(screen.getByTestId('skills-mount-filter')).toBeDisabled();
    fail = false;
    fireEvent.click(
      within(error).getByRole('button', { name: 'common.retry' }),
    );
    await waitFor(() =>
      expect(
        within(screen.getByTestId('skill-s1')).getByTestId('skill-global'),
      ).toHaveTextContent('skills.globalMounted'),
    );
    expect(screen.queryByTestId('skills-global-error')).toBeNull();
  });

  it('keeps the restore question open until the version is restored', async () => {
    let finish!: () => void;
    api.routes['POST agents/skills/s1/versions/1/restore'] = () =>
      new Promise((resolve) => {
        finish = () => resolve({ ...current, version: 3 });
      });
    renderRoute(<SkillDetailPage />, '/skills/:skillId', '/skills/s1');
    const old = await screen.findByTestId('skill-version-1');
    fireEvent.click(
      within(old).getByRole('button', { name: 'skills.versions.restore' }),
    );
    const confirm = await screen.findByRole('alertdialog');
    fireEvent.click(
      within(confirm).getByRole('button', { name: 'skills.versions.restore' }),
    );
    await waitFor(() =>
      expect(
        within(confirm).getByRole('button', { name: 'actions.cancel' }),
      ).toBeDisabled(),
    );
    finish();
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
  });

  it('offers retrying a version comparison that could not be read', async () => {
    let fail = true;
    const older = api.routes['agents/skills/s1/versions/1']!;
    api.routes['agents/skills/s1/versions/1'] = (request) => {
      if (fail) throw new FakeApiError(500);
      return older(request);
    };
    renderRoute(<SkillDetailPage />, '/skills/:skillId', '/skills/s1');
    const old = await screen.findByTestId('skill-version-1');
    fireEvent.click(
      within(old).getByRole('button', { name: 'skills.versions.compare' }),
    );
    const dialog = await screen.findByRole('dialog');
    expect(
      await within(dialog).findByText('skills.versions.compareFailed'),
    ).toBeInTheDocument();
    fail = false;
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'common.retry' }),
    );
    expect(
      await within(dialog).findByText('- Keep them tiny.'),
    ).toBeInTheDocument();
  });

  it('asks before leaving a new skill draft', async () => {
    renderRoute(<NewSkillPage />, '/skills/new', '/skills/new');
    fireEvent.change(await screen.findByLabelText('skills.content'), {
      target: { value: '---\nname: draft\n---\n' },
    });
    fireEvent.click(screen.getByRole('link', { name: 'skills.title' }));
    const confirm = await screen.findByRole('alertdialog');
    fireEvent.click(
      within(confirm).getByRole('button', {
        name: 'unsavedChanges.keepEditing',
      }),
    );
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    expect(screen.getByLabelText('skills.content')).toHaveValue(
      '---\nname: draft\n---\n',
    );
    const unload = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(unload);
    expect(unload.defaultPrevented).toBe(true);
  });
});
