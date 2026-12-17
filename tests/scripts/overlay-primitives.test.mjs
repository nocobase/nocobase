import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const repoRoot = path.resolve(import.meta.dirname, '../..');

// Every shipped copy of the shadcn overlay primitives, outside the examples. `shadcn add` and a copy-paste from the
// upstream registry both bring back the plain primitives, which lose the phone back gesture and the nested backdrop.
function primitiveRoots() {
  const roots = [
    'packages/templates/app-template-default/client/components/ui',
    'ui-library/website/components/ui',
    'ui-library/registry/components/ui',
  ];
  const plugins = path.join(repoRoot, 'packages/plugins');
  for (const name of fs.readdirSync(plugins).sort())
    roots.push(`packages/plugins/${name}/client/components/ui`);
  return roots;
}

function copies(names, roots) {
  const found = [];
  for (const root of roots)
    for (const name of names) {
      const file = path.join(root, name);
      const absolute = path.join(repoRoot, file);
      if (!fs.existsSync(absolute)) continue;
      const source = fs.readFileSync(absolute, 'utf8');
      // A re-export of another copy is checked at its source.
      if (!/^export \* from '[^']+';\s*$/u.test(source))
        found.push({ file, source });
    }
  return found;
}

const primitives = copies(
  ['dialog.tsx', 'sheet.tsx', 'alert-dialog.tsx', 'drawer.tsx'],
  primitiveRoots(),
);

test('finds the plugin copies of the overlay primitives', () => {
  assert.ok(
    primitives.some(({ file }) =>
      file.startsWith('packages/plugins/app-plugin-agents/'),
    ),
  );
});

for (const { file, source } of primitives) {
  test(`${file} closes on the phone back gesture`, () => {
    assert.match(
      source,
      /import \{[^}]*\buseOverlayBackDismiss\b[^}]*\} from '@nocobase\/app-client'/u,
    );
    assert.match(
      source,
      /const dismiss = useOverlayBackDismiss\(\{\s*\.\.\.props,\s*backDismiss\s*\}\)/u,
    );
    assert.match(source, /<\w*Primitive\.Root\b[^>]*\{\.\.\.dismiss\}\s*\/>/u);
  });

  test(`${file} renders its backdrop when nested`, () => {
    // Base UI renders a nested dialog's backdrop only when forced, and on a phone every plugin dialog can open inside
    // the full-screen Agents panel.
    assert.match(source, /<[\w.]*(?:Overlay|Backdrop)\b[^>]*\bforceRender\b/u);
  });
}

const routeOverlays = copies(
  ['route-overlay.tsx'],
  [
    'packages/templates/app-template-default/client/components',
    'ui-library/registry/components',
    ...fs
      .readdirSync(path.join(repoRoot, 'packages/plugins'))
      .map((name) => `packages/plugins/${name}/client/components`),
  ],
);

for (const { file, source } of routeOverlays) {
  test(`${file} leaves its history entry to the route`, () => {
    // The URL already records the overlay; a second, same-URL entry would need two back gestures to close it.
    assert.match(source, /<Dialog\s+backDismiss=\{false\}/u);
    assert.match(source, /<DialogOverlay forceRender \/>/u);
  });
}
