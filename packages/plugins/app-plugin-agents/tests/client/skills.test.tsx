import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { AgentView } from '../../shared/agents.js';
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
import { agent, skill, skillDetail } from './fixtures.js';
import { renderPage, renderRoute } from './render.js';

vi.mock('@nocobase/app-client', () => clientMocks.appClient());
vi.mock('@nocobase/i18n/client', () => clientMocks.i18n());
vi.mock('@nocobase/app-plugin-authorization/client', () =>
  clientMocks.authorization(),
);

const { default: SkillsPage } =
  await import('../../client/pages/skills/index.js');
const { default: SkillDetailPage } =
  await import('../../client/pages/skills/detail/index.js');
const { default: NewSkillPage } =
  await import('../../client/pages/skills/new.js');
const { default: ImportSkillPage } =
  await import('../../client/pages/skills/import.js');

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

/** An online agent with the settings it loads its skills from. */
function online(id: string, overrides: Partial<AgentView> = {}): AgentView {
  return agent(id, {
    source: 'online',
    tool: null,
    model: null,
    modelEntries: [],
    efforts: [],
    runners: { team: 0, personal: 0, mine: 0, names: [] },
    online: {
      modelService: 'deepseek',
      model: 'deepseek-v4',
      allowModelSwitch: false,
      thinking: null,
      appData: 'read',
      webSearch: true,
      attachments: true,
      skills: [],
      openers: [],
    },
    ...overrides,
  } as Partial<AgentView>);
}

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
        agents: () => [],
        'agents/skillAttachments/global/default': () => ({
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
          files: current.files,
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

  it('lists skills with links, compatibility, what uses them and version', async () => {
    api.routes['agents/skills'] = () => [
      {
        ...skill('s1', {
          name: 'pr-etiquette',
          version: 2,
          fileCount: 2,
          compatibility: 'Needs git',
        }),
        global: false,
        agents: [
          { id: 'online', name: 'Assistant', nameText: null },
          { id: 'a2', name: 'Analyst' },
        ],
        updatedByName: 'Alice',
      },
      { ...skill('s2', { name: 'house-style' }), global: true, agents: [] },
      {
        ...skill('s3', { name: 'sql-helper' }),
        global: false,
        agents: [],
        elsewhere: false,
      },
      {
        ...skill('s4', { name: 'deploy' }),
        global: false,
        agents: [],
        elsewhere: true,
      },
    ];
    renderPage(<SkillsPage />);
    const row = await screen.findByTestId('skill-s1');
    expect(
      within(row).getByRole('link', { name: 'pr-etiquette' }),
    ).toHaveAttribute('href', '/s1');
    expect(within(row).getByText('v2')).toBeInTheDocument();
    expect(within(row).getByText('Assistant、Analyst')).toBeInTheDocument();
    expect(
      within(row).getByText('skillsPage.fileCount(count=2)'),
    ).toBeInTheDocument();
    expect(within(row).getByText(/^Alice · /u)).toBeInTheDocument();
    expect(
      within(row).getByText('skills.compatibility(value=Needs git)'),
    ).toBeInTheDocument();
    expect(
      within(screen.getByTestId('skill-s2')).getByText('skillsPage.globalAll'),
    ).toBeInTheDocument();
    expect(
      within(screen.getByTestId('skill-s3')).getByText('skillsPage.unused'),
    ).toBeInTheDocument();
    // Attached to a project or working directory is used, though no agent loads it.
    expect(
      within(screen.getByTestId('skill-s4')).getByText('skillsPage.elsewhere'),
    ).toBeInTheDocument();
    // Both open as dialogs over the library.
    expect(
      screen.getByRole('button', { name: 'skillsPage.newSkill' }),
    ).toHaveAttribute('href', '/new');
    expect(
      screen.getByRole('button', { name: 'skillsPage.importZip' }),
    ).toHaveAttribute('href', '/import');
  });

  it('splits the library into global and unused skills and searches names and descriptions', async () => {
    api.routes['agents/skills'] = () => [
      {
        ...skill('s1', { name: 'pr-etiquette' }),
        global: false,
        agents: [],
        elsewhere: false,
      },
      {
        ...skill('s2', { name: 'house-style', description: 'Brand voice' }),
        global: true,
        agents: [],
      },
      {
        ...skill('s3', { name: 'sql-helper' }),
        global: false,
        agents: [{ id: 'a1', name: 'Analyst' }],
      },
    ];
    renderPage(<SkillsPage />);
    await screen.findByTestId('skill-s1');
    expect(screen.getByTestId('skills-tab-all')).toHaveTextContent('3');
    expect(screen.getByTestId('skills-tab-global')).toHaveTextContent('1');
    expect(screen.getByTestId('skills-tab-unused')).toHaveTextContent('1');
    fireEvent.click(screen.getByTestId('skills-tab-unused'));
    await waitFor(() => expect(screen.queryByTestId('skill-s2')).toBeNull());
    expect(screen.getByTestId('skill-s1')).toBeInTheDocument();
    expect(screen.queryByTestId('skill-s3')).toBeNull();
    fireEvent.click(screen.getByTestId('skills-tab-all'));
    fireEvent.change(screen.getByLabelText('skillsPage.search'), {
      target: { value: 'brand' },
    });
    await waitFor(() => expect(screen.queryByTestId('skill-s1')).toBeNull());
    expect(screen.getByTestId('skill-s2')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('skillsPage.search'), {
      target: { value: 'nothing-like-it' },
    });
    expect(await screen.findByText('skillsPage.noMatch')).toBeInTheDocument();
  });

  it('offers a first skill on an empty library', async () => {
    api.routes['agents/skills'] = () => [];
    renderPage(<SkillsPage />);
    expect(
      await screen.findByText('skillsPage.empty.title'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'skillsPage.newSkill' }),
    ).toBeInTheDocument();
  });

  it('shows a skill as a tree of files beside the one selected, under who changed it and what uses it', async () => {
    api.routes['agents/skills'] = () => [
      {
        ...skill('s1', { name: 'pr-etiquette', version: 2 }),
        global: true,
        agents: [],
        updatedByName: 'Alice',
      },
    ];
    renderRoute(<SkillDetailPage />, '/skills/:skillId', '/skills/s1');
    expect(await screen.findByText('Pull requests')).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByTestId('skill-facts')).toHaveTextContent(
        /skillsPage\.detail\.modified\(name=Alice,time=.+\) · skillsPage\.detail\.usedBy\(list=skillsPage\.detail\.usedByAll\)/u,
      ),
    );
    expect(screen.getByText('skillsPage.tabs.global')).toBeInTheDocument();
    expect(
      screen.getByText('skills.compatibility(value=Needs git)'),
    ).toBeInTheDocument();
    expect(screen.queryByText(/name: pr-etiquette/u)).toBeNull();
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
    // The usage tab lists where else it is attached.
    fireEvent.click(screen.getByTestId('skill-tab-usage'));
    expect(
      await screen.findByRole('link', { name: 'Visible project' }),
    ).toHaveAttribute('href', '/projects/p1/settings');
    expect(screen.getByText('Backend directory')).toBeInTheDocument();
    expect(screen.getByText('skills.unavailableTarget')).toBeInTheDocument();
  });

  it('saves global membership immediately, preserves other skills and restores the switch on failure', async () => {
    let ids = ['other'];
    let fail = false;
    api.routes['agents/skillAttachments/global/default'] = () => ({
      skillIds: ids,
    });
    api.routes['PUT agents/skillAttachments/global/default'] = (request) => {
      if (fail) throw new FakeApiError(403);
      ids = [...(request.json as { skillIds: string[] }).skillIds];
      return { skillIds: ids };
    };
    const page = renderRoute(
      <SkillDetailPage />,
      '/skills/:skillId',
      '/skills/s1?tab=usage',
    );
    const toggle = await screen.findByRole('switch', {
      name: 'skillsPage.usage.globalTitle',
    });
    expect(screen.queryByTestId('skill-editor')).toBeNull();
    await waitFor(() => expect(toggle).toBeEnabled());
    fireEvent.click(toggle);
    await waitFor(() => expect(toggle).toBeChecked());
    expect(ids).toEqual(['other', 's1']);
    expect(callsTo('agents/skills/s1', 'PATCH')).toHaveLength(0);
    page.unmount();
    renderRoute(
      <SkillDetailPage />,
      '/skills/:skillId',
      '/skills/s1?tab=usage',
    );
    const reloaded = await screen.findByRole('switch', {
      name: 'skillsPage.usage.globalTitle',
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
    renderRoute(
      <SkillDetailPage />,
      '/skills/:skillId',
      '/skills/s1?tab=usage',
    );
    expect(
      await screen.findByText('skillsPage.usage.noAgents'),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('switch', {
        name: 'skillsPage.usage.globalTitle',
      }),
    ).toBeInTheDocument();
    expect(screen.queryByText('skillsPage.usage.others')).toBeNull();
  });

  it('adds the skill to an online agent and removes it from one, against each agent’s revision', async () => {
    const withSkill = online('a1', {
      name: 'Analyst',
      revision: 4,
      online: { ...online('a1').online!, skills: ['other', 's1'] },
    } as Partial<AgentView>);
    const without = online('a2', { name: 'Copywriter', revision: 7 });
    const locked = online('a3', {
      name: 'Locked',
      canEdit: false,
      online: { ...online('a3').online!, skills: ['s1'] },
    } as Partial<AgentView>);
    api.routes.agents = () => [agent('runner-1'), withSkill, without, locked];
    api.routes['PATCH agents/a1'] = () => withSkill;
    api.routes['PATCH agents/a2'] = () => without;
    renderRoute(
      <SkillDetailPage />,
      '/skills/:skillId',
      '/skills/s1?tab=usage',
    );
    expect(await screen.findByTestId('skill-usage-agent-a1')).toHaveTextContent(
      'Analyst',
    );
    expect(screen.getByTestId('skill-usage-agent-a3')).toBeInTheDocument();
    // Runner agents do not load skills this way, and one the caller may not change shows no remove.
    expect(screen.queryByTestId('skill-usage-agent-runner-1')).toBeNull();
    expect(
      screen.queryByRole('button', {
        name: 'skillsPage.usage.removeFrom(name=Locked)',
      }),
    ).toBeNull();
    fireEvent.click(
      screen.getByRole('button', {
        name: 'skillsPage.usage.removeFrom(name=Analyst)',
      }),
    );
    await waitFor(() => expect(callsTo('PATCH', 'agents/a1')).toHaveLength(1));
    expect(callsTo('PATCH', 'agents/a1')[0]?.json).toEqual({
      online: { skills: ['other'] },
      expectedRevision: 4,
    });
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'skillsPage.usage.add' }),
      ).toBeEnabled(),
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'skillsPage.usage.add' }),
    );
    fireEvent.click(
      await screen.findByRole('menuitem', { name: /Copywriter/u }),
    );
    await waitFor(() => expect(callsTo('PATCH', 'agents/a2')).toHaveLength(1));
    expect(callsTo('PATCH', 'agents/a2')[0]?.json).toEqual({
      online: { skills: ['s1'] },
      expectedRevision: 7,
    });
  });

  it('does not grant global settings to someone allowed to edit only their own skill', async () => {
    granted.delete('agents.skills/manage');
    granted.add('agents.agents/edit');
    renderRoute(
      <SkillDetailPage />,
      '/skills/:skillId',
      '/skills/s1?tab=usage',
    );
    expect(await screen.findByTestId('skill-usage')).toBeInTheDocument();
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    fireEvent.click(await screen.findByRole('button', { name: 'skills.edit' }));
    expect(await screen.findByTestId('skill-editor')).toBeInTheDocument();
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    expect(callsTo('agents/skillAttachments/global/default')).toHaveLength(0);
  });

  it('checks the front matter as it is typed, adds files from the tree and saves a new version', async () => {
    renderRoute(<SkillDetailPage />, '/skills/:skillId', '/skills/s1');
    fireEvent.click(await screen.findByRole('button', { name: 'skills.edit' }));
    const editor = await screen.findByTestId('skill-editor');
    expect(within(editor).queryByRole('switch')).toBeNull();
    expect(
      within(editor).getByText('skillsPage.edit.hint(version=3)'),
    ).toBeInTheDocument();
    expect(screen.queryByTestId('skill-editor-unsaved')).toBeNull();
    const save = () =>
      screen.getByRole('button', { name: 'skillsPage.edit.save(version=3)' });

    fireEvent.change(screen.getByLabelText('skills.content'), {
      target: { value: '---\nname: PR Etiquette\n---\n# Pull requests' },
    });
    expect(screen.getByTestId('skill-editor-unsaved')).toBeInTheDocument();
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
    // Saved, it leaves the editor for the new version.
    await waitFor(() =>
      expect(screen.queryByTestId('skill-editor')).toBeNull(),
    );
    expect(screen.getByText('v3')).toBeInTheDocument();
    dialog = screen.queryByRole('dialog')!;
    expect(dialog).toBeNull();
  });

  it('opens the editor from the address and leaves it with nothing changed', async () => {
    renderRoute(<SkillDetailPage />, '/skills/:skillId', '/skills/s1?edit=1');
    expect(await screen.findByTestId('skill-editor')).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('button', { name: 'skillsPage.edit.discard' }),
    );
    await waitFor(() =>
      expect(screen.queryByTestId('skill-editor')).toBeNull(),
    );
    expect(screen.getByText('Pull requests')).toBeInTheDocument();
  });

  it('lists what the server refuses in the front matter above the source', async () => {
    resetApi(
      {
        'agents/skills': () => [],
        agents: () => [],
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
    renderRoute(<SkillDetailPage />, '/skills/:skillId', '/skills/s1?edit=1');
    await screen.findByTestId('skill-editor');
    const save = 'skillsPage.edit.save(version=3)';
    fireEvent.change(screen.getByLabelText('skills.content'), {
      target: { value: CONTENT.replace('pr-etiquette', 'deploy') },
    });
    fireEvent.click(screen.getByRole('button', { name: save }));
    expect(
      await screen.findByText('skills.frontMatter.reasons.taken(field=name)'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: save })).toBeDisabled();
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
        agents: () => [],
        'agents/skills/s1': () => current,
        'agents/skills/s1/versions': () => [],
        'PATCH agents/skills/s1': () => {
          throw new FakeApiError(409, 'REVISION_CONFLICT');
        },
      },
      ['agents.skills/read'],
    );
    renderRoute(<SkillDetailPage />, '/skills/:skillId', '/skills/s1');
    await screen.findByRole('button', { name: 'skills.edit' });
    fireEvent.click(screen.getByRole('button', { name: 'skills.edit' }));
    const save = 'skillsPage.edit.save(version=3)';
    const mine = `${CONTENT}\n\nMine`;
    fireEvent.change(await screen.findByLabelText('skills.content'), {
      target: { value: mine },
    });
    fireEvent.click(screen.getByRole('button', { name: save }));
    expect(await screen.findByText('skills.conflictTitle')).toBeInTheDocument();
    expect(screen.getByLabelText('skills.content')).toHaveValue(mine);
    expect(screen.getByRole('button', { name: save })).toBeDisabled();
    current = { ...current, version: 3, content: CONTENT };
    fireEvent.click(screen.getByRole('button', { name: 'skills.loadLatest' }));
    expect(await screen.findByText('v3')).toBeInTheDocument();
    expect(screen.queryByLabelText('skills.content')).toBeNull();
  });

  it('shows a skill read-only to those the server says may not edit it', async () => {
    current = { ...current, canEdit: false, canDelete: false };
    renderRoute(<SkillDetailPage />, '/skills/:skillId', '/skills/s1?edit=1');
    expect(await screen.findByText('Pull requests')).toBeInTheDocument();
    expect(screen.queryByTestId('skill-editor')).toBeNull();
    expect(screen.queryByRole('button', { name: 'skills.edit' })).toBeNull();
    expect(
      screen.queryByRole('button', { name: 'skillsPage.detail.more' }),
    ).toBeNull();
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

  it('deletes a skill from "More" after confirming, unless the server says it may not be deleted', async () => {
    api.routes['DELETE agents/skills/s1'] = () =>
      new Response(null, { status: 204 });
    const page = renderRoute(
      <SkillDetailPage />,
      '/skills/:skillId',
      '/skills/s1',
    );
    fireEvent.click(
      await screen.findByRole('button', { name: 'skillsPage.detail.more' }),
    );
    fireEvent.click(
      await screen.findByRole('menuitem', { name: /skills\.delete/u }),
    );
    const confirm = await screen.findByRole('alertdialog');
    fireEvent.click(
      within(confirm).getByRole('button', { name: 'skills.delete' }),
    );
    await waitFor(() =>
      expect(callsTo('DELETE', 'agents/skills/s1')).toHaveLength(1),
    );
    expect(await screen.findByTestId('location')).toHaveTextContent('/skills');
    page.unmount();

    current = { ...current, canDelete: false };
    renderRoute(<SkillDetailPage />, '/skills/:skillId', '/skills/s1');
    fireEvent.click(
      await screen.findByRole('button', { name: 'skillsPage.detail.more' }),
    );
    expect(
      await screen.findByRole('menuitem', { name: /skills\.importVersion/u }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('menuitem', { name: /skills\.delete/u }),
    ).toBeNull();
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
      '/skills/s1?tab=usage',
    );
    expect(
      await screen.findByText(`settings s1 ${current.name}`),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('switch', { name: 'skillsPage.usage.globalTitle' }),
    ).toBeNull();
    expect(seen).toContain('s1');
  });

  it('compares an older version with the current one and restores it', async () => {
    renderRoute(
      <SkillDetailPage />,
      '/skills/:skillId',
      '/skills/s1?tab=versions',
    );
    const old = await screen.findByTestId('skill-version-1');
    expect(
      within(old).getByText('skillsPage.versions.noNote'),
    ).toBeInTheDocument();
    expect(
      within(screen.getByTestId('skill-version-2')).getByText('Shorter'),
    ).toBeInTheDocument();
    fireEvent.click(
      within(old).getByRole('button', {
        name: 'skillsPage.versions.compareCurrent',
      }),
    );
    const dialog = await screen.findByRole('dialog');
    expect(
      await within(dialog).findByText('- Keep them tiny.'),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('+ Keep them small.')).toBeInTheDocument();
    // Files that did not change are named once instead of shown.
    expect(
      within(dialog).getByText(
        'skillsPage.versions.unchangedFiles(files=logo.png、scripts/check.sh)',
      ),
    ).toBeInTheDocument();
    fireEvent.click(
      within(dialog).getByRole('button', {
        name: 'skillsPage.versions.restoreVersion(version=1)',
      }),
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

  it('creates a new skill from its name and description and opens it in the editor', async () => {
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
    const dialog = await screen.findByRole('dialog');
    const create = within(dialog).getByRole('button', {
      name: 'skillsPage.new.create',
    });
    fireEvent.change(within(dialog).getByLabelText('skillsPage.new.name'), {
      target: { value: 'Release Notes' },
    });
    fireEvent.click(create);
    expect(
      within(dialog).getByText('skillsPage.new.nameInvalid'),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText('skillsPage.new.descriptionRequired'),
    ).toBeInTheDocument();
    expect(callsTo('POST', 'agents/skills')).toHaveLength(0);
    fireEvent.change(within(dialog).getByLabelText('skillsPage.new.name'), {
      target: { value: 'release-notes' },
    });
    fireEvent.change(
      within(dialog).getByLabelText('skillsPage.new.descriptionLabel'),
      { target: { value: 'Writes release notes' } },
    );
    fireEvent.click(create);
    await waitFor(() =>
      expect(callsTo('POST', 'agents/skills')).toHaveLength(1),
    );
    const sent = callsTo('POST', 'agents/skills')[0]?.json as SkillInput;
    expect(sent.files).toEqual([]);
    expect(sent.content).toMatch(
      /^---\nname: release-notes\ndescription: Writes release notes\n---/u,
    );
    expect(sent.content).toContain('## skills.template.whenToUse');
    expect(await screen.findByText('elsewhere')).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/skills/s9');
  });

  it('shows a name the server refuses under the name', async () => {
    resetApi(
      {
        'POST agents/skills': () => {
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
    renderRoute(<NewSkillPage />, '/skills/new', '/skills/new');
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('skillsPage.new.name'), {
      target: { value: 'release-notes' },
    });
    fireEvent.change(
      within(dialog).getByLabelText('skillsPage.new.descriptionLabel'),
      { target: { value: 'Writes release notes' } },
    );
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'skillsPage.new.create' }),
    );
    expect(
      await within(dialog).findByText(
        'skills.frontMatter.reasons.taken(field=name)',
      ),
    ).toBeInTheDocument();
  });

  it('imports a zip as a new skill and opens it', async () => {
    resetApi(
      {
        'POST agents/skills/uploads': () => ({
          id: 'e'.repeat(64),
          size: 5,
          text: false,
        }),
        'POST agents/skills/import': () => ({ ...current, id: 's7' }),
      },
      ['agents.skills/read', 'agents.skills/manage'],
    );
    renderRoute(<ImportSkillPage />, '/skills/import', '/skills/import');
    const dialog = await screen.findByRole('dialog');
    const importButton = within(dialog).getByRole('button', {
      name: 'skillsPage.import.import',
    });
    expect(importButton).toBeDisabled();
    fireEvent.change(within(dialog).getByTestId('skill-import'), {
      target: { files: [new File(['zip'], 'release-notes.zip')] },
    });
    expect(within(dialog).getByText('release-notes.zip')).toBeInTheDocument();
    fireEvent.click(importButton);
    await waitFor(() =>
      expect(callsTo('POST', 'agents/skills/import')).toHaveLength(1),
    );
    expect(callsTo('POST', 'agents/skills/import')[0]?.json).toEqual({
      archive: 'e'.repeat(64),
    });
    expect(await screen.findByTestId('location')).toHaveTextContent(
      '/skills/s7',
    );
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
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('skillsPage.new.name'), {
      target: { value: 'release-notes' },
    });
    fireEvent.change(
      within(dialog).getByLabelText('skillsPage.new.descriptionLabel'),
      { target: { value: 'Writes release notes' } },
    );
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'skillsPage.new.create' }),
    );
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
});
