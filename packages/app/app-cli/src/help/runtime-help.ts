import { Command, Help, type Interfaces } from '@oclif/core';

export function isTopicIndexCommand(
  commandId: string,
  topics: Array<Pick<Interfaces.Topic, 'name'>>,
): boolean {
  if (!commandId) {
    return false;
  }

  return topics.some((topic) => topic.name.startsWith(`${commandId}:`));
}

/**
 * A topic such as `app` is listed under TOPICS already, so its bare index command would show up a second time under
 * COMMANDS without adding anything.
 */
export default class RuntimeHelp extends Help {
  protected override get sortedCommands(): Command.Loadable[] {
    return super.sortedCommands.filter(
      (command) => !isTopicIndexCommand(command.id, this.config.topics),
    );
  }

  protected override async showTopicHelp(
    topic: Interfaces.Topic,
  ): Promise<void> {
    if (topic.name !== 'config') return super.showTopicHelp(topic);

    this.log(this.formatTopic(topic));
    const groups: readonly (readonly [string, readonly string[]])[] = [
      ['Everyday commands', ['get', 'set', 'unset', 'check']],
      [
        'Initialization and discovery',
        ['init', 'list', 'env', 'variables', 'manifest'],
      ],
      [
        'Store operations',
        ['status', 'store:export', 'store:import', 'store:clear'],
      ],
    ];
    const remaining = new Map(
      this.sortedCommands
        .filter(({ id }) => id.startsWith('config:'))
        .map((command) => [command.id.slice('config:'.length), command]),
    );
    for (const [heading, ids] of [
      ...groups,
      ['Other commands', null] as const,
    ]) {
      const commands = ids
        ? ids.flatMap((id) => {
            const command = remaining.get(id);
            remaining.delete(id);
            return command ? [command] : [];
          })
        : [...remaining.values()];
      if (commands.length) {
        this.log(
          this.formatCommands(commands).replace(
            /^COMMANDS/m,
            heading.toUpperCase(),
          ),
        );
        this.log('');
      }
    }
  }

  protected override get sortedTopics(): Interfaces.Topic[] {
    return super.sortedTopics.filter((topic) => !topic.hidden);
  }
}
