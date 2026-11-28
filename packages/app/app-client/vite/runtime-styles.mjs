import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import postcss from 'postcss';

const directory = 'runtime-modules/styles/';

/** Preserve CSS import modifiers and nested theme files without relying on the build machine's paths. */
export async function runtimeStyles(entry, resolve, watch) {
  const assets = new Map();
  const completed = new Map();
  async function visit(file, ancestors) {
    if (completed.has(file)) return completed.get(file);
    if (ancestors.includes(file))
      throw new Error('Circular runtime stylesheet import: ' + file);
    watch(file);
    const css = postcss.parse(await readFile(file, 'utf8'), { from: file });
    const imports = [];
    css.walkAtRules((rule) => {
      if (rule.name === 'source') rule.remove();
      if (['import', 'reference', 'config', 'plugin'].includes(rule.name))
        imports.push(rule);
    });
    for (const rule of imports) {
      const match = /^(['"])([^'"]+)\1([\s\S]*)$/u.exec(rule.params);
      if (!match)
        throw rule.error(
          'Runtime theme references must use a quoted file or package name.',
        );
      const [, , id, modifiers] = match;
      if (rule.name === 'config') {
        const filename = await resolve(id, file);
        if (!filename) throw rule.error('Cannot resolve theme config ' + id);
        watch(filename);
        const config = (await import(pathToFileURL(filename).href)).default;
        if (Object.keys(config ?? {}).some((key) => key !== 'content'))
          throw rule.error(
            'Set runtimeModulesPlugin({ styles }) to a CSS-first theme entry when the host uses a JavaScript theme config.',
          );
        rule.remove();
        continue;
      }
      if (rule.name === 'plugin')
        throw rule.error(
          'Set runtimeModulesPlugin({ styles }) to a CSS-first theme entry for runtime modules.',
        );
      const dependency = await resolve(id, file);
      if (!dependency)
        throw rule.error('Cannot resolve theme stylesheet ' + id);
      const imported = await visit(dependency, [...ancestors, file]);
      rule.params = '"./' + imported + '"' + modifiers;
    }
    const content = css.toString();
    const name =
      file === entry
        ? 'host.css'
        : createHash('sha256').update(content).digest('hex') + '.css';
    assets.set(directory + name, content);
    completed.set(file, name);
    return name;
  }
  await visit(entry, []);
  return { entry: directory + 'host.css', assets };
}
