#!/usr/bin/env node
// Writes the shadcn/ui registry snapshot both application templates ship in `ui-registry/`: one registry item per
// `registry:ui` component of the templates' style, rewritten the way `shadcn add` would write it into the application
// (`#components/ui/*`, `#hooks/*`, `cn`, lucide icons), so a component can be added to runtime code without network
// access (docs: the runtimeModules Vite plugin of @nocobase/dev-config). Run it when the templates' style or the
// registry changes:
//
//   node scripts/snapshot-ui-registry.mjs
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

const repositoryRoot = path.resolve(import.meta.dirname, '..');
const templates = ['app-template-default', 'app-template-examples'].map(
  (name) => path.join(repositoryRoot, 'packages/templates', name),
);
const components = JSON.parse(
  await readFile(path.join(templates[0], 'components.json'), 'utf8'),
);
const style = components.style;
const registry = `https://ui.shadcn.com/r/styles/${style}`;

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return response.json();
}

/** `<IconPlaceholder lucide="CheckIcon" tabler=… className=… />` → `<CheckIcon className=… />`. */
function replaceIcons(content, icons) {
  return content.replace(
    /<IconPlaceholder\b([^>]*?)\/>/gs,
    (_whole, attributes) => {
      const lucide = /\blucide="([A-Za-z0-9]+)"/.exec(attributes)?.[1];
      if (!lucide) throw new Error('An IconPlaceholder names no lucide icon.');
      icons.add(lucide);
      const rest = attributes
        .replace(
          /\s*\b(?:lucide|tabler|hugeicons|phosphor|remixicon)="[^"]*"/g,
          '',
        )
        .trim();
      return `<${lucide}${rest ? ` ${rest}` : ''} />`;
    },
  );
}

function rewrite(content) {
  const icons = new Set();
  let text = content.replace(/^["']use client["'];?\n+/, '');
  text = replaceIcons(text, icons);
  text = text
    .replace(/^import \{ IconPlaceholder \} from "[^"]+"\n/m, '')
    .replace(new RegExp(`@/registry/${style}/ui/`, 'g'), '#components/ui/')
    .replace(new RegExp(`@/registry/${style}/hooks/`, 'g'), '#hooks/')
    .replace(new RegExp(`@/registry/${style}/lib/utils`, 'g'), 'cn')
    .replace(/@\/lib\/utils/g, 'cn');
  if (icons.size > 0) {
    const existing = /^import \{([^}]*)\} from "lucide-react"\n/m.exec(text);
    const names = new Set([
      ...(existing
        ? existing[1]
            .split(',')
            .map((name) => name.trim())
            .filter(Boolean)
        : []),
      ...icons,
    ]);
    const statement = `import { ${[...names].sort().join(', ')} } from "lucide-react"\n`;
    text = existing
      ? text.replace(existing[0], statement)
      : text.replace(/^((?:import [^\n]*\n)+)/m, `$1${statement}`);
  }
  text = text.replace(/\n{3,}/g, '\n\n');
  if (/@\//.test(text))
    throw new Error(`An import is left unresolved: ${/.*@\/.*/.exec(text)[0]}`);
  return text;
}

const index = await fetchJson(`${registry}/registry.json`);
const names = index.items
  .filter((item) => item.type === 'registry:ui')
  .map((item) => item.name)
  .sort();
const items = [];
for (const name of names) {
  const item = await fetchJson(`${registry}/${name}.json`);
  const files = (item.files ?? []).filter(
    (file) => file.type === 'registry:ui' && file.content,
  );
  if (files.length === 0) continue; // An item without component source, such as `form`.
  items.push({
    $schema: 'https://ui.shadcn.com/schema/registry-item.json',
    name,
    type: 'registry:ui',
    dependencies: (item.dependencies ?? []).map((dependency) =>
      dependency.replace(/(?<=.)@[^/]*$/, ''),
    ),
    registryDependencies: item.registryDependencies ?? [],
    files: files.map((file) => ({
      path: `components/ui/${path.posix.basename(file.path)}`,
      type: 'registry:ui',
      content: rewrite(file.content),
    })),
  });
}

for (const template of templates) {
  const directory = path.join(template, 'ui-registry');
  await rm(directory, { recursive: true, force: true });
  await mkdir(directory, { recursive: true });
  for (const item of items)
    await writeFile(
      path.join(directory, `${item.name}.json`),
      `${JSON.stringify(item, null, 2)}\n`,
    );
  await writeFile(
    path.join(directory, 'README.md'),
    `# UI Registry snapshot\n\nThe \`${style}\` shadcn/ui components, written by \`scripts/snapshot-ui-registry.mjs\` of the NocoBase repository the way \`shadcn add\` writes them into this application. The application build copies them into \`dist/client/runtime-modules/registry/\`, so code compiled at run time, such as an approval's node pages, can add a component this application does not install without network access. Do not edit these files; regenerate them.\n`,
  );
}
console.log(
  `${items.length} components of ${style} written to ${templates.length} templates.`,
);
