import { existsSync } from 'node:fs';
import path from 'node:path';

const CODE = /\.(?:[cm]?[jt]sx?|astro)$/u;
const FORMATTABLE =
  /\.(?:[cm]?[jt]sx?|json5?|jsonc|mdx?|ya?ml|css|scss|less|html|astro)$/u;

function lintDirectory(file) {
  for (
    let directory = path.dirname(file);
    directory.startsWith(import.meta.dirname + path.sep);
    directory = path.dirname(directory)
  ) {
    if (existsSync(path.join(directory, 'oxlint.config.ts'))) return directory;
  }
  return import.meta.dirname;
}

const quote = (values) =>
  values.map((value) => JSON.stringify(value)).join(' ');

export default {
  '*': (files) => {
    const groups = new Map();
    const astro = [];
    for (const file of files.filter((file) => CODE.test(file))) {
      if (file.endsWith('.astro')) {
        astro.push(file);
        continue;
      }
      const directory = lintDirectory(file);
      const group = groups.get(directory) ?? [];
      group.push(file);
      groups.set(directory, group);
    }

    const commands = [...groups].map(
      ([directory, group]) =>
        `pnpm --dir ${JSON.stringify(directory)} exec oxlint --type-aware --deny-warnings --fix --no-error-on-unmatched-pattern ${quote(group)}`,
    );
    if (astro.length > 0) {
      commands.push(
        `pnpm --dir docs exec eslint --fix --max-warnings 0 ${quote(astro)}`,
      );
    }
    const formattable = files.filter((file) => FORMATTABLE.test(file));
    if (formattable.length > 0) {
      commands.push(
        `prettier --write --ignore-path .prettierignore ${quote(formattable)}`,
      );
    }
    return commands;
  },
};
