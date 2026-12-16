import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  rmSync,
  symlinkSync,
  readFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

import { inspectSource } from '../../packages/app/app-skills/skills/nocobase-app-development/scripts/check-ui-components.mjs';

const checker = fileURLToPath(
  new URL(
    '../../packages/app/app-skills/skills/nocobase-app-development/scripts/check-ui-components.mjs',
    import.meta.url,
  ),
);
const root = resolve('/fixture');
const file = resolve(root, 'client/pages/customer.tsx');
const parser = createRequire(checker)('oxc-parser');
const skillPackage = resolve(dirname(checker), '../../..');
const inspect = (source) => inspectSource(parser, source, file, root);

test('finds duplicate native controls, widget roles and clickable layout nodes with source locations', () => {
  const result = inspect(`export const Page = () => <>
    <button>Save</button><input/><select/><textarea/><dialog/>
    <div role={'switch'}/><span onClick={save}>Save</span><summary>Details</summary>
  </>`);
  assert.deepEqual(
    result.findings.map((item) => item.tag),
    [
      'button',
      'input',
      'select',
      'textarea',
      'dialog',
      'div',
      'span',
      'summary',
    ],
  );
  assert.equal(result.findings[0].line, 2);
  assert.equal(result.findings[0].column, 5);
});

test('does not confuse semantic layout, hidden fields, component use, strings or comments with primitives', () => {
  const result = inspect(`// <button>example</button>
    const example = '<select/>';
    export const Page = () => <main><FeedbackForm><label>Name</label><Input/><SaveButton/>
      <input type="hidden"/><input type={'hidden'}/><nav><a href="/home">Home</a></nav>
      <table><tbody><tr><td>Data</td></tr></tbody></table><p>{example}</p>
    </FeedbackForm></main>`);
  assert.deepEqual(result.findings, []);
});

test('reports source positions after CRLF and non-ASCII JSX text', () => {
  const line = '  return <>订单 📦 <button>Save</button></>;';
  const result = inspect(['function Page() {', line, '}'].join('\r\n'));
  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].line, 2);
  assert.equal(result.findings[0].column, line.indexOf('<button>') + 1);
});

test('recognizes aliased and namespace primitive imports in direct Base UI render composition', () => {
  const result =
    inspect(`import { Button as Action } from '#components/ui/button';
    import * as UI from '../components/ui/input.js';
    export const Page = () => <>
      <Action render={<button/>}>Save</Action><UI.Input render={(<input/>)}/>
      <Action><button>Unwrapped child</button></Action>
      <Unknown render={<button/>}/>
    </>`);
  assert.deepEqual(
    result.findings.map((item) => item.tag),
    ['button', 'button'],
  );
});

test('accepts either branch of a conditional passed to a primitive render, but not its test', () => {
  const result = inspect(`import { Button } from '#components/ui/button';
    export const Page = ({ page }) => <>
      <Button render={page ? <a href="/x"/> : (<button type="button"/>)}/>
      <Button render={<div role="button"/> ? <a href="/x"/> : null}/>
      <Unknown render={page ? <a href="/x"/> : <button/>}/>
    </>`);
  assert.deepEqual(
    result.findings.map((item) => item.tag),
    ['div', 'button'],
  );
});

test('accepts a concealed file input opened by a Button, but not a visible one', () => {
  const result = inspect(`export const Page = () => <>
    <input type="file" hidden/><input type='file' hidden={true}/><input type="file" className="sr-only"/>
    <input type="file"/><input type="file" hidden={false}/><input type="file" className="not-sr-only"/>
    <input type="text" className="sr-only"/>
    <input type="file" className="sr-only sm:not-sr-only"/><input type="file" className="not-sr-only sr-only"/>
    <input type="file" className="sr-only sm:not-sr-only!"/><input type="file" className="sr-only !not-sr-only"/>
    <input type="file" className="sr-only md:hover:not-sr-only!"/>
  </>`);
  assert.deepEqual(
    result.findings.map((item) => `${item.tag}:${item.line}`),
    [
      'input:3',
      'input:3',
      'input:3',
      'input:4',
      'input:5',
      'input:5',
      'input:6',
      'input:6',
      'input:7',
    ],
  );
});

test('accepts a container whose click handler only stops propagation', () => {
  const result = inspect(`function stop(event) { event.stopPropagation(); }
    const halt = (event) => event.stopPropagation();
    export const Page = () => <>
      <div onClick={stop}/><div onClick={halt}/><span onClick={(event) => { event.stopPropagation(); }}/>
      <div onClick={(event) => { event.stopPropagation(); open(); }}/>
      <div onClick={(event) => other.stopPropagation()}/>
      <div onClick={stop} onPointerDown={drag}/>
    </>`);
  assert.deepEqual(
    result.findings.map((item) => item.line),
    [5, 6, 7],
  );
});

test('accepts pointer dragging on a separator, but not a separator acting on keys or clicks', () => {
  const result = inspect(`export const Page = () => <>
    <div role="separator" aria-orientation="vertical" onPointerDown={start} onClick={(event) => event.stopPropagation()}/>
    <div role="separator" onClick={fit}/>
    <div role="separator" tabIndex={0} onKeyDown={resize}/>
    <div role="slider" onPointerDown={start}/>
    <div onPointerDown={start}/>
  </>`);
  assert.deepEqual(
    result.findings.map((item) => item.line),
    [3, 4, 5, 6],
  );
});

test('accepts a canvas that only delegates keys from focusable descendants, but not a focusable, editable or clickable one', () => {
  const result = inspect(`export const Page = () => <>
    <div aria-label="Diagram" onFocus={track} onKeyDown={activate}/>
    <div tabIndex={0} onKeyDown={activate}/>
    <div role="application" onKeyDown={activate}/>
    <div onKeyDown={activate} onClick={open}/>
    <div contentEditable onKeyDown={submitOnEnter}/>
    <span contentEditable="plaintext-only" onKeyDown={submitOnEnter}/>
    <div {...focusProps} onKeyDown={activate}/>
  </>`);
  assert.deepEqual(
    result.findings.map((item) => item.line),
    [3, 4, 5, 6, 7, 8],
  );
});

test('does not treat similar paths or type-only imports as a primitive owner', () => {
  const result = inspect(`import { Button } from '#components/ui-fake/button';
    import type { Input } from '#components/ui/input';
    export const Page = () => <><Button render={<button/>}/><Input render={<input/>}/></>`);
  assert.equal(result.findings.length, 2);
});

test('accepts one adjacent JSX exception and reports it for review without exempting siblings', () => {
  const result = inspect(`export const Page = () => <>
    {/* ui-component-exception: Browser directory selection; docs/ui/pages/import.md */}
    <input type="file" webkitdirectory=""/><button>Save</button>
  </>`);
  assert.equal(result.accepted.length, 1);
  assert.equal(result.accepted[0].tag, 'input');
  assert.deepEqual(
    result.findings.map((item) => item.tag),
    ['button'],
  );
});

test('accepts an adjacent JavaScript comment for a narrowly scoped native adapter', () => {
  const result = inspect(`export const DirectoryInput = () => (
    // ui-component-exception: Browser directory picker adapter; docs/ui/pages/import.md
    <input type="file" />
  );`);
  assert.equal(result.accepted.length, 1);
  assert.deepEqual(result.findings, []);
});

