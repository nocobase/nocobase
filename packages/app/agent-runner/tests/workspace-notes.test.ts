import { describe, expect, it } from 'vitest';

import { workspaceNotes } from '../src/agent/worker.ts';

describe('workspaceNotes', () => {
  const base = {
    workDir: '/work/PM-1',
    tmpDir: '/tmp/n-12345678/1234567890abcdef',
    cwd: '/work/PM-1',
    dirs: [],
    cli: 'acme',
    skillsDir: '/work/PM-1/.nocobase-runner/plugin/skills',
  };

  it('limits background-service cleanup to task-owned PIDs', () => {
    const notes = workspaceNotes(base);
    expect(notes).toContain(
      'Never terminate processes by matching names, patterns, or paths',
    );
    expect(notes).toContain('`pkill -f`, `pgrep | kill`, or `killall`');
    expect(notes).toContain('the exact PID you recorded when you started it');
    expect(notes).toContain("your task's dedicated port");
    expect(notes).toContain(
      'verify that its working directory (cwd) belongs to this task',
    );
    expect(notes).toContain(
      "The Runner automatically cleans up this run's leftover child processes when it ends.",
    );
  });

  it('tells Claude Code the plugin prefix its Skill tool needs', () => {
    expect(workspaceNotes({ ...base, tool: 'claude' })).toContain(
      '`nocobase-runner:<skill name>`',
    );
  });

  it('names no prefix for other tools, or without skills', () => {
    expect(workspaceNotes({ ...base, tool: 'codex' })).not.toContain(
      'nocobase-runner:',
    );
    const { skillsDir: _skillsDir, ...noSkills } = base;
    expect(workspaceNotes({ ...noSkills, tool: 'claude' })).not.toContain(
      'nocobase-runner:',
    );
  });
  it('explains first delivery only when the runner verified empty initialization', () => {
    const repo = {
      url: 'https://example.com/app.git',
      branch: 'main',
      defaultBranch: 'main',
      primary: true,
      dir: '/work/PM-1/app',
      cache: '/cache/app.git',
      gitDir: '/work/PM-1/app/.git',
      submodules: [],
    };
    const dir = {
      kind: 'repo' as const,
      dir: repo.dir,
      primary: true,
      fresh: true,
      key: 'repo',
      repo,
    };
    expect(workspaceNotes({ ...base, dirs: [dir] })).not.toContain(
      'has no refs',
    );
    const notes = workspaceNotes({
      ...base,
      dirs: [{ ...dir, repo: { ...repo, initializing: true } }],
    });
    expect(notes).toContain('has no refs');
    expect(notes).toContain('first delivery needs no pull request');
    expect(notes).toContain('not overwrite a branch created by someone else');
    expect(notes).toContain('Preserve existing files and commits on a retry');
  });
  it('reports the current branch and requested target in a shared workspace', () => {
    const repo = {
      url: 'https://example.com/repo',
      branch: 'fix/human',
      localBranch: 'fix/current',
      defaultBranch: 'main',
      primary: true,
      dir: '/work/run/repo',
      cache: '/cache/repo.git',
      gitDir: '/cache/repo.git/worktrees/repo',
      submodules: [],
    };
    const notes = workspaceNotes({
      ...base,
      dirs: [
        {
          kind: 'repo',
          dir: repo.dir,
          primary: true,
          fresh: false,
          key: 'repo',
          repo,
        },
      ],
    });
    expect(notes).toContain('local branch fix/current');
    expect(notes).toContain('git push origin HEAD:refs/heads/<branch>');
    expect(notes).toContain('(requested initial target: fix/human)');
    expect(notes).toContain('switch or create branches');
    expect(notes).toContain('push any branch of this repository');
    expect(notes).toContain(
      'Never rewrite already-pushed history or force push',
    );
    expect(notes).toContain("with the code host's command line");
    expect(notes).not.toContain('pr open');
    expect(notes).toContain(
      'old attempt directories and sessions are not migrated',
    );
  });
});
