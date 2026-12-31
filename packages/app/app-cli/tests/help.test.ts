import { describe, expect, it, vi } from 'vitest';
import { Help, type Command } from '@oclif/core';
import { loadTestConfig } from './helpers.ts';
import RuntimeHelp, { isTopicIndexCommand } from '../src/help/runtime-help.ts';

const topics = [
  { name: 'app' },
  { name: 'app:create' },
  { name: 'hub' },
  { name: 'hub:start' },
];

describe('isTopicIndexCommand', () => {
  it('recognises a command that only stands for a topic', () => {
    expect(isTopicIndexCommand('app', topics)).toBe(true);
    expect(isTopicIndexCommand('hub', topics)).toBe(true);
  });

  it('leaves real commands alone', () => {
    expect(isTopicIndexCommand('app:create', topics)).toBe(false);
    expect(isTopicIndexCommand('hub:start', topics)).toBe(false);
  });

  it('does not treat a shared name prefix as a topic', () => {
    expect(isTopicIndexCommand('ap', topics)).toBe(false);
  });

  it('ignores an empty id', () => {
    expect(isTopicIndexCommand('', topics)).toBe(false);
  });
});

describe('configuration help', () => {
  it('lists additional config commands in the fallback group', async () => {
    const config = await loadTestConfig();
    const get = config.findCommand('config:get', { must: true });
    class HelpWithExtraCommand extends RuntimeHelp {
      protected override get sortedCommands(): Command.Loadable[] {
        return [...super.sortedCommands, { ...get, id: 'config:doctor' }];
      }
    }
    const help = new HelpWithExtraCommand(config);
    const output = vi.spyOn(console, 'log').mockImplementation(() => {});
    try {
      await help.showHelp(['config']);
      expect(output.mock.calls.flat().join('\n')).toMatch(
        /OTHER COMMANDS[\s\S]*config doctor/u,
      );
    } finally {
      output.mockRestore();
    }
  });

  it('shows the new config commands and examples', async () => {
    const config = await loadTestConfig();
    const help = new Help(config);
    const get = help.formatCommand(
      config.findCommand('config:get', { must: true }),
    );
    const unset = help.formatCommand(
      config.findCommand('config:unset', { must: true }),
    );
    expect(get).toContain('config get --json');
    expect(unset).toContain('--entry');
    expect(unset).toContain('--dry-run --json');
    expect(unset).toContain('--if-revision');
  });
});
