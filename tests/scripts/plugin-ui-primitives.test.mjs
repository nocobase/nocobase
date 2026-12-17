import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

import ts from 'typescript6';

const packagesRoot = path.resolve(import.meta.dirname, '../../packages');
const ui = 'client/components/ui';
const hostRoot = path.join(packagesRoot, 'templates/app-template-default', ui);
const components = ['button', 'dialog', 'alert-dialog', 'tabs'];

// The host's client/styles.css sets the backdrop colour and the close button's place by `data-slot`, whatever a copy
// says, so these classes never show.
const overriddenByHost = new Set([
  'bg-black/10',
  'bg-foreground/10',
  'end-2',
  'right-2',
]);

const smallButtonText = {
  reason: 'Its small button still has the text size the host used before.',
  missing: '',
  extra: 'text-[0.8rem]',
};
const compactDialog = {
  reason: 'Copied before the host widened its dialogs and their padding.',
  missing:
    '-mb-6 -mx-6 bg-muted/30 gap-3 gap-5 max-h-[calc(100dvh-2rem)] overflow-y-auto p-6 px-6 py-4 sm:max-w-lg',
  extra: '-mb-4 -mx-4 bg-muted/50 gap-4 p-4 sm:max-w-sm',
};
const compactAlertDialog = {
  reason: 'Copied before the host widened its dialogs and their padding.',
  missing: `${compactDialog.missing} max-w-[calc(100%-2rem)] sm sm:max-w-sm`,
  extra:
    '-mb-4 -mx-4 bg-muted/50 data-[size=default]:max-w-xs data-[size=default]:sm:max-w-sm data-[size=sm]:max-w-xs gap-2 gap-4 p-4',
};

/** The exact differences a plugin may keep. An entry that no longer matches its file fails too: update or delete it. */
const exceptions = {
  'app-plugin-foundation/button': smallButtonText,
  'app-plugin-notification/button': smallButtonText,
  'app-plugin-agents/dialog': compactDialog,
  'app-plugin-authentication/dialog': compactDialog,
  'app-plugin-knowledge/dialog': compactDialog,
  'app-plugin-agents/alert-dialog': compactAlertDialog,
  'app-plugin-authentication/alert-dialog': compactAlertDialog,
  'app-plugin-knowledge/alert-dialog': compactAlertDialog,
  'app-plugin-notification-web-push/alert-dialog': compactAlertDialog,
  'app-plugin-scheduler/alert-dialog': compactAlertDialog,
  'app-plugin-authorization/tabs': {
    reason: 'Adds a folder variant for the tabs of the permission editor.',
    missing: '',
    extra: [
      'p-0 rounded-none',
      ...[
        'data-active:bg-card',
        'data-active:border-b-card',
        'data-active:border-border',
        'data-active:font-semibold',
        'data-active:text-primary',
        'focus-visible:-outline-offset-4',
        'h-full',
        'px-3',
        'rounded-b-none',
        'rounded-t-lg',
      ].map((name) => `group-data-[variant=folder]/tabs-list:${name}`),
    ].join(' '),
  },
};

const words = (text) => text.split(/\s+/u).filter(Boolean);

/** The classes a component draws with, and the `data-slot` names the host's styles find it by. Types do not count. */
function appearanceOf(source) {
  const found = new Set();
  const collect = (node, prefix = '') => {
    if (ts.isStringLiteralLike(node))
      for (const word of words(node.text)) found.add(prefix + word);
    ts.forEachChild(node, (child) => collect(child, prefix));
  };
  const visit = (node) => {
    if (
      ts.isCallExpression(node) &&
      ['cn', 'cva'].includes(node.expression.getText())
    )
      for (const argument of node.arguments) collect(argument);
    else if (ts.isJsxAttribute(node) && node.initializer) {
      const name = node.name.getText();
      if (name === 'className') collect(node.initializer);
      if (name === 'data-slot') collect(node.initializer, 'data-slot=');
    }
    ts.forEachChild(node, visit);
  };
  visit(
    ts.createSourceFile(
      'component.tsx',
      source,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    ),
  );
  return found.difference(overriddenByHost);
}

function compare(hostSource, copySource) {
  const host = appearanceOf(hostSource);
  const copy = appearanceOf(copySource);
  return {
    missing: [...host.difference(copy)].sort(),
    extra: [...copy.difference(host)].sort(),
  };
}

/** A component's source, with the variants a plugin keeps in a file beside it, such as `button-variants.ts`. */
function readComponent(directory, component) {
  return [`${component}.tsx`, `${component}-variants.ts`]
    .map((file) => path.join(directory, file))
    .filter((file) => fs.existsSync(file))
    .map((file) => fs.readFileSync(file, 'utf8'))
    .join('\n');
}

const copies = components.flatMap((component) =>
  fs
    .globSync(`*/${ui}/${component}.tsx`, {
      cwd: path.join(packagesRoot, 'plugins'),
    })
    .sort()
    .map((file) => ({ component, plugin: file.split(path.sep)[0] })),
);

for (const { component, plugin } of copies) {
  test(`${plugin} draws its ${component} as the host does`, () => {
    const exception = exceptions[`${plugin}/${component}`];
    assert.deepEqual(
      compare(
        readComponent(hostRoot, component),
        readComponent(
          path.join(packagesRoot, 'plugins', plugin, ui),
          component,
        ),
      ),
      {
        missing: words(exception?.missing ?? '').sort(),
        extra: words(exception?.extra ?? '').sort(),
      },
      `Copy the classes and data-slot names of ${path.relative(packagesRoot, hostRoot)}/${component}.tsx into ${plugin}${exception ? ', or bring its entry in `exceptions` up to date' : ''}.`,
    );
  });
}

test('every exception names a copied component', () => {
  const names = new Set(
    copies.map((copy) => `${copy.plugin}/${copy.component}`),
  );
  assert.deepEqual(
    Object.keys(exceptions).filter((name) => !names.has(name)),
    [],
  );
});

test('a changed class or a lost data-slot is a difference, a type annotation is not', () => {
  const host = `function Box() { return <div data-slot='box' className={cn('h-8 px-2')} />; }`;
  assert.deepEqual(
    compare(
      host,
      `function Box(): ReactElement<'a'> { return <div className={cn('h-9 px-2')} />; }`,
    ),
    { missing: ['data-slot=box', 'h-8'], extra: ['h-9'] },
  );
  assert.deepEqual(
    compare(host, host.replace('Box()', `Box(): ReactElement<'a'>`)),
    { missing: [], extra: [] },
  );
});