test('accepts an adjacent multiline JSX comment expression', () => {
  const result = inspect(`export const Page = () => <>{
    /* ui-component-exception: Browser directory picker adapter */
  }
    <input type="file"/>
  </>`);
  assert.equal(result.accepted.length, 1);
  assert.equal(result.accepted[0].tag, 'input');
  assert.deepEqual(result.findings, []);
});

test('rejects empty, placeholder, stale and non-adjacent exception markers', () => {
  for (const reason of ['', 'TODO', 'N/A']) {
    const result = inspect(`export const Page = () => <>
      {/* ui-component-exception: ${reason} */}
      <button/>
    </>`);
    assert.equal(result.accepted.length, 0);
    assert.ok(result.findings.some((item) => item.tag === 'button'));
    assert.ok(result.findings.some((item) => item.tag === 'exception'));
  }
  const result = inspect(`export const Page = () => <>
    {/* ui-component-exception: An old adapter */}
    <Button/>
    <button/>
  </>`);
  assert.equal(result.accepted.length, 0);
  assert.equal(result.findings.length, 2);
});

test('rejects malformed JSX instead of returning a clean scan', () => {
  assert.throws(
    () => inspect('export const Page = () => <button'),
    /customer\.tsx/,
  );
});

test('preserves the boundary between JavaScript strings and real exception comments', () => {
  const result = inspect(`export const Page = () => <>
    {'/* ui-component-exception: This is display text, not authorization */'}
    <button/>
  </>`);
  assert.equal(result.accepted.length, 0);
  assert.deepEqual(
    result.findings.map((item) => item.tag),
    ['button'],
  );
});

test('treats comment-like JSX text as display content, never as an exception', () => {
  for (const marker of [
    '// ui-component-exception: Browser directory picker adapter',
    '/* ui-component-exception: Browser directory picker adapter */',
  ]) {
    for (const control of ['', '<button>Save</button>']) {
      const result = inspect(`export const Help = () => <pre>
        ${marker}
        ${control}
      </pre>`);
      assert.deepEqual(result.accepted, []);
      assert.deepEqual(
        result.findings.map((item) => item.tag),
        control ? ['button'] : [],
      );
    }
  }
});

test('does not transfer a stale JSX exception to a later or nested control', () => {
  for (const elements of [
    '<Input/><button>Save</button>',
    '<input type="hidden"/><button>Save</button>',
    '<div><button>Save</button></div>',
    '<><button>Save</button></>',
    '{label}<button>Save</button>',
    'Visible text<button>Save</button>',
    '<Button render={<button/>}/><button>Save</button>',
  ]) {
    const result = inspect(`import { Button } from '#components/ui/button';
      export const Page = () => <>
        {/* ui-component-exception: Browser directory picker adapter */}
        ${elements}
      </>`);
    assert.deepEqual(result.accepted, [], elements);
    assert.deepEqual(
      result.findings.map((item) => item.tag),
      ['button', 'exception'],
      elements,
    );
  }
});

test('does not transfer a JavaScript exception across intervening code', () => {
  const result = inspect(`export function Page() {
    // ui-component-exception: Browser directory picker adapter
    const value = 1; return <button>{value}</button>;
  }`);
  assert.deepEqual(result.accepted, []);
  assert.deepEqual(
    result.findings.map((item) => item.tag),
    ['button', 'exception'],
  );
});

