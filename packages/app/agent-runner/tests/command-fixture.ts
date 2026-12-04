import { Config } from '@oclif/core';

import type { RunnerCommand } from '../src/lib/command.ts';
import { runnerPaths } from '../src/lib/home.ts';
import { PACKAGE_ROOT, workRootOf } from './helpers.ts';

let config: Promise<Config> | undefined;

/** Use the real command parser and handler when the test is about state, not the bin entry point. */
export async function localCommand<T extends RunnerCommand>(
  Command: new (argv: string[], config: Config) => T,
  home: string,
  args: string[] = [],
): Promise<T> {
  config ??= Config.load(PACKAGE_ROOT);
  const command = new Command([...args, '--json'], await config);
  Object.defineProperty(command, 'paths', {
    value: runnerPaths(home, workRootOf(home)),
  });
  return command;
}