test('reports native and shadcn Input date pickers with a date picker recommendation', () => {
  const result = inspect(`import { Input } from '#components/ui/input';
    import { Input as TextInput, InputGroupInput as GroupInput } from '../components/ui/input-group.js';
    import * as UI from '#components/ui/input';
    export const Page = () => <>
      <input type='date'/><input type={'date'}/><input type={\`DATE\`}/>
      <Input type='date'/><TextInput type={'date'}/><GroupInput type='date'/><UI.Input type='date'/>
    </>`);
  assert.deepEqual(
    result.findings.map((item) => [item.tag, item.type, item.line]),
    [
      ['input', 'date', 5],
      ['input', 'date', 5],
      ['input', 'date', 5],
      ['Input', 'date', 6],
      ['TextInput', 'date', 6],
      ['GroupInput', 'date', 6],
      ['UI.Input', 'date', 6],
    ],
  );
  for (const finding of result.findings) {
    assert.match(
      finding.replacement,
      /DatePicker \(#components\/date-picker\)/,
    );
    assert.match(finding.replacement, /calendar, popover and button/);
    assert.match(
      finding.replacement,
      /ui\.shadcn\.com\/docs\/components\/base\/date-picker/,
    );
    assert.doesNotMatch(finding.replacement, /Checkbox|Switch/);
  }
  assert.equal(result.findings[3].column, 7);
});

test('keeps the time of a native or shadcn datetime-local input in its recommendation', () => {
  const result = inspect(`import { Input } from '#components/ui/input';
    export const Page = () => <><input type='datetime-local'/><Input type={'datetime-local'}/></>`);
  assert.deepEqual(
    result.findings.map((item) => item.type),
    ['datetime-local', 'datetime-local'],
  );
  for (const finding of result.findings) {
    assert.match(finding.replacement, /Input type='time'/);
    assert.match(finding.replacement, /keep the time/);
  }
});

test('does not let a primitive render prop hide a native date input', () => {
  const result = inspect(`import { Input } from '#components/ui/input';
    import { Button } from '#components/ui/button';
    export const Page = () => <>
      <Input render={<input type='date'/>}/><Button render={<input type='datetime-local'/>}/>
      <Input render={<input/>}/>
    </>`);
  assert.deepEqual(
    result.findings.map((item) => [item.tag, item.type]),
    [
      ['input', 'date'],
      ['input', 'datetime-local'],
    ],
  );
});

test('accepts date picker compositions, ordinary inputs, time inputs and undeclared wrappers', () => {
  const result = inspect(`import { Input } from '#components/ui/input';
    import { Calendar } from '#components/ui/calendar';
    import { Popover, PopoverContent, PopoverTrigger } from '#components/ui/popover';
    import { InputGroup, InputGroupInput } from '#components/ui/input-group';
    import { DatePicker } from '#components/date-picker';
    import { Input as Other } from '#components/fields/input';
    export const Page = ({ kind }) => <>
      <DatePicker value={date} onChange={setDate}/>
      <Popover><PopoverTrigger render={<Input value={text}/>}/><PopoverContent><Calendar mode='single'/></PopoverContent></Popover>
      <InputGroup><InputGroupInput value={text}/></InputGroup>
      <Input/><Input type='text'/><Input type='time'/><Input type='month'/><Input type={kind}/>
      <input type='hidden'/><Other type='date'/><Unknown type='date'/>
    </>`);
  assert.deepEqual(result.findings, []);
});

test('reviews a justified exception for a date input and rejects a stale one', () => {
  const accepted = inspect(`import { Input } from '#components/ui/input';
    export const Page = () => <>
      {/* ui-component-exception: Native date for a kiosk browser; docs/ui/pages/kiosk.md */}
      <Input type='date'/>
      <input type='date'/>
    </>`);
  assert.deepEqual(
    accepted.accepted.map((item) => [item.tag, item.type]),
    [['Input', 'date']],
  );
  assert.deepEqual(
    accepted.findings.map((item) => [item.tag, item.type]),
    [['input', 'date']],
  );
});

function fixture(t) {
  const directory = mkdtempSync(resolve(tmpdir(), 'nb-ui-components-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  function write(name, content) {
    const path = resolve(directory, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
  }
  write('package.json', '{}');
  mkdirSync(resolve(directory, 'node_modules/@nocobase'), { recursive: true });
  symlinkSync(
    skillPackage,
    resolve(directory, 'node_modules/@nocobase/app-skills'),
    'dir',
  );
  return {
    directory,
    write,
    run: (...args) =>
      spawnSync(process.execPath, [checker, '--root', directory, ...args], {
        encoding: 'utf8',
      }),
  };
}

test('CLI passes displayed markers but fails controls behind stale exceptions', (t) => {
  const app = fixture(t);
  app.write(
    'client/help.tsx',
    `export const Help = () => <pre>
    // ui-component-exception: Browser directory picker adapter
  </pre>`,
  );
  const help = app.run();
  assert.equal(help.status, 0, help.stdout);
  assert.match(help.stdout, /0 findings; 0 exceptions/);

  app.write(
    'client/adapter.tsx',
    `export const Page = () => <>
    {/* ui-component-exception: Browser directory picker adapter */}
    <Input/><button>Save</button>
  </>`,
  );
  const stale = app.run();
  assert.equal(stale.status, 1, stale.stdout);
  assert.match(stale.stdout, /<button>:/);
  assert.match(stale.stdout, /<exception>:/);
  assert.match(stale.stdout, /2 findings; 0 exceptions/);
});

test('CLI fails a native or shadcn date input with its location and date picker advice', (t) => {
  const app = fixture(t);
  app.write(
    'client/pages/native.tsx',
    `export const Page = () => <input type='date'/>`,
  );
  app.write(
    'client/pages/shadcn.tsx',
    `import { Input } from '#components/ui/input';
export const Page = () => <>
  <Input type='date'/>
  <Input type='datetime-local'/>
</>`,
  );
  const result = app.run();
  assert.equal(result.status, 1, result.stderr);
  assert.match(
    result.stdout,
    /client\/pages\/native\.tsx:1:27 <input type="date">: use the application's DatePicker/,
  );
  assert.match(
    result.stdout,
    /client\/pages\/shadcn\.tsx:3:3 <Input type="date">: use the application's DatePicker/,
  );
  assert.match(
    result.stdout,
    /client\/pages\/shadcn\.tsx:4:3 <Input type="datetime-local">: .*Input type='time'/,
  );
  assert.match(result.stdout, /3 findings; 0 exceptions/);

  app.write(
    'client/pages/native.tsx',
    `import { DatePicker } from '#components/date-picker';
export const Page = () => <DatePicker value={undefined} onChange={() => {}}/>`,
  );
  app.write(
    'client/pages/shadcn.tsx',
    `import { Input } from '#components/ui/input';
export const Page = () => <Input type='time'/>`,
  );
  const fixed = app.run();
  assert.equal(fixed.status, 0, fixed.stdout);
  assert.match(fixed.stdout, /Scanned 2 source files;.*0 findings/);

  app.write(
    'client/pages/broken.tsx',
    `export const Page = () => <Input type='date'`,
  );
  const broken = app.run();
  assert.equal(broken.status, 2, broken.stdout);
  assert.match(broken.stderr, /check incomplete/);
});

test('CLI scans application and plugin business components while excluding primitives, tests and generated directories', (t) => {
  const app = fixture(t);
  app.write('client/pages/index.tsx', 'export const Page = () => <Button/>');
  app.write(
    'client/components/save-button.tsx',
    'export const SaveButton = () => <button/>',
  );
  for (const name of [
    'client/components/ui/button.tsx',
    'client/__tests__/page.tsx',
    'client/field.test.tsx',
    'client/demo.stories.tsx',
    'dist/page.tsx',
    'client/generated/page.tsx',
    'client/vendor/page.tsx',
  ]) {
    app.write(name, 'export const Component = () => <button/>');
  }
  const result = app.run();
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stdout, /client\/components\/save-button.tsx:1:/);
  assert.match(result.stdout, /Scanned 2 source files;.*1 findings/);
  const scoped = app.run('client/pages/index.tsx');
  assert.equal(scoped.status, 0, scoped.stderr);
  assert.match(scoped.stdout, /Scanned 1 source files/);
});

test('CLI reports skipped inputs and rejects missing paths, traversal, and invalid options', (t) => {
  const app = fixture(t);
  app.write(
    'client/components/ui/button.tsx',
    'export const Button = () => <button/>',
  );
  const skipped = app.run('client/components/ui/button.tsx');
  assert.equal(skipped.status, 0);
  assert.match(skipped.stdout, /Scanned 0 source files; skipped 1 paths/);
  for (const args of [
    ['client/missing.tsx'],
    ['../outside'],
    ['--unknown'],
    ['--root'],
  ]) {
    const result = app.run(...args);
    assert.equal(result.status, 2, result.stdout);
    assert.match(result.stderr, /check incomplete/);
  }
});

test('distributed script resolves its parser through the installed Skills package', (t) => {
  const app = fixture(t);
  app.write('client/pages/index.tsx', 'export const Page = () => <Input/>');
  app.write(
    '.agents/skills/nocobase-app-development/scripts/check-ui-components.mjs',
    readFileSync(checker),
  );
  const result = spawnSync(
    process.execPath,
    [
      resolve(
        app.directory,
        '.agents/skills/nocobase-app-development/scripts/check-ui-components.mjs',
      ),
      '--root',
      app.directory,
    ],
    { encoding: 'utf8', cwd: tmpdir() },
  );
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /0 findings; 0 exceptions/);
});

test('CLI executes through the mirrored Claude skill symlink and reports native exceptions', (t) => {
  const app = fixture(t);
  app.write(
    'client/adapter.tsx',
    `export const Input = () => (
    // ui-component-exception: Native browser adapter; docs/ui/pages/import.md
    <input type="file"/>
  );`,
  );
  const target =
    '.agents/skills/nocobase-app-development/scripts/check-ui-components.mjs';
  app.write(target, readFileSync(checker));
  mkdirSync(resolve(app.directory, '.claude/skills'), { recursive: true });
  symlinkSync(
    '../../.agents/skills/nocobase-app-development',
    resolve(app.directory, '.claude/skills/nocobase-app-development'),
    'dir',
  );
  const result = spawnSync(
    process.execPath,
    [
      resolve(
        app.directory,
        '.claude/skills/nocobase-app-development/scripts/check-ui-components.mjs',
      ),
      '--root',
      app.directory,
    ],
    { encoding: 'utf8' },
  );
  assert.equal(result.status, 0, result.stderr);
  assert.match(
    result.stdout,
    /REVIEW EXCEPTION <input>: Native browser adapter/,
  );
  assert.match(
    result.stdout,
    /Scanned 1 source files;.*1 exceptions requiring review/,
  );
});

test('rejects a plain form that bypasses the route overlay discard question, a FeedbackForm without saved values and a draft-based dirty', () => {
  const result = inspect(`import { useForm } from 'react-hook-form';
    import { RouteDialog } from '#components/route-dialog';
    import { FeedbackForm } from '#components/feedback-form';
    export const Edit = () => <RouteDialog title='Edit' dirty={storageFailed ? isDirty : undefined}>
      <form id='repair' onSubmit={save}><Input {...form.register('name')}/></form>
      <FeedbackForm id='other' onSubmit={save}/>
      <FeedbackForm id='ok' values={form.getValues} savedValues={saved} onSubmit={save}/>
      <form role='search'><Input aria-label='Find'/></form>
    </RouteDialog>`);
  assert.deepEqual(
    result.findings.map((item) => [item.tag, item.line]),
    [
      ['RouteDialog', 4],
      ['form', 5],
      ['FeedbackForm', 6],
    ],
  );
  assert.match(
    result.findings[1].replacement,
    /FeedbackForm.*savedValues.*T3\.9/,
  );
  assert.match(
    result.findings[2].replacement,
    /values=\{form\.getValues\}.*savedValues/,
  );
  assert.match(result.findings[0].replacement, /never derive it from a draft/);
});

test('lets no exception marker waive the discard question of a create or edit form', () => {
  const result = inspect(`import { useForm } from 'react-hook-form';
    export const Edit = () => <>
      {/* ui-component-exception: the draft is kept, so no discard prompt is needed */}
      <form onSubmit={save}/>
    </>`);
  assert.deepEqual(
    result.findings.map((item) => item.tag),
    ['form', 'exception'],
  );
  assert.deepEqual(result.accepted, []);
});

test('rejects OwnDiscardQuestion in a file that asks no question of its own', () => {
  assert.deepEqual(
    inspect(
      `export const Page = () => <RouteChildPage><OwnDiscardQuestion/></RouteChildPage>`,
    ).findings.map((item) => item.tag),
    ['OwnDiscardQuestion'],
  );
  assert.deepEqual(
    inspect(`import { useNavigationGuard } from '@nocobase/app-client';
      export const Page = () => { useNavigationGuard(() => !dirty || ask()); return <OwnDiscardQuestion/>; }`)
      .findings,
    [],
  );
  // A namespace import of the application client counts as well.
  assert.deepEqual(
    inspect(`import * as App from '@nocobase/app-client';
      export const Page = () => { App.useNavigationGuard(() => !dirty || ask()); return <OwnDiscardQuestion/>; }`)
      .findings,
    [],
  );
  assert.deepEqual(
    inspect(`import * as Local from './local-guard';
      export const Page = () => { Local.useNavigationGuard(ask); return <OwnDiscardQuestion/>; }`).findings.map(
      (item) => item.tag,
    ),
    ['OwnDiscardQuestion'],
  );
  // A comment, or a hook of the same name from elsewhere, does not count.
  assert.deepEqual(
    inspect(`import { useNavigationGuard } from './local-guard';
      // useNavigationGuard(ask)
      export const Page = () => { useNavigationGuard(ask); return <OwnDiscardQuestion/>; }`).findings.map(
      (item) => item.tag,
    ),
    ['OwnDiscardQuestion'],
  );
});

test('resolves a guard passed by name in its own scope, so a same-named guard of another component lends nothing', () => {
  // Two components each declare `guard`: the one that only blocks during a save cannot borrow the other's reads.
  const result =
    inspect(`import { useNavigationGuard } from '@nocobase/app-client';
    import { RouteDrawer } from '#components/route-drawer';
    export function Asking() {
      const guard = () => !dirty || ask();
      useNavigationGuard(guard);
      return <RouteDrawer><OwnDiscardQuestion/><FeedbackForm onSubmit={save}/></RouteDrawer>;
    }
    export function Saving() {
      const guard = () => !submitting;
      useNavigationGuard(guard);
      return <RouteDrawer><OwnDiscardQuestion/><FeedbackForm onSubmit={save}/></RouteDrawer>;
    }`);
  assert.deepEqual(
    result.findings.map((item) => [item.tag, item.line]),
    [
      ['OwnDiscardQuestion', 11],
      ['FeedbackForm', 11],
    ],
  );
  // The nearest declaration wins: an inner `guard` shadows an outer one, in either direction.
  assert.deepEqual(
    inspect(`import { useNavigationGuard } from '@nocobase/app-client';
      const guard = () => !dirty;
      export function Page() {
        const guard = () => !submitting;
        useNavigationGuard(guard);
        return <OwnDiscardQuestion/>;
      }`).findings.map((item) => item.tag),
    ['OwnDiscardQuestion'],
  );
  assert.deepEqual(
    inspect(`import { useNavigationGuard } from '@nocobase/app-client';
      const guard = () => !submitting;
      export function Page() {
        const guard = () => !dirty || ask();
        useNavigationGuard(guard);
        return <OwnDiscardQuestion/>;
      }`).findings,
    [],
  );
  // A guard declared in an enclosing scope of the file still counts.
  assert.deepEqual(
    inspect(`import { useNavigationGuard } from '@nocobase/app-client';
      function guard() { return !dirty || ask(); }
      export function Page() { useNavigationGuard(guard); return <OwnDiscardQuestion/>; }`)
      .findings,
    [],
  );
});

test('rejects a draft-keeping full page that yields the question to a guard which only blocks during a save', () => {
  // The first-generation counterexample: a useState form on a RouteChildPage that keeps a local draft, renders
  // OwnDiscardQuestion and guards only the running save. Both the declaration and the uncompared FeedbackForm fail.
  const result =
    inspect(`import { OwnDiscardQuestion } from '#components/discard-guard';
    import { FeedbackForm } from '#components/feedback-form';
    import { useNavigationGuard } from '@nocobase/app-client';
    import { RouteChildPage } from '#components/route-child-page';
    import { PageContainer } from '#components/page-container';
    export const Edit = () => {
      const [values, setValues] = useState(() => readDraft() ?? saved);
      useNavigationGuard(() => !submission.submitting || savedRef.current);
      return <RouteChildPage><PageContainer>
        {!storageFailed ? <OwnDiscardQuestion /> : null}
        <FeedbackForm onSubmit={save}><Input value={values.name} onChange={change}/></FeedbackForm>
      </PageContainer></RouteChildPage>;
    }`);
  assert.deepEqual(
    result.findings.map((item) => [item.tag, item.line]),
    [
      ['OwnDiscardQuestion', 10],
      ['FeedbackForm', 11],
    ],
  );
  assert.match(result.findings[0].replacement, /kept draft, never replaces/);
  assert.match(result.findings[1].replacement, /values=\{\(\) => values\}/);
  // A guard declared under a name is read through its declaration.
  assert.deepEqual(
    inspect(`import { useNavigationGuard } from '@nocobase/app-client';
      const guard = () => !submitting;
      export const Page = () => { useNavigationGuard(guard); return <OwnDiscardQuestion/>; }`).findings.map(
      (item) => item.tag,
    ),
    ['OwnDiscardQuestion'],
  );
  assert.deepEqual(
    inspect(`import { useNavigationGuard } from '@nocobase/app-client';
      function guard() { return !controller.dirty || controller.ask(); }
      export const Page = () => { useNavigationGuard(guard); return <OwnDiscardQuestion/>; }`)
      .findings,
    [],
  );
});

test('compares every FeedbackForm in a route overlay, unless the file asks its own question', () => {
  // useState forms count as much as React Hook Form ones.
  assert.deepEqual(
    inspect(`import { RouteDrawer } from '#components/route-drawer';
      export const Edit = () => <RouteDrawer><FeedbackForm onSubmit={save}/></RouteDrawer>`).findings.map(
      (item) => item.tag,
    ),
    ['FeedbackForm'],
  );
  assert.deepEqual(
    inspect(`import { RouteDrawer } from '#components/route-drawer';
      export const Edit = () => <RouteDrawer><FeedbackForm values={() => values} savedValues={saved} onSubmit={save}/></RouteDrawer>`)
      .findings,
    [],
  );
  // Asking its own question: a guard reading the unsaved state, the application's page-leave hook, or a
  // beforeClose reading it. A beforeClose that only waits for a save does not count.
  for (const own of [
    `import { useNavigationGuard } from '@nocobase/app-client';
      export const Edit = () => { useNavigationGuard(() => !dirty || ask()); return <RouteDrawer><FeedbackForm onSubmit={save}/></RouteDrawer>; }`,
    `import { useSettingsLeave } from './hooks.js';
      export const Edit = () => { const leave = useSettingsLeave(dirty, busy); return <RouteDrawer>{leave.dialog}<FeedbackForm onSubmit={save}/></RouteDrawer>; }`,
    `export const Edit = () => <RouteDrawer beforeClose={() => !dirty}><FeedbackForm onSubmit={save}/></RouteDrawer>`,
  ])
    assert.deepEqual(
      inspect(`import { RouteDrawer } from '#components/route-drawer';\n${own}`)
        .findings,
      [],
    );
  assert.deepEqual(
    inspect(`import { RouteDrawer } from '#components/route-drawer';
      export const Edit = () => <RouteDrawer beforeClose={() => !locked()}><FeedbackForm onSubmit={save}/></RouteDrawer>`).findings.map(
      (item) => item.tag,
    ),
    ['FeedbackForm'],
  );
  // A leave hook imported but never called, or one from a package, does not count.
  assert.deepEqual(
    inspect(`import { RouteDrawer } from '#components/route-drawer';
      import { usePageLeave } from 'some-package';
      export const Edit = () => { usePageLeave(); return <RouteDrawer><FeedbackForm onSubmit={save}/></RouteDrawer>; }`).findings.map(
      (item) => item.tag,
    ),
    ['FeedbackForm'],
  );
});

test('leaves tool FeedbackForms and the implementation of FeedbackForm alone', () => {
  assert.deepEqual(
    inspect(`import { useForm } from 'react-hook-form';
      import { PageContainer } from '#components/page-container';
      export const Tool = () => <PageContainer><FeedbackForm onSubmit={run}/></PageContainer>`)
      .findings,
    [],
  );
  assert.deepEqual(
    inspect(`import { useForm } from 'react-hook-form';
      export function FeedbackForm() { return <form noValidate/>; }`).findings,
    [],
  );
});

test('reads the spread props of a FeedbackForm, and reports values it cannot confirm instead of passing them', () => {
  const result = inspect(`import { useForm } from 'react-hook-form';
    import { RouteDialog } from '#components/route-dialog';
    import { FeedbackForm } from '#components/feedback-form';
    const compared = { values: form.getValues, savedValues: saved };
    const partial = { values: form.getValues };
    export const Edit = ({ formProps }) => <RouteDialog title='Edit'>
      <FeedbackForm id='a' {...compared} onSubmit={save}/>
      <FeedbackForm id='b' {...{ values: form.getValues, ...{ savedValues: saved } }} onSubmit={save}/>
      <FeedbackForm id='c' {...partial} savedValues={saved} onSubmit={save}/>
      <FeedbackForm id='d' {...partial} onSubmit={save}/>
      <FeedbackForm id='e' {...formProps} onSubmit={save}/>
      <FeedbackForm id='f' {...useFormProps()} values={form.getValues} onSubmit={save}/>
    </RouteDialog>`);
  assert.deepEqual(
    result.findings.map((item) => [item.tag, item.line]),
    [
      ['FeedbackForm', 10],
      ['FeedbackForm', 11],
      ['FeedbackForm', 12],
    ],
  );
  assert.match(result.findings[0].replacement, /values=\{form\.getValues\}/);
  assert.doesNotMatch(result.findings[0].replacement, /spread/);
  assert.match(result.findings[1].replacement, /spread.*cannot confirm/);
  assert.match(result.findings[2].replacement, /spread.*cannot confirm/);
});

test('credits a form only with the question of its own component, a component rendering it or a hook it calls', () => {
  const tags = (source) =>
    inspect(`import { RouteDrawer } from '#components/route-drawer';
      import { useNavigationGuard } from '@nocobase/app-client';
      ${source}`).findings.map((item) => [item.tag, item.line]);
  // Another form's guard or beforeClose in the same file does not lend its question.
  assert.deepEqual(
    tags(`function Asking() { useNavigationGuard(() => !dirty || ask()); return <FeedbackForm onSubmit={save}/>; }
      function Closing() { return <RouteDrawer beforeClose={() => !dirty}><FeedbackForm onSubmit={save}/></RouteDrawer>; }
      export const Other = () => <RouteDrawer><FeedbackForm onSubmit={save}/></RouteDrawer>;`),
    [['FeedbackForm', 5]],
  );
  // A component that renders the form, a hook of this file the form calls, or one the renderer calls, does.
  assert.deepEqual(
    tags(`function Form() { return <FeedbackForm onSubmit={save}/>; }
      export function Page() { useNavigationGuard(() => !dirty || ask()); return <RouteDrawer><Form/></RouteDrawer>; }
      function useEditLeave(dirty) { useNavigationGuard(() => !dirty || ask()); }
      function Hooked() { useEditLeave(dirty); return <FeedbackForm onSubmit={save}/>; }
      function useOuterLeave() { useEditLeave(dirty); }
      function Inner() { return <FeedbackForm onSubmit={save}/>; }
      export function Outer() { useOuterLeave(); return <RouteDrawer><Inner/></RouteDrawer>; }`),
    [],
  );
  // OwnDiscardQuestion counts the guard of its component, a component rendering it or a form component it renders,
  // never an unrelated component's.
  assert.deepEqual(
    tags(`function Form() { useNavigationGuard(() => !dirty || ask()); return <FeedbackForm onSubmit={save}/>; }
      export const Shell = () => <RouteDrawer><OwnDiscardQuestion/><Form/></RouteDrawer>;
      export const Stray = () => <RouteDrawer><OwnDiscardQuestion/></RouteDrawer>;`),
    [['OwnDiscardQuestion', 5]],
  );
});

test('reads what a guard does from its identifiers, never from comments or strings', () => {
  const tags = (source) =>
    inspect(`import { RouteDrawer } from '#components/route-drawer';
      import { useNavigationGuard } from '@nocobase/app-client';
      ${source}`).findings.map((item) => item.tag);
  for (const guard of [
    `useNavigationGuard(() => /* dirty */ !submitting)`,
    `useNavigationGuard(() => !submitting || log('unsaved changes'))`,
    `useNavigationGuard(() => !submitting || log(\`changed \${count}\`))`,
  ])
    assert.deepEqual(
      tags(
        `export const Edit = () => { ${guard}; return <RouteDrawer><OwnDiscardQuestion/><FeedbackForm onSubmit={save}/></RouteDrawer>; }`,
      ),
      ['OwnDiscardQuestion', 'FeedbackForm'],
    );
  assert.deepEqual(
    tags(`export const Edit = () => <RouteDrawer beforeClose={() => {
        // ask when dirty
        return !locked();
      }}><FeedbackForm onSubmit={save}/></RouteDrawer>`),
    ['FeedbackForm'],
  );
  // A guard passed by name is read through its declaration, not its name; so is either branch of a conditional.
  assert.deepEqual(
    tags(`const dirtyGuard = () => !submitting;
      export const Edit = () => { useNavigationGuard(dirtyGuard); return <RouteDrawer><OwnDiscardQuestion/></RouteDrawer>; }`),
    ['OwnDiscardQuestion'],
  );
  assert.deepEqual(
    tags(`class Leave { dirty = false; guard = () => !this.dirty || this.ask(); }
      export function useLeave() { const [controller] = useState(() => new Leave());
        useNavigationGuard(boundary ? () => true : controller.guard);
        return <OwnDiscardQuestion/>; }`),
    [],
  );
});

test("resolves a guard's object in its own scope, so another component's same-named member lends nothing", () => {
  const tags = (source) =>
    inspect(`import { RouteDrawer } from '#components/route-drawer';
      import { useNavigationGuard } from '@nocobase/app-client';
      ${source}`).findings.map((item) => [item.tag, item.line]);
  // Object literals, class instances and the results of hooks declared here: only the save-only one is reported.
  assert.deepEqual(
    tags(`class Leave { dirty = false; guard = () => !this.dirty || this.ask(); }
      class Saving { guard = () => !this.submitting; }
      function useDirtyLeave() { const controller = new Leave(); return { guard: controller.guard }; }
      const useSaveOnly = () => ({ guard: () => !submitting });
      export function Asking() { const controller = new Leave(); useNavigationGuard(controller.guard); return <RouteDrawer><OwnDiscardQuestion/></RouteDrawer>; }
      export function Blocking() { const controller = new Saving(); useNavigationGuard(controller.guard); return <RouteDrawer><OwnDiscardQuestion/></RouteDrawer>; }
      export function Literal() { const controller = { guard: () => !submitting }; useNavigationGuard(controller.guard); return <RouteDrawer><OwnDiscardQuestion/></RouteDrawer>; }
      export function Hooked() { const controller = useDirtyLeave(); useNavigationGuard(controller.guard); return <RouteDrawer><OwnDiscardQuestion/></RouteDrawer>; }
      export function SaveHook() { const controller = useSaveOnly(); useNavigationGuard(controller.guard); return <RouteDrawer><OwnDiscardQuestion/></RouteDrawer>; }`),
    [
      ['OwnDiscardQuestion', 8],
      ['OwnDiscardQuestion', 9],
      ['OwnDiscardQuestion', 11],
    ],
  );
  // An object this file cannot resolve, such as an imported hook's result, falls back to every member of that name.
  assert.deepEqual(
    tags(`import { useLeave } from './leave';
      class Leave { dirty = false; guard = () => !this.dirty || this.ask(); }
      export function Page() { const controller = useLeave(); useNavigationGuard(controller.guard); return <RouteDrawer><OwnDiscardQuestion/></RouteDrawer>; }`),
    [],
  );
});

test('reports row actions outside one RowActions menu, a visible actions header and a pinned actions column', () => {
  const result = inspect(`
    function UserButtons({ user }) {
      return <Button variant='outline' size='xs'>Disable</Button>;
    }
    export const columns = [
      { id: 'actions', header: t('users.actions'), cell: ({ row }) => <UserButtons user={row.original} /> },
      { id: 'actions', header: () => <span className='sr-only'>{t('a')}</span>, meta: { className: 'sticky right-0' },
        cell: ({ row }) => <RowActions label='x' actions={[]} /> },
    ];`);
  assert.deepEqual(
    result.findings.map((item) => [item.tag, item.line]),
    [
      ['actions column', 6],
      ['actions column', 3],
      ['actions column', 7],
    ],
  );
  assert.match(result.findings[0].replacement, /sr-only/);
  assert.match(result.findings[1].replacement, /RowActions/);
  assert.match(result.findings[2].replacement, /scrolls with the table/);
});

test('accepts RowActions reached through a component of the same file, and a cell built elsewhere', () => {
  const result = inspect(`
    function UserActions({ user }) {
      return <RowActions label={user.name} actions={[{ key: 'disable', label: 'Disable' }]} />;
    }
    export const columns = [
      { id: 'actions', header: () => <span className='sr-only'>Actions</span>, cell: ({ row }) => <UserActions user={row.original} /> },
      { id: 'actions', cell: ({ row }) => <ImportedActions row={row} /> },
    ];`);
  assert.deepEqual(result.findings, []);
});

test('reports a control beside RowActions in the cell or in a component of the same file', () => {
  const result = inspect(`
    const columns = [{
      id: 'actions',
      header: () => <span className='sr-only'>Actions</span>,
      cell: () => <><Button>Open</Button><RowActions label='Actions' actions={[]} /></>,
    }];
    function ModuleActions({ module }) {
      return (
        <div>
          <Button variant='outline'>Install</Button>
          <RowActions label={module.name} actions={[{ key: 'remove', label: 'Remove', destructive: true }]} />
        </div>
      );
    }
    const moduleColumns = [
      { id: 'actions', header: () => <span className='sr-only'>Actions</span>, cell: ({ row }) => <ModuleActions module={row.original} /> },
    ];`);
  assert.deepEqual(
    result.findings.map((item) => [item.tag, item.line]),
    [
      ['actions column', 5],
      ['actions column', 10],
    ],
  );
  assert.match(result.findings[0].replacement, /exposed/);
});

test('accepts links passed as a RowAction render, built inline or in a function of the same file, and confirmation dialogs', () => {
  const result = inspect(`
    function actionsFor(project) {
      return [{ key: 'edit', label: 'Edit', render: <Link to={project.id} /> }];
    }
    function ProjectActions({ project }) {
      return (
        <>
          <RowActions label={project.name} actions={actionsFor(project)} />
          <AlertDialog><AlertDialogFooter><Button>Delete</Button></AlertDialogFooter></AlertDialog>
        </>
      );
    }
    const columns = [
      { id: 'actions', header: () => <span className='sr-only'>Actions</span>, cell: ({ row }) => <ProjectActions project={row.original} /> },
      { id: 'actions', header: () => <span className='sr-only'>Actions</span>,
        cell: ({ row }) => <RowActions label='x' exposed={['open']} actions={[{ key: 'open', label: 'Open', render: (<a href={row.original.url} />) }]} /> },
    ];`);
  assert.deepEqual(result.findings, []);
});

test('reports hard-coded colors in class lists and styles, never in content strings (F1)', () => {
  const result = inspect(`const label = 'bg-red-100 #fff';
    export const Page = () => <div className='bg-red-100 hover:text-white bg-[#fafafa] bg-muted text-muted-foreground border-border'
      style={{ color: 'rgb(0 0 0)', background: 'var(--card)' }}>
      <span className={cn('text-blue-600/80', active && 'ring-primary')}>{label}</span><p>text-red-500</p>
    </div>`);
  assert.deepEqual(
    result.findings.map((item) => `${item.tag}:${item.type}`),
    [
      'class:bg-red-100',
      'class:hover:text-white',
      'class:bg-[#fafafa]',
      'style:color',
      'class:text-blue-600/80',
    ],
  );
  assert.match(result.findings[0].replacement, /F1/u);
});

test('reports arbitrary font size, spacing, radius and shadow values, not widths or variables (F2, F3, F4)', () => {
  const result = inspect(
    `export const Page = () => <div className='text-[13px] p-[7px] gap-x-[5px] rounded-t-[5px] shadow-[0_1px_2px_black] w-[320px] max-w-[min(var(--a),10px)] text-(--x) text-sm p-4 rounded-lg'/>`,
  );
  assert.deepEqual(
    result.findings.map((item) => item.type),
    [
      'text-[13px]',
      'p-[7px]',
      'gap-x-[5px]',
      'rounded-t-[5px]',
      'shadow-[0_1px_2px_black]',
    ],
  );
  assert.match(result.findings[0].replacement, /F2/u);
  assert.match(result.findings[2].replacement, /F3/u);
  assert.match(result.findings[3].replacement, /F4/u);
});

test('reports icon libraries other than lucide-react (F5)', () => {
  const result = inspect(`import { HomeIcon } from '@heroicons/react/24/solid';
    import { FaUser } from 'react-icons/fa';
    import { HomeIcon as Home } from 'lucide-react';
    export const Page = () => <Home/>;`);
  assert.deepEqual(
    result.findings.map((item) => `${item.tag}:${item.type}`),
    ['import:@heroicons/react/24/solid', 'import:react-icons/fa'],
  );
});

test('reports the Badge primitive on a business page, but not in a shared StatusBadge (T1.4)', () => {
  const page = inspect(`import { Badge } from '#components/ui/badge';
    export const Page = () => <Badge variant='default'>Active</Badge>;`);
  assert.deepEqual(
    page.findings.map((item) => item.tag),
    ['Badge'],
  );
  assert.match(page.findings[0].replacement, /StatusBadge/u);
  const shared = inspectSource(
    parser,
    `import { Badge } from '#components/ui/badge';
    export function StatusBadge(props) { return <Badge {...props}/>; }`,
    resolve(root, 'client/components/status-badge.tsx'),
    root,
  );
  assert.deepEqual(shared.findings, []);
});

test('reports native browser validation on inputs, keeping aria-required and an explicit false (V1)', () => {
  const result = inspect(`import { Input } from '#components/ui/input';
    import { Textarea } from '#components/ui/textarea';
    export const Page = () => <>
      <Input required/><Input pattern='[0-9]+'/><Textarea minLength={2}/><input type='number' min={1} max={9}/>
      <Input aria-required='true'/><Input required={false}/><Input maxLength={100}/>
    </>;`);
  assert.deepEqual(
    result.findings
      .filter((item) => item.type)
      .map((item) => `${item.tag}:${item.type}`),
    [
      'Input:required',
      'Input:pattern',
      'Textarea:minLength',
      'input:min',
      'input:max',
    ],
  );
  assert.match(result.findings.find((item) => item.type).replacement, /V1/u);
});

test('accepts an exception marker for a styling finding, as for a native control', () => {
  const result = inspect(`export const Page = () => (
    // ui-component-exception: brand color required by the customer's printed form
    <div className='bg-[#c8102e]'/>
  );`);
  assert.deepEqual(result.findings, []);
  assert.equal(result.accepted.length, 1);
});

test('reports repeated business records and their hand-styled status independently', () => {
  const result = inspect(`export function Overview() {
    return <section>{notes.map(note => (
      <Card key={note.id}>
        {note.title}
        <span className="bg-primary/10 text-xs text-primary">{note.status}</span>
      </Card>
    ))}</section>;
  }`);
  assert.deepEqual(
    result.findings.map(({ tag, line }) => [tag, line]),
    [
      ['span', 5],
      ['Card', 3],
    ],
  );
  assert.match(result.findings[0].replacement, /StatusBadge.*list\.tsx/);
  assert.match(result.findings[1].replacement, /DataTable.*list\.tsx/);
  for (const tag of ['li', 'article', 'div']) {
    const source = `const list = rows.map(({id, name}) => { return <${tag} key={id}>{name}</${tag}>; })`;
    assert.equal(inspect(source).findings.length, 1);
    assert.equal(
      inspect(`${source}; const Page = () => <DataTable/>`).findings.length,
      0,
    );
  }
});

test('keeps navigation, choices, tags, field groups, detail lines and timelines out of record lists', () => {
  const result = inspect(`export const Page = () => <>
    <nav>{items.map(x => <li key={x.id}>{x.title}</li>)}</nav>
    {options.map(x => <div key={x.id}>{x.name}</div>)}
    {tags.map(tag => <li key={tag.id}>{tag.name}</li>)}
    {items.map(x => <div key={x.value}>{x.label}</div>)}
    <FeedbackForm>{lines.map(x => <li key={x.id}>{x.title}</li>)}</FeedbackForm>
    <ol>{changes.map(x => <li key={x.id}>{x.fromStatus} → {x.toStatus}</li>)}</ol>
    <div className="bg-muted text-xs text-muted-foreground">{count}</div>
    <span className="size-7 rounded-full bg-primary text-xs text-primary-foreground">{state ? 1 : 2}</span>
  </>`);
  assert.deepEqual(result.findings, []);
});

test('distinguishes action hints, timelines and relation definitions from the records they describe', () => {
  const result = inspect(`const Page = () => <>
    {blocked.map(x => <li key={x.name}>{x.title}{x.blockers.map(reason)}</li>)}
    {detail.available.map(x => <li key={x.name}>{x.allowed}{x.blockers.map(reason)}</li>)}
    <ol>{history.map(({id, actorId, at, from, event}) => <li key={id}>{from} → {event.result.state}</li>)}</ol>
    <ol>{entries.map(x => <li key={x.key}>{x.node}</li>)}</ol>
    {entity.relations.map(x => <section key={x.name}>{x.many ? x.target : x.name}</section>)}
    {blocked.map(x => <li key={x.id}>{x.title}{x.blockers.map(reason)}</li>)}
    {entries.map(x => <li key={x.key}>{x.node}{x.status}</li>)}
    {entity.relations.map(x => <section key={x.id}>{x.name}{x.many ? x.target : x.name}</section>)}
  </>`);
  assert.deepEqual(
    result.findings.map((item) => item.line),
    [7, 8, 9],
  );
});

test('keeps editable draft lines and static action panels distinct from saved records', () => {
  const result =
    inspect(`const panels = [{ id: 'stock', title: 'Stock', hint: 'Adjust', actions: ['add'] }] as const;
  const Page = ({ rows, records }) => <>
    {rows.map((row, i) => <div key={i}><Input value={row.amount} onChange={edit}/></div>)}
    {rows.map((row, i) => <div key={i}>{row.amount}</div>)}
    {rows.map((row, i) => <div key={i}>{row.id}<Input value={row.amount} onChange={edit}/></div>)}
    {panels.map(x => <Card key={x.id}>{x.title}{x.hint}{x.actions.map(button)}</Card>)}
    {records.map(x => <Card key={x.id}>{x.title}{x.hint}{x.actions.map(button)}</Card>)}
  </>`);
  assert.deepEqual(
    result.findings.map((item) => item.line),
    [4, 5, 7],
  );
});

test('distinguishes a conversation timeline from records with the same collection name', () => {
  const result = inspect(`const Page = () => <>
    <ol>{thread.map(item => item.kind === 'event'
      ? <li key={item.id}>{item.text}</li>
      : <li key={item.id}>{item.author}{item.body}</li>)}</ol>
    <ol>{thread.map(item => <li key={item.id}>{item.title}{item.status}</li>)}</ol>
  </>`);
  assert.deepEqual(
    result.findings.map((item) => item.line),
    [5],
  );
});

test('checks compact enum labels even with conditional classes or other StatusBadge uses', () => {
  const result = inspect(`const Page = () => <>
    <StatusBadge tone="info">{order.status}</StatusBadge>
    <div className={cn('text-xs', ok ? 'bg-green-100 text-green-700' : 'bg-muted text-foreground')}>{format(order.type)}</div>
    <span className="text-sm bg-primary/10">{order.status}</span>
  </>`);
  assert.deepEqual(
    result.findings
      .filter((item) => item.tag === 'div')
      .map((item) => item.line),
    [3],
  );
  assert.equal(
    result.findings.filter((item) => item.tag === 'class').length,
    2,
  );
  assert.equal(
    result.findings.some((item) => item.tag === 'span'),
    false,
  );
});

test('distinguishes compact enum values from hint panels, translation keys and partial names', () => {
  const result = inspect(`const Page = () => <>
    <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{t('upload.typeNotAllowed')}</div>
    <div className="rounded-lg bg-muted p-4 text-sm text-muted-foreground">{t('orders.emptyStateHint')}</div>
    <div className="bg-background text-sm text-foreground">{t('form.typeHint')}</div>
    <div className="bg-destructive/10 p-3 text-sm text-destructive">{error.status}</div>
    <div className="bg-primary/10 w-full text-xs text-primary">{state}</div>
    <div className="bg-muted text-xs text-muted-foreground">{order.type}</div>
    <span className="bg-background text-xs text-foreground">{status}</span>
    <span className="bg-primary/10 text-xs text-primary">{t('orders.status')}</span>
    <span className="bg-primary/10 text-xs text-primary">{prototype}{typeHint}{emptyState}</span>
    <span className="bg-primary/10 text-xs text-primary px-2 py-0.5">{t(\`status.\${task.status}\`)}</span>
    <div className="bg-primary/10 text-sm text-primary">{priority}</div>
  </>`);
  assert.deepEqual(
    result.findings.map(({ tag, line }) => [tag, line]),
    [
      ['span', 11],
      ['div', 12],
    ],
  );
});

test('checks camel-case enum words without reading strings, translation keys or hint names', () => {
  const result = inspect(`const Page = () => <>
    <span className="rounded-full bg-primary/10 px-2 text-xs text-primary">{order.orderStatus}</span>
    <span className="bg-primary/10 text-xs text-primary">{statusLabel(note.paymentStatus)}</span>
    <div className="bg-primary/10 text-sm text-primary">{note.paymentStatus}</div>
    <span className="bg-primary/10 text-xs text-primary">{deliveryState}</span>
    <span className="bg-primary/10 text-xs text-primary">{t('orders.orderStatus')}</span>
    <span className="bg-primary/10 text-xs text-primary">{'paymentStatus'}</span>
    <span className="bg-primary/10 text-xs text-primary">{emptyStateHint}{statusHint}</span>
    <span className="bg-muted text-xs text-primary">{order.orderStatus}</span>
    <div className="bg-primary/10 p-4 text-sm text-primary">{note.paymentStatus}</div>
  </>`);
  assert.deepEqual(
    result.findings.map((item) => item.line),
    [2, 3, 4, 5],
  );
  for (const item of result.findings)
    assert.match(item.replacement, /StatusBadge/);
});

test('keeps list filters, instant settings and unrelated actions out of forms', () => {
  const result = inspect(`
    function Orders() {
      const [status, setStatus] = useState('all');
      return <PageContainer>
        <PageHeader actions={<Button onClick={() => openCreate()}>{t('New')}</Button>} />
        <Select value={status} onValueChange={setStatus} />
        <DataTable data={rows} columns={columns} />
      </PageContainer>;
    }
    const Settings = () => <div>
      <Switch checked={on} onCheckedChange={setOn} />
      <Button onClick={() => confirmDelete()}>Delete</Button>
    </div>;
    const Toggles = () => <>
      <Switch checked={on} onCheckedChange={setOn} />
      <Button onClick={saveView}>Save</Button>
    </>;
    const Toolbar = () => <>
      <Input value={query} onChange={setQuery} />
      <Button onClick={handleCreate}>Create</Button>
      <Button onClick={() => confirmDelete()}>Confirm</Button>
      <Button onClick={() => openDialog(save)}>Open</Button>
    </>;
    const Filters = () => <>
      <Input type="search" value={query} onChange={setQuery} />
      <Select value={status} onValueChange={setStatus} />
      <DataTable data={rows} columns={columns} />
      <Button onClick={saveView}>Save</Button>
    </>;
    const DialogActions = () => <>
      <Input value={title} onChange={setTitle} />
      <Button onClick={() => openCreate()}>Create</Button>
      <Button onClick={confirmDelete}>提交</Button>
      <Button onClick={showOptions}>Save as</Button>
      <Button onClick={showOptions}>创建副本</Button>
      <Button onClick={showOptions}>{t('Create')}</Button>
      <Button onClick={showOptions}>submit</Button>
    </>;
  `);
  assert.deepEqual(result.findings, []);
});

test('pairs controlled inputs with exact submit captions and mutation calls', () => {
  const actions = [
    ...[
      'Save',
      'Submit',
      'Finish',
      'Create',
      '提交',
      '保存',
      '完成',
      '创建',
    ].map((caption) => `<Button onClick={run}>${caption}</Button>`),
    '<Button onClick={() => mutation.mutate({ title })}>Submit</Button>',
    '<Button onClick={() => mutation.mutate({ title })}>{t("continue")}</Button>',
    '<Button onClick={() => createContract(title)}>Create</Button>',
    '<Button onClick={() => createContract(title)}>{"创建"}</Button>',
    '<Button onClick={handleCreate}>Create</Button>',
  ];
  for (const action of actions) {
    const result = inspect(`const Edit = () => <>
      <Input value={title} onChange={setTitle} />${action}
    </>`);
    assert.deepEqual(
      result.findings.map((item) => item.tag),
      ['Input'],
      action,
    );
    assert.match(
      result.findings[0].replacement,
      /FeedbackForm.*wizard\.tsx.*master-detail\.tsx/,
    );
  }
});

test('pairs controlled editors with explicit submits and directly invoked submit handlers', () => {
  for (const action of [
    '<SubmitButton/>',
    '<Button onClick={saveDraft}/>',
    '<Button onClick={() => submit(name)}/>',
    '<Button onClick={async () => { await form.finishStep(); }}/>',
  ]) {
    const result = inspect(`const Edit = () => <>
      <Select value={status} onValueChange={setStatus} />${action}
    </>`);
    assert.deepEqual(
      result.findings.map((item) => item.tag),
      ['Select'],
      action,
    );
  }
});

test('reports plain forms and controlled wizards outside FeedbackForm without requiring a form library', () => {
  const result =
    inspect(`export const Chat = () => <form onSubmit={send}><Textarea/></form>;
    export const ContractWizard = () => <>
      <Input value={title} onChange={setTitle}/>
      <Button onClick={() => void submitContract()}>Finish</Button>
    </>;
    export const Edit = () => <div><Textarea value={text} onChange={change}/><PendingButton type="submit"/></div>`);
  assert.deepEqual(
    result.findings.map((item) => item.tag),
    ['form', 'Input', 'Textarea'],
  );
  for (const item of result.findings)
    assert.match(
      item.replacement,
      /FeedbackForm.*wizard\.tsx.*master-detail\.tsx/,
    );
});

test('does not pair unrelated buttons, search and filter controls or fields in a FeedbackForm', () => {
  assert.deepEqual(
    inspect(`
    const Editor = () => <>
      <FeedbackForm id="edit"><Input value={name} onChange={setName}/></FeedbackForm>
      <Button type="submit" form="edit"/>
    </>;
    const Filter = () => <form role="search"><Input value={query} onChange={filter}/><Button type="submit"/></form>;
    const Selector = () => <><Input value={query} onChange={filter}/><Button onClick={reset}>Clear</Button></>;
    const Action = () => <Button onClick={save}>Save</Button>;
  `).findings,
    [],
  );
});
