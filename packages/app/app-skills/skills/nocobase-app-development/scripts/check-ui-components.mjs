import { readFileSync, readdirSync, lstatSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import {
  dirname,
  extname,
  isAbsolute,
  relative,
  resolve,
  sep,
} from 'node:path';
import { fileURLToPath } from 'node:url';

const controls = new Map([
  ['button', 'Button'],
  ['input', 'Input, Checkbox, Switch or another matching input primitive'],
  ['select', 'Select or NativeSelect'],
  ['textarea', 'Textarea'],
  ['dialog', 'Dialog or the owning route overlay'],
  ['summary', 'Accordion or Collapsible'],
]);
// Native date interactions: the browser's own calendar, not the shadcn Date Picker composition.
const dateTypes = new Map([
  [
    'date',
    "the application's DatePicker (#components/date-picker); if it does not exist, compose it there once from the calendar, popover and button primitives following https://ui.shadcn.com/docs/components/base/date-picker and the Skill's references/frontend/references/form.md (Dates)",
  ],
  [
    'datetime-local',
    "the application's DatePicker for the day plus an Input type='time' for the time, combined into one value at the component boundary (the Time Picker example of https://ui.shadcn.com/docs/components/base/date-picker); keep the time, do not replace it with a date-only picker",
  ],
]);
// Primitive exports that render a native <input> and pass `type` through to it.
const inputPrimitives = new Set(['Input', 'InputGroupInput']);
// Styling the rules of ui-rules.md keep to the theme (F1–F5): a hard-coded color, an arbitrary size, spacing, radius
// or shadow value, and an icon library other than lucide-react.
const palette =
  'slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose';
const colorUtilities =
  'bg|text|border|border-[trblxyse]|ring|ring-offset|fill|stroke|from|via|to|outline|decoration|divide|placeholder|caret|accent|shadow';
const fixedColorClass = new RegExp(
  `^-?(?:${colorUtilities})-(?:(?:${palette})-\\d{2,3}|white|black)(?:/\\d+)?$`,
  'u',
);
const literalColor =
  /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\(/iu;
// Arbitrary values of the scales F2 (font size), F3 (spacing) and F4 (radius, shadow): `text-[13px]`, `p-[7px]`,
// `gap-[5px]`, `rounded-[5px]`, `shadow-[0_1px_2px_…]`. Widths, heights and CSS variables (`w-[…]`, `text-(--x)`)
// are left alone.
const arbitraryScale =
  /^-?(?:(text)-\[(?:\d|\.)[^\]]*(?:px|rem|em)\]|(p[trblxyse]?|m[trblxyse]?|gap(?:-[xy])?|space-[xy])-\[[^\]]+\]|(rounded(?:-[trblse]{1,2})?)-\[[^\]]+\]|(shadow)-\[[^\]]+\])$/u;
const scaleRules = ['F2 font size', 'F3 spacing', 'F4 radius', 'F4 shadow'];
const iconLibraries =
  /^(?:@heroicons\/|react-icons(?:\/|$)|@radix-ui\/react-icons$|@tabler\/icons|phosphor-react$|@phosphor-icons\/|@ant-design\/icons|@mui\/icons-material|@fortawesome\/|react-feather$|@iconify\/|lucide$|@remixicon\/|ionicons)/u;
// Native browser validation (V1): its message follows the browser's language, not the interface's.
const nativeValidation = new Set([
  'required',
  'pattern',
  'min',
  'max',
  'minLength',
]);
const validatedPrimitives = new Set([
  'Input',
  'InputGroupInput',
  'Textarea',
  'InputGroupTextarea',
  'NativeSelect',
]);
const widgetRoles = new Set([
  'button',
  'checkbox',
  'combobox',
  'dialog',
  'listbox',
  'menu',
  'menuitem',
  'radio',
  'slider',
  'spinbutton',
  'switch',
  'tab',
  'tree',
]);
// Unsaved input in a create or edit form (T3.9 in references/frontend/ui-rules.md): the route overlay asks "Discard changes?" before every way
// out. A FeedbackForm with values and savedValues lets it compare with what is saved, a restored draft included.
const formReplacement =
  "FeedbackForm (#components/feedback-form) with values={form.getValues} and savedValues={the stored or blank values}, so its route overlay asks before discarding the input, a restored draft included (T3.9 in references/frontend/ui-rules.md); a search form takes role='search'. See ui-reference/form-dialog.tsx, wizard.tsx for multi-step forms and master-detail.tsx for detail rows";
const feedbackFormValues =
  'values={form.getValues} (or values={() => values} for a form kept in useState) and savedValues={the stored or blank values, never the restored draft} on this FeedbackForm, so its route overlay asks before discarding the input, a restored draft or a changed Select included (T3.9 in references/frontend/ui-rules.md)';
const feedbackFormSpread =
  'values={form.getValues} and savedValues={the stored or blank values} written on this FeedbackForm itself: a spread whose contents this file does not show cannot confirm them, so its route overlay may not ask before discarding the input (T3.9 in references/frontend/ui-rules.md)';
const draftDirty =
  'a dirty that only adds what the form cannot show; never derive it from a draft, storage or saved flag: a stored draft never replaces the discard question (T3.9 in references/frontend/ui-rules.md)';
const overlays = new Set(['RouteDialog', 'RouteDrawer']);
const ownQuestion =
  "the layer's own discard question: OwnDiscardQuestion only declares that this file asks about unsaved input itself through useNavigationGuard from @nocobase/app-client, and no guard here reads an unsaved state (dirty, unsaved, changed); a guard that only blocks during a save, or a kept draft, never replaces the question (T3.9 in references/frontend/ui-rules.md)";
// What a guard of a form's own reads when it asks about unsaved input, matched against identifiers, never comments or strings.
const unsavedState = /dirty|unsaved|changed|modified/i;
const passiveTags = new Set([
  'div',
  'span',
  'li',
  'td',
  'tr',
  'section',
  'article',
  'svg',
]);
const ignoredDirectories = new Set([
  'node_modules',
  'dist',
  'build',
  'coverage',
  'storage',
  'tests',
  '__tests__',
  '__fixtures__',
  'fixtures',
  'generated',
  'vendor',
]);

function inside(directory, file) {
  const path = relative(directory, file);
  return (
    path === '' ||
    (!path.startsWith(`..${sep}`) && path !== '..' && !isAbsolute(path))
  );
}

const isIdentifier = (node) =>
  node?.type === 'Identifier' || node?.type === 'JSXIdentifier';
const isMember = (node) =>
  node?.type === 'JSXMemberExpression' ||
  (node?.type === 'MemberExpression' && !node.computed);
const isFunction = (node) =>
  node.type === 'FunctionDeclaration' ||
  node.type === 'FunctionExpression' ||
  node.type === 'ArrowFunctionExpression';
const isString = (node) =>
  node?.type === 'Literal' && typeof node.value === 'string';

function attribute(node, name) {
  return node.attributes.find(
    (item) => item.type === 'JSXAttribute' && item.name.name === name,
  );
}

function literal(value) {
  if (value?.type === 'JSXExpressionContainer') value = value.expression;
  if (isString(value)) return value.value;
  if (value?.type === 'TemplateLiteral' && value.expressions.length === 0)
    return value.quasis[0].value.cooked;
  return undefined;
}

function propertyName(property) {
  if (property.computed) return undefined;
  const key = property.key;
  return isIdentifier(key) ? key.name : isString(key) ? key.value : undefined;
}

function statementDeclaration(statement) {
  return statement.type === 'ExportNamedDeclaration' ||
    statement.type === 'ExportDefaultDeclaration'
    ? statement.declaration
    : statement;
}

/** Inspect JSX syntax, not strings or comments. */
export function inspectSource(parser, text, file, root) {
  const { program, comments, errors } = parser.parseSync(
    file,
    text,
    /\.[cm]?js$/u.test(file) ? { lang: 'jsx' } : undefined,
  );
  if (errors.length) throw new Error(`${file}: ${errors[0].message}`);
  const sourceText = (node) => text.slice(node.start, node.end);
  const lineStarts = [
    0,
    ...Array.from(
      text.matchAll(/\r\n|[\n\r\u2028\u2029]/gu),
      (match) => match.index + match[0].length,
    ),
  ];
  function positionOf(offset) {
    let low = 0;
    let high = lineStarts.length;
    while (low + 1 < high) {
      const middle = Math.floor((low + high) / 2);
      if (lineStarts[middle] <= offset) low = middle;
      else high = middle;
    }
    return { line: low, character: offset - lineStarts[low] };
  }

  function forEachChild(node, visit) {
    for (const key of parser.visitorKeys[node.type] ?? []) {
      const value = node[key];
      if (Array.isArray(value)) {
        for (const child of value) if (child) visit(child);
      } else if (value) visit(value);
    }
  }
  const parents = new WeakMap();
  const tableComponents = new Set();
  const emptyExpressions = new Map();
  const parentOf = (node) => parents.get(node);
  (function index(node) {
    if (node.type === 'JSXOpeningElement' && node.name.name === 'DataTable')
      tableComponents.add(containingComponent(node));
    if (
      node.type === 'JSXExpressionContainer' &&
      node.expression.type === 'JSXEmptyExpression'
    ) {
      const { start, end } = node.expression;
      const whitespace = /^\s*/u.exec(text.slice(start, end))[0].length;
      emptyExpressions.set(start + whitespace, node);
    }
    forEachChild(node, (child) => {
      parents.set(child, node);
      index(child);
    });
  })(program);
  const primitives = new Set();
  const namespaces = new Set();
  let usesHookForm = false;
  // Local names of `useNavigationGuard` imported from @nocobase/app-client, and whether the file calls one.
  const guardHooks = new Set();
  // Namespace imports of @nocobase/app-client, for `App.useNavigationGuard(...)`.
  const guardNamespaces = new Set();
  const leaveHooks = new Set();
  // Overlay and hook forms also require the non-waivable unsaved-input check.
  let usesOverlay = false;
  // A tool form on a page of its own (an extraction prompt, a calculator) has nothing saved to compare with.
  let rendersPage = false;
  // FeedbackForm's own implementation renders the one plain <form> the rule points everyone else to.
  const definesFeedbackForm = program.body.some(
    (statement) => statementDeclaration(statement)?.id?.name === 'FeedbackForm',
  );
  // Local names bound to an input primitive, including aliases.
  const inputs = new Set();
  // Local names of the Badge primitive and of input primitives that render a native field (T1.4, V1).
  const badges = new Set();
  const validatingInputs = new Set();
  // A business page: under a `pages` directory. Shared components (StatusBadge itself) may use Badge.
  const localPath = relative(root, file).split(sep).join('/');
  const onPage = localPath.split('/').includes('pages');
  // The registry's own table, attachment previews, prerequisite checklist and diagram nodes render their parts.
  const rendersParts =
    /\/components\/(?:data-table\/data-table|attachment-list|file-(?:upload|preview)-field|flow-diagram|setup-readiness)\.tsx$/.test(
      localPath,
    );
  const definesStatusBadge = program.body.some(
    (statement) => statementDeclaration(statement)?.id?.name === 'StatusBadge',
  );
  for (const statement of program.body) {
    if (statement.type !== 'ImportDeclaration') continue;
    const specifier = statement.source.value;
    if (specifier === 'react-hook-form') usesHookForm = true;
    if (/(^|\/)route-(dialog|drawer|child-page)(\.js)?$/.test(specifier))
      usesOverlay = true;
    if (/(^|\/)page-container(\.js)?$/.test(specifier)) rendersPage = true;
    const isPrimitive =
      specifier === '#components/ui' ||
      specifier.startsWith('#components/ui/') ||
      (specifier.startsWith('.') &&
        inside(
          resolve(root, 'client/components/ui'),
          resolve(dirname(file), specifier),
        ));
    for (const item of statement.specifiers) {
      const name = item.local.name;
      if (item.type === 'ImportSpecifier') {
        const imported = isIdentifier(item.imported)
          ? item.imported.name
          : item.imported.value;
        if (
          specifier === '@nocobase/app-client' &&
          imported === 'useNavigationGuard'
        )
          guardHooks.add(name);
        if (/^[.#]/.test(specifier) && /^use\w*Leave$/.test(imported))
          leaveHooks.add(name);
        if (
          isPrimitive &&
          statement.importKind !== 'type' &&
          item.importKind !== 'type'
        ) {
          primitives.add(name);
          if (inputPrimitives.has(imported)) inputs.add(name);
          if (imported === 'Badge') badges.add(name);
          if (validatedPrimitives.has(imported)) validatingInputs.add(name);
        }
      } else if (item.type === 'ImportNamespaceSpecifier') {
        if (specifier === '@nocobase/app-client') guardNamespaces.add(name);
        if (isPrimitive && statement.importKind !== 'type')
          namespaces.add(name);
      } else if (isPrimitive && statement.importKind !== 'type')
        primitives.add(name);
    }
  }

  const exceptions = new Map();
  function rememberComment(start, end, adjacentEnd = end) {
    const comment = text
      .slice(start, end)
      .replace(/^\/\/|^\/\*|\*\/$/g, '')
      .trim();
    if (!comment.startsWith('ui-component-exception:')) return;
    exceptions.set(start, {
      line: positionOf(end).line,
      nextLine: positionOf(adjacentEnd).line + 1,
      end: adjacentEnd,
      reason: comment.slice('ui-component-exception:'.length).trim(),
      used: false,
    });
  }
  for (const comment of comments) {
    // Trailing comments belong to the line they follow. JSX comment containers
    // end at the closing brace, which is part of the marker's adjacency.
    const container = emptyExpressions.get(comment.start);
    const adjacentEnd =
      container &&
      comment.type === 'Block' &&
      /^\s*$/u.test(text.slice(comment.end, container.expression.end))
        ? container.end
        : undefined;
    const lineStart = lineStarts[positionOf(comment.start).line];
    if (
      adjacentEnd !== undefined ||
      /^\s*$/.test(text.slice(lineStart, comment.start))
    )
      rememberComment(comment.start, comment.end, adjacentEnd);
  }

  function renderedByPrimitive(node) {
    let element = parentOf(node);
    // `render={page ? <Link /> : <button />}`: either branch of a conditional is what the primitive renders.
    while (
      parentOf(element)?.type === 'ParenthesizedExpression' ||
      (parentOf(element)?.type === 'ConditionalExpression' &&
        parentOf(element).test !== element)
    )
      element = parentOf(element);
    const expression = parentOf(element);
    if (
      expression?.type !== 'JSXExpressionContainer' ||
      expression.expression !== element
    )
      return false;
    const prop = parentOf(expression);
    if (prop?.type !== 'JSXAttribute' || prop.name.name !== 'render')
      return false;
    const tag = parentOf(prop).name;
    return isIdentifier(tag)
      ? primitives.has(tag.name)
      : isMember(tag) &&
          isIdentifier(tag.object) &&
          namespaces.has(tag.object.name);
  }

  /**
   * An element out of sight: a `hidden` attribute, or a static `sr-only` class that no `not-sr-only` reverses, whatever
   * its variants or important modifier (`sm:not-sr-only`, `sm:not-sr-only!`, `!not-sr-only` show the native control).
   */
  function concealed(node) {
    const hidden = attribute(node, 'hidden');
    if (hidden && (!hidden.value || hidden.value.expression?.value === true))
      return true;
    const classes = (literal(attribute(node, 'className')?.value) ?? '').split(
      /\s+/,
    );
    return (
      classes.includes('sr-only') &&
      !classes.some((name) => name.includes('not-sr-only'))
    );
  }

  /**
   * Whether an element may take focus itself: a role, a tabIndex, contentEditable, or a spread whose props this file
   * does not show.
   */
  function mayTakeFocus(node) {
    return (
      node.attributes.some((item) => item.type === 'JSXSpreadAttribute') ||
      ['role', 'tabIndex', 'contentEditable', 'contenteditable'].some((name) =>
        attribute(node, name),
      )
    );
  }

  /**
   * A handler that only calls `stopPropagation()` on its event, written inline or as a function of this file: it keeps
   * a click from reaching an ancestor and makes its element no control.
   */
  function onlyStops(handler) {
    let fn = handler.value?.expression;
    if (isIdentifier(fn)) {
      fn = lexicalDeclaration(fn);
      if (fn?.type === 'VariableDeclarator') fn = fn.init;
    }
    if (!fn || !isFunction(fn) || fn.params.length !== 1) return false;
    const event = fn.params[0];
    let body = fn.body;
    if (body?.type === 'BlockStatement') {
      if (body.body.length !== 1 || body.body[0].type !== 'ExpressionStatement')
        return false;
      body = body.body[0].expression;
    }
    return (
      isIdentifier(event) &&
      body?.type === 'CallExpression' &&
      body.arguments.length === 0 &&
      isMember(body.callee) &&
      isIdentifier(body.callee.object) &&
      body.callee.object.name === event.name &&
      body.callee.property.name === 'stopPropagation'
    );
  }

  /** A primitive that renders a native input: `Input`, an alias of it, or `UI.Input` from a namespace import. */
  function inputPrimitive(tag) {
    if (isIdentifier(tag)) return inputs.has(tag.name);
    return (
      isMember(tag) &&
      isIdentifier(tag.object) &&
      namespaces.has(tag.object.name) &&
      inputPrimitives.has(tag.property.name)
    );
  }

  const findings = [];
  const accepted = [];
  // `exemptable` is false for the unsaved-input rules (T3.9 in references/frontend/ui-rules.md): no marker waives a create or edit form's
  // discard question.
  function report(node, tag, replacement, type, exemptable = true) {
    const position = positionOf(node.start);
    const exception = !exemptable
      ? undefined
      : [...exceptions.values()].find(
          (item) =>
            item.nextLine === position.line &&
            !item.used &&
            /^\s*$/.test(text.slice(item.end, node.start)),
        );
    const finding = {
      file,
      line: position.line + 1,
      column: position.character + 1,
      tag,
      ...(type ? { type } : {}),
      replacement,
    };
    if (exception?.reason && !/^(todo|n\/a|none)$/i.test(exception.reason)) {
      exception.used = true;
      accepted.push({ ...finding, reason: exception.reason });
    } else findings.push(finding);
  }
  // The property names of an object this file shows in full: an object literal, or an identifier declared here as a
  // `const` initialized with one. `null` when it cannot tell, such as for a call, a parameter or a computed key.
  function objectKeys(expression, seen = new Set()) {
    while (
      [
        'ParenthesizedExpression',
        'TSAsExpression',
        'TSSatisfiesExpression',
      ].includes(expression.type)
    )
      expression = expression.expression;
    if (expression.type === 'ObjectExpression') {
      const keys = [];
      for (const property of expression.properties) {
        if (property.type === 'SpreadElement') {
          const nested = objectKeys(property.argument, seen);
          if (!nested) return null;
          keys.push(...nested);
        } else {
          const name = propertyName(property);
          if (name === undefined || property.kind !== 'init') return null;
          keys.push(name);
        }
      }
      return keys;
    }
    if (!isIdentifier(expression) || seen.has(expression.name)) return null;
    seen.add(expression.name);
    const declarations = [];
    (function find(node) {
      if (
        node.type === 'VariableDeclarator' &&
        isIdentifier(node.id) &&
        node.id.name === expression.name
      )
        declarations.push(node);
      forEachChild(node, find);
    })(program);
    const [declaration] = declarations;
    if (
      declarations.length !== 1 ||
      !declaration.init ||
      parentOf(declaration).kind !== 'const'
    )
      return null;
    return objectKeys(declaration.init, seen);
  }
  // Restrict a repeated item to JSX returned by the map callback itself, including block returns.
  // A menu, a list of labels or a set of field definitions can have ids just like records.
  function recordList(node) {
    let returned = parentOf(node);
    while (
      [
        'ParenthesizedExpression',
        'ConditionalExpression',
        'LogicalExpression',
      ].includes(parentOf(returned)?.type)
    )
      returned = parentOf(returned);
    let fn = parentOf(returned);
    if (fn?.type === 'ReturnStatement') {
      while (fn && !isFunction(fn)) fn = parentOf(fn);
    }
    if (!fn || !isFunction(fn)) return;
    const call = parentOf(fn);
    if (
      call?.type !== 'CallExpression' ||
      !isMember(call.callee) ||
      call.callee.property.name !== 'map' ||
      call.arguments[0] !== fn
    )
      return;
    const [item] = fn.params;
    if (!item) return;
    const collection = call.callee.object;
    const name = isMember(collection)
      ? collection.property.name
      : collection.name;
    const words = name?.replace(/([a-z])([A-Z])/g, '$1_$2');
    if (
      /(?:^|_)(?:nav|navigation|links|menus?|options|tabs|tags|chips|labels|steps|filters|metrics|columns|fields|actions|breadcrumbs|shortcuts|features|checks)(?:_?items)?$/i.test(
        words,
      )
    )
      return;
    for (
      let ancestor = parentOf(call);
      ancestor;
      ancestor = parentOf(ancestor)
    ) {
      if (ancestor.type !== 'JSXElement') continue;
      const opening = ancestor.openingElement;
      if (
        /^(nav|dl|select|datalist|FeedbackForm|.*(?:Menu|Tabs|Select|Combobox|Listbox).*)$/.test(
          sourceText(opening.name),
        ) ||
        ['navigation', 'menu', 'listbox', 'tablist', 'status', 'tree'].includes(
          literal(attribute(opening, 'role')?.value),
        )
      )
        return;
    }
    const fields = new Set();
    if (item.type === 'ObjectPattern') {
      for (const property of item.properties)
        if (property.type === 'Property') fields.add(propertyName(property));
    } else if (isIdentifier(item)) {
      (function read(child) {
        if (isMember(child) && child.object.name === item.name)
          fields.add(child.property.name);
        forEachChild(child, read);
      })(fn.body);
    }
    // Links, state transitions, file previews and schema metadata are embedded UI, not record collections.
    const hasField = (...names) => names.some((key) => fields.has(key));
    const onlyFields = (...keys) =>
      fields.size === keys.length && keys.every((key) => fields.has(key));
    // Action availability, transition timelines and relation definitions describe one record.
    if (
      (node.name.name === 'li' &&
        (onlyFields('name', 'title', 'blockers') ||
          onlyFields('name', 'allowed', 'blockers') ||
          onlyFields('key', 'node') ||
          onlyFields('id', 'actorId', 'at', 'from', 'event'))) ||
      (node.name.name === 'section' && onlyFields('name', 'target', 'many'))
    )
      return;
    // Static action panels have labels and buttons even when there is no underlying record.
    if (
      node.name.name === 'Card' &&
      onlyFields('id', 'title', 'hint', 'actions') &&
      isIdentifier(collection)
    ) {
      const init = lexicalDeclaration(collection)?.init;
      const value = init?.type === 'TSAsExpression' ? init.expression : init;
      if (value?.type === 'ArrayExpression') return;
    }
    // Unsaved detail lines use the map index as their key and bind an input to the line.
    const index = fn.params[1];
    if (
      isIdentifier(item) &&
      isIdentifier(index) &&
      attribute(node, 'key')?.value?.expression?.name === index.name &&
      !hasField('id', 'title', 'status') &&
      parentOf(node).children.some((child) => {
        const input = child.openingElement;
        if (input?.name.name !== 'Input' || !attribute(input, 'onChange'))
          return false;
        const value = attribute(input, 'value')?.value?.expression;
        return isMember(value) && value.object.name === item.name;
      })
    )
      return;
    // A conversation interleaves event text with authored messages in the same map.
    if (
      name === 'thread' &&
      node.name.name === 'li' &&
      ['kind', 'text', 'author', 'body'].every((key) => fields.has(key)) &&
      !hasField('title', 'status')
    )
      return;
    if (
      hasField(
        'href',
        'to',
        'path',
        'pathname',
        'fromStatus',
        'toStatus',
        'filename',
        'tableName',
        'references',
      )
    )
      return;
    if (
      parentOf(node).children.some(
        (child) =>
          child.type === 'JSXElement' &&
          /Tree$/.test(child.openingElement.name.name),
      )
    )
      return;
    if (
      fields.has('label') &&
      [...fields].every((key) =>
        ['id', 'key', 'label', 'value', 'icon', 'disabled'].includes(key),
      )
    )
      return;
    // Plain metadata tables can also iterate rows with keys. Require a business field for table rows.
    if (
      ['tr', 'TableRow'].includes(node.name.name) &&
      !hasField(
        'title',
        'orderNo',
        'amount',
        'price',
        'createdAt',
        'updatedAt',
      ) &&
      !(fields.has('id') && fields.has('name'))
    )
      return;
    if (
      hasField('id', 'title', 'status') ||
      (fields.has('name') &&
        isMember(attribute(node, 'key')?.value?.expression)) ||
      (fields.size &&
        /(?:records|rows|results|entries|notes|orders|items|data)$/i.test(name))
    )
      report(
        node,
        sourceText(node.name),
        'DataTable with renderCard for record lists (see ui-reference/list.tsx)',
      );
  }

  // Pair a controlled field with a submit action in the same component. A footer can submit a FeedbackForm
  // by id from outside it, so it is the field that must be outside the form.
  const controlled = new Map();
  const submits = new Set();
  const inferredSubmits = new Set();
  function insideForm(node) {
    for (let p = parentOf(node); p; p = parentOf(p)) {
      if (p.type !== 'JSXElement') continue;
      const opening = p.openingElement;
      if (opening === node) continue;
      if (
        ['form', 'FeedbackForm'].includes(sourceText(opening.name)) ||
        literal(attribute(opening, 'role')?.value) === 'search' ||
        literal(attribute(opening, 'data-slot')?.value) ===
          'data-table-condition-form'
      )
        return true;
    }
    return false;
  }

  function containingComponent(node) {
    let component = node;
    while (parentOf(component)) {
      const parent = parentOf(component);
      if (
        isFunction(component) &&
        !(
          parent.type === 'CallExpression' &&
          isMember(parent.callee) &&
          parent.callee.property.name === 'map'
        )
      )
        break;
      component = parent;
    }
    return component;
  }

  // Inspect the handler or the calls it makes directly. Passing a save callback to a dialog,
  // opening a create page and confirming a deletion do not submit the current input.
  function clickTargets(handler) {
    if (!handler) return [];
    if (!isFunction(handler)) return [handler];
    const expressions =
      handler.body.type === 'BlockStatement'
        ? handler.body.body.map((statement) =>
            statement.type === 'ReturnStatement'
              ? statement.argument
              : statement.expression,
          )
        : [handler.body];
    const targets = [];
    for (let expression of expressions) {
      while (
        expression?.type === 'AwaitExpression' ||
        expression?.type === 'UnaryExpression'
      )
        expression = expression.argument;
      if (expression?.type === 'CallExpression')
        targets.push(expression.callee);
    }
    return targets;
  }

  function impliesSubmit(node) {
    const targets = clickTargets(attribute(node, 'onClick')?.value?.expression);
    const names = targets.map((target) =>
      isMember(target) ? target.property.name : target.name,
    );
    if (
      names.some((name) =>
        /^(?:submit|save|finish|(?:on|handle)(?:Submit|Save|Finish))(?:$|[A-Z_])/.test(
          name,
        ),
      )
    )
      return true;
    if (names.some((name) => /^(?:open|confirm)(?:$|[A-Z_])/.test(name)))
      return false;
    if (
      targets.some(
        (target) =>
          isMember(target) &&
          target.object.name === 'mutation' &&
          target.property.name === 'mutate',
      )
    )
      return true;

    // Match the full static caption. A partial label or a translation key cannot establish submission.
    const caption = parentOf(node).children.map((child) =>
      child.type === 'JSXText' ? child.value : literal(child),
    );
    return (
      caption.every((part) => part !== undefined) &&
      /^(?:Save|Submit|Finish|Create|提交|保存|完成|创建)$/.test(
        caption.join('').trim(),
      )
    );
  }

  function inspectFormControl(node, tag, type) {
    const input =
      /^(input|textarea|select|Input|Textarea|InputGroupInput|InputGroupTextarea|Select|NativeSelect|Checkbox|Switch|RadioGroup|DatePicker)$/.test(
        tag,
      ) || validatingInputs.has(tag);
    const button = /^(button|Button|PendingButton|SubmitButton)$/.test(tag);
    if ((!input && !button) || insideForm(node) || type === 'search') return;
    const component = containingComponent(node);
    if (
      input &&
      (attribute(node, 'value') || attribute(node, 'checked')) &&
      ['onChange', 'onValueChange', 'onCheckedChange'].some((name) =>
        attribute(node, name),
      )
    ) {
      // List filters, search queries and instant toggles need an explicit submit.
      const standalone =
        tag === 'Switch' ||
        (attribute(node, 'value')?.value?.expression?.name === 'query' &&
          attribute(node, 'onChange')?.value?.expression?.name ===
            'setQuery') ||
        (tableComponents.has(component) &&
          /^(?:select|Select|NativeSelect)$/.test(tag));
      if (
        !controlled.has(component) ||
        (controlled.get(component).standalone && !standalone)
      )
        controlled.set(component, { node, standalone });
    }
    if (!button) return;
    if (type === 'submit' || tag === 'SubmitButton') submits.add(component);
    else if (impliesSubmit(node)) inferredSubmits.add(component);
  }

  function visit(node) {
    if (node.type === 'JSXOpeningElement') {
      const tag = sourceText(node.name);
      // Only a statically known type is checked; `type={kind}` and spread props are left to source review.
      const type = literal(attribute(node, 'type')?.value)?.toLowerCase();
      const dateReplacement = dateTypes.get(type);
      if (
        !tableComponents.size &&
        !rendersParts &&
        /^(li|article|Card|div|section|tr|TableRow)$/.test(tag)
      )
        recordList(node);
      inspectFormControl(node, tag, type);
      if (tag === 'form') {
        if (
          !definesFeedbackForm &&
          !insideForm(node) &&
          literal(attribute(node, 'role')?.value) !== 'search'
        )
          report(
            node,
            tag,
            formReplacement,
            undefined,
            !(usesHookForm || usesOverlay),
          );
      } else if (
        tag === 'FeedbackForm' &&
        !definesFeedbackForm &&
        literal(attribute(node, 'role')?.value) !== 'search' &&
        // A form in a route overlay, React Hook Form or `useState` alike: without values and savedValues nothing saved
        // is compared, so a restored draft left untouched leaves without asking. Elsewhere a React Hook Form form
        // outside a page of its own (a form component an overlay renders). A form whose file asks its own question
        // (a guard reading its unsaved state, or the application's page-leave hook) compares by itself.
        (usesOverlay || (usesHookForm && !rendersPage)) &&
        !covered(node, asking)
      ) {
        // Explicit props, or a spread whose object this file shows (`{...{ values, savedValues }}` or a const object
        // declared here); any other spread cannot confirm them and is reported as unconfirmed, never passed silently.
        const names = new Set(
          node.attributes
            .filter((item) => item.type === 'JSXAttribute')
            .map((item) => sourceText(item.name)),
        );
        let unknown = false;
        for (const item of node.attributes) {
          if (item.type !== 'JSXSpreadAttribute') continue;
          const keys = objectKeys(item.argument);
          if (keys) for (const key of keys) names.add(key);
          else unknown = true;
        }
        if (!(names.has('values') && names.has('savedValues')))
          report(
            node,
            tag,
            unknown ? feedbackFormSpread : feedbackFormValues,
            undefined,
            false,
          );
      } else if (
        tag === 'OwnDiscardQuestion' &&
        !covered(node, guarding, true)
      ) {
        report(node, tag, ownQuestion, undefined, false);
      } else if (overlays.has(tag) && attribute(node, 'dirty')) {
        const value = attribute(node, 'dirty').value;
        if (value && /storage|draft|persist|saved/i.test(sourceText(value)))
          report(node, tag, draftDirty, 'dirty', false);
      }
      if (dateReplacement && (tag === 'input' || inputPrimitive(node.name))) {
        // A date input stays a native calendar even inside a primitive's `render`.
        report(node, tag, dateReplacement, type);
      } else if (/^[a-z]/.test(tag) && !tag.includes('.')) {
        // A file input kept out of sight and opened by a Button: the browser offers no other way to pick files.
        const hidden =
          tag === 'input' &&
          (type === 'hidden' || (type === 'file' && concealed(node)));
        const role = literal(attribute(node, 'role')?.value);
        const handlers = ['onClick', 'onPointerDown', 'onKeyDown'].filter(
          (name) => attribute(node, name) && !onlyStops(attribute(node, name)),
        );
        const clickable =
          passiveTags.has(tag) &&
          handlers.some(
            (name) =>
              // A column-resize handle: pointer dragging on a separator is not a button.
              !(name === 'onPointerDown' && role === 'separator') &&
              // Keys reach an element that cannot take focus itself only from its focusable descendants, so a
              // container that only listens to them, such as a diagram canvas, delegates rather than acts.
              !(
                name === 'onKeyDown' &&
                handlers.length === 1 &&
                !mayTakeFocus(node)
              ),
          );
        const replacement =
          controls.get(tag) ??
          (widgetRoles.has(role) || clickable
            ? 'the matching shadcn interaction or an existing business component'
            : undefined);
        if (replacement && !hidden && !renderedByPrimitive(node))
          report(node, tag, replacement);
      }
    }
    forEachChild(node, visit);
  }
  // The identifiers of a piece of code, without its comments or strings: what a guard reads, not what it says.
  function identifiers(node, skip) {
    const names = [];
    (function walk(child) {
      if (child === skip) return;
      if (isIdentifier(child) || child.type === 'PrivateIdentifier')
        names.push(child.name);
      forEachChild(child, walk);
    })(node);
    return names.join(' ');
  }
  // What a guard's argument reads: its own identifiers, except that a name it passes stands for that name's
  // declaration (its initializer or body) rather than for the name itself, so `useNavigationGuard(dirtyGuard)` is read
  // by what it does. A plain name resolves lexically, from the call outward (its function, then each enclosing scope),
  // so a same-named `guard` of another component never lends its reads; a parameter or a destructured name stays a
  // name. A property name (`controller.guard`, either branch of `boundary ? allow : controller.guard`) has no lexical
  // scope: it resolves through its object when this file shows that object (`memberOf`), and otherwise stands for every
  // method or property of that name this file declares. What a declaration reads is read the same way, so a hook
  // returning `{ guard: controller.guard }` is followed to the controller's guard; inside such a body a name also counts
  // as itself, since `this.dirty` there reads the unsaved state rather than naming the guard.
  function guardReads(argument, skip, seen = new Set()) {
    const nested = Boolean(skip);
    const parts = [];
    (function walk(node) {
      if (node === skip) return;
      if (isIdentifier(node)) {
        const property =
          parentOf(node)?.type === 'MemberExpression' &&
          isMember(parentOf(node)) &&
          parentOf(node).property === node;
        const declared = property
          ? (memberOf(parentOf(node).object, node.name) ??
            memberDeclarations(node.name))
          : [lexicalDeclaration(node)].filter(Boolean);
        if (nested && declared.length) parts.push(node.name);
        parts.push(
          ...(declared.length
            ? declared.map((child) => {
                if (seen.has(child)) return '';
                seen.add(child);
                return guardReads(child, child.id ?? child.key, seen);
              })
            : [node.name]),
        );
        return;
      }
      forEachChild(node, walk);
    })(argument);
    return parts.join(' ');
  }
  // Whether a binding name (an identifier or a destructuring pattern) binds `name`.
  function binds(binding, name) {
    if (!binding) return false;
    if (isIdentifier(binding)) return binding.name === name;
    if (binding.type === 'ObjectPattern')
      return binding.properties.some((property) =>
        binds(
          property.type === 'RestElement' ? property.argument : property.value,
          name,
        ),
      );
    if (binding.type === 'ArrayPattern')
      return binding.elements.some((element) => binds(element, name));
    if (binding.type === 'RestElement') return binds(binding.argument, name);
    if (binding.type === 'AssignmentPattern') return binds(binding.left, name);
    if (binding.type === 'TSParameterProperty')
      return binds(binding.parameter, name);
    return false;
  }
  // Resolve a plain name at its position. Parameters and destructured bindings have no body to read.
  function lexicalDeclaration(identifier) {
    const name = identifier.name;
    for (let scope = parentOf(identifier); scope; scope = parentOf(scope)) {
      if (
        isFunction(scope) &&
        scope.params.some((parameter) => binds(parameter, name))
      )
        return undefined;
      const statements = [
        'Program',
        'BlockStatement',
        'TSModuleBlock',
      ].includes(scope.type)
        ? scope.body
        : scope.type === 'SwitchCase'
          ? scope.consequent
          : undefined;
      for (const statement of statements ?? []) {
        const declared = statementDeclaration(statement);
        if (!declared) continue;
        if (
          (declared.type === 'FunctionDeclaration' ||
            declared.type === 'ClassDeclaration') &&
          declared.id?.name === name
        )
          return declared;
        if (declared.type === 'VariableDeclaration')
          for (const declaration of declared.declarations) {
            if (isIdentifier(declaration.id)) {
              if (declaration.id.name === name) return declaration;
            } else if (binds(declaration.id, name)) return undefined;
          }
      }
    }
    return undefined;
  }
  // The declarations a property access reaches when this file shows its object: a local object literal, an instance of
  // a class declared here, or the result of a function declared here (each object literal it returns), resolved from
  // the access outward like a plain name. `null` when it cannot tell, such as for a parameter, a destructured name or
  // an imported hook; the caller then falls back to every member of that name in the file.
  function memberOf(expression, name, seen = new Set()) {
    while (
      [
        'ParenthesizedExpression',
        'TSAsExpression',
        'TSNonNullExpression',
        'TSSatisfiesExpression',
      ].includes(expression.type)
    )
      expression = expression.expression;
    if (seen.has(expression)) return null;
    seen.add(expression);
    if (isIdentifier(expression)) {
      const declaration = lexicalDeclaration(expression);
      return declaration?.type === 'VariableDeclarator' && declaration.init
        ? memberOf(declaration.init, name, seen)
        : null;
    }
    if (expression.type === 'ObjectExpression') {
      const found = [];
      for (const property of expression.properties) {
        if (property.type === 'SpreadElement') {
          const nested = memberOf(property.argument, name, seen);
          if (!nested) return null;
          found.push(...nested);
        } else if (propertyName(property) === name) {
          if (property.shorthand) {
            const declaration = lexicalDeclaration(property.value);
            if (!declaration) return null;
            found.push(declaration);
          } else found.push(property);
        } else if (property.computed) return null;
      }
      return found;
    }
    if (
      expression.type === 'NewExpression' &&
      isIdentifier(expression.callee)
    ) {
      const declaration = lexicalDeclaration(expression.callee);
      return declaration?.type === 'ClassDeclaration'
        ? declaration.body.body.filter(
            (member) => propertyName(member) === name,
          )
        : null;
    }
    if (
      expression.type === 'CallExpression' &&
      isIdentifier(expression.callee)
    ) {
      let declaration = lexicalDeclaration(expression.callee);
      if (declaration?.type === 'VariableDeclarator')
        declaration = declaration.init;
      if (!declaration || !isFunction(declaration) || !declaration.body)
        return null;
      if (declaration.body.type !== 'BlockStatement')
        return memberOf(declaration.body, name, seen);
      const returned = [];
      (function find(child) {
        if (isFunction(child)) return;
        if (child.type === 'ReturnStatement' && child.argument)
          returned.push(child.argument);
        forEachChild(child, find);
      })(declaration.body);
      if (!returned.length) return null;
      const found = [];
      for (const expression of returned) {
        const nested = memberOf(expression, name, seen);
        if (!nested) return null;
        found.push(...nested);
      }
      return found;
    }
    return null;
  }
  // The methods and properties of a name anywhere in this file, for a property access whose object it cannot resolve.
  function memberDeclarations(name) {
    const declared = [];
    (function find(child) {
      if (
        ['PropertyDefinition', 'MethodDefinition', 'Property'].includes(
          child.type,
        ) &&
        !child.shorthand &&
        propertyName(child) === name
      )
        declared.push(child);
      forEachChild(child, find);
    })(program);
    return declared;
  }
  // Each top-level statement is a unit: a component, a hook or a constant declared in this file.
  function unitOf(node) {
    while (parentOf(node) && parentOf(node) !== program) node = parentOf(node);
    return node;
  }
  // A table's actions column (T1.5 in references/frontend/ui-rules.md): one RowActions "⋮" menu, no visible header text, not pinned.
  // What its cell renders is read from the column and the units of this file it names; a cell built only from
  // components of other files is left alone.
  function inspectActionColumns() {
    // The cell and every unit of this file it reaches by name, such as a UserActions component or a menu function.
    const reachedRoots = (cell) => {
      const roots = [cell];
      const seen = new Set();
      for (let index = 0; index < roots.length; index += 1)
        (function find(node) {
          if (isIdentifier(node) && units.has(node.name)) {
            const unit = units.get(node.name);
            if (!seen.has(unit) && !roots.includes(unit)) {
              seen.add(unit);
              roots.push(unit);
            }
          }
          forEachChild(node, find);
        })(roots[index]);
      return roots;
    };
    const tagName = (element) => {
      const tag =
        element.type === 'JSXElement'
          ? element.openingElement.name
          : element.name;
      return isMember(tag) ? tag.property.name : sourceText(tag);
    };
    const actionControl = /^(Button|DropdownMenu\w*|Link|a)$/;
    // Overlays a row action opens (its confirmation, a dialog) hold their own buttons.
    const overlay = /(Dialog|Drawer|Sheet|Popover)/;
    // A control is part of RowActions when it sits in one of its props, or is the `render` of a RowAction object
    // (`{ key, label, render: <Link … /> }`), wherever that object is built.
    const insideRowActions = (node, root) => {
      for (let current = parentOf(node); current; current = parentOf(current)) {
        if (
          current.type === 'Property' &&
          !current.shorthand &&
          !current.method &&
          propertyName(current) === 'render'
        ) {
          let value = current.value;
          while (value.type === 'ParenthesizedExpression')
            value = value.expression;
          if (value === node || value.start === node.start) return true;
        }
        if (
          current.type === 'JSXAttribute' &&
          tagName(parentOf(current)) === 'RowActions'
        )
          return true;
        if (current.type === 'JSXElement' && overlay.test(tagName(current)))
          return true;
        if (current === root) break;
      }
      return false;
    };
    const strayControls = (cell) => {
      const found = [];
      for (const root of reachedRoots(cell))
        (function find(node) {
          if (
            node.type === 'JSXElement' &&
            actionControl.test(tagName(node)) &&
            !insideRowActions(node, root)
          )
            found.push(node);
          else forEachChild(node, find);
        })(root);
      return found;
    };
    (function find(node) {
      if (node.type === 'ObjectExpression') {
        const property = (name) =>
          node.properties.find(
            (item) =>
              item.type === 'Property' &&
              !item.shorthand &&
              !item.method &&
              item.kind === 'init' &&
              propertyName(item) === name,
          );
        const id = property('id');
        const cell = property('cell');
        if (
          id &&
          literal(id.value) !== undefined &&
          literal(id.value) === 'actions' &&
          cell
        ) {
          const header = property('header');
          if (header && !/\bsr-only\b/.test(sourceText(header.value)))
            report(
              header,
              'actions column',
              "no visible header text: header: () => <span className='sr-only'>{t('…actions')}</span> (T1.5)",
            );
          if (/\b(sticky|fixed|right-0|pinned)\b/.test(sourceText(node)))
            report(
              id,
              'actions column',
              'a column that scrolls with the table; pin it only for a wide table whose actions are otherwise out of reach, with the reason in a ui-component-exception marker (T1.5)',
            );
          // Every control the cell renders outside RowActions is reported, also beside a RowActions menu: an action
          // shown outside the menu goes through its `exposed` prop.
          for (const control of strayControls(cell.value))
            report(
              control,
              'actions column',
              "RowActions (#components/row-actions): the row's actions in one ⋮ menu, a single action included; show an action outside it only through exposed, for an action the user or a confirmed design names (T1.5)",
            );
        }
      }
      forEachChild(node, find);
    })(program);
  }
  const units = new Map();
  for (const statement of program.body) {
    const declared = statementDeclaration(statement);
    if (!declared) continue;
    if (
      (declared.type === 'FunctionDeclaration' ||
        declared.type === 'ClassDeclaration') &&
      declared.id
    )
      units.set(declared.id.name, statement);
    else if (declared.type === 'VariableDeclaration')
      for (const declaration of declared.declarations)
        if (isIdentifier(declaration.id))
          units.set(declaration.id.name, statement);
  }
  // Units a unit renders as JSX, and units it calls (its hooks).
  const renders = new Map();
  const calls = new Map();
  const link = (edges, from, name) => {
    const target = units.get(name);
    if (!target || target === from) return;
    if (!edges.has(from)) edges.set(from, new Set());
    edges.get(from).add(target);
  };
  // Units asking their own question about unsaved input, and the subset doing it through useNavigationGuard.
  const asking = new Set();
  const guarding = new Set();
  (function findGuardCall(node) {
    if (node.type === 'JSXOpeningElement' && isIdentifier(node.name))
      link(renders, unitOf(node), node.name.name);
    if (node.type === 'CallExpression' && isIdentifier(node.callee))
      link(calls, unitOf(node), node.callee.name);
    if (
      node.type === 'CallExpression' &&
      ((isIdentifier(node.callee) && guardHooks.has(node.callee.name)) ||
        (isMember(node.callee) &&
          isIdentifier(node.callee.object) &&
          guardNamespaces.has(node.callee.object.name) &&
          node.callee.property.name === 'useNavigationGuard')) &&
      node.arguments[0] &&
      // A guard that asks about unsaved input reads it; one that only blocks while a save runs (`submitting`,
      // `pending`, a saved flag) does not ask anything, so it cannot stand in for the layer's question.
      unsavedState.test(guardReads(node.arguments[0]))
    ) {
      asking.add(unitOf(node));
      guarding.add(unitOf(node));
    }
    if (
      node.type === 'CallExpression' &&
      isIdentifier(node.callee) &&
      leaveHooks.has(node.callee.name)
    )
      asking.add(unitOf(node));
    // An overlay whose beforeClose reads the form's unsaved state asks its own question on close.
    if (
      node.type === 'JSXAttribute' &&
      node.name.name === 'beforeClose' &&
      node.value &&
      unsavedState.test(identifiers(node.value))
    )
      asking.add(unitOf(node));
    forEachChild(node, findGuardCall);
  })(program);
  // A unit calling a hook of this file that asks asks as well.
  for (const set of [asking, guarding])
    for (let grew = true; grew;) {
      grew = false;
      for (const [from, targets] of calls)
        if (!set.has(from) && [...targets].some((target) => set.has(target))) {
          set.add(from);
          grew = true;
        }
    }
  // Whether the unit of `node`, or a unit of this file rendering or calling it, is in `set`. With `downward`, the
  // units it renders count too: OwnDiscardQuestion may sit in the overlay while the form component it renders asks.
  function covered(node, set, downward = false) {
    const unit = unitOf(node);
    if (set.has(unit)) return true;
    const reach = (start, next) => {
      const seen = new Set([start]);
      const queue = [start];
      while (queue.length) {
        for (const item of next(queue.shift()))
          if (!seen.has(item)) {
            if (set.has(item)) return true;
            seen.add(item);
            queue.push(item);
          }
      }
      return false;
    };
    const callers = (target) =>
      [...renders, ...calls]
        .filter(([, targets]) => targets.has(target))
        .map(([from]) => from);
    return (
      reach(unit, callers) ||
      (downward && reach(unit, (from) => renders.get(from) ?? []))
    );
  }

  // F1–F5, T1.4 and V1 of ui-rules.md. Class lists are read where styling is written: `className` and `style`, and the
  // arguments of `cn`, `clsx`, `cva`, `cx` and `twMerge`; any other string is content, never a class list.
  function inspectStyling() {
    const styleCalls = new Set(['cn', 'clsx', 'cva', 'cx', 'twMerge']);
    // Reported at the element that carries the class, so an exception marker sits where it does for a control.
    const at = (node) => {
      for (let item = node; item; item = parentOf(item))
        if (item.type === 'JSXOpeningElement') return item;
      return node;
    };
    const classes = new Map();
    const checkString = (node, value, inStyle) => {
      if (inStyle) {
        if (literalColor.test(value))
          report(
            at(node),
            'style',
            'a semantic token such as var(--primary) or a theme class (F1)',
            'color',
          );
        return;
      }
      const element = at(node);
      for (const token of value.split(/\s+/u)) {
        if (!token) continue;
        const utility = token
          .slice(token.lastIndexOf(':') + 1)
          .replace(/^!/u, '');
        if (
          element.type === 'JSXOpeningElement' &&
          ['span', 'div'].includes(element.name.name)
        ) {
          if (!classes.has(element)) classes.set(element, []);
          classes.get(element).push(utility);
        }
        if (
          fixedColorClass.test(utility) ||
          (utility.includes('[') && literalColor.test(utility))
        )
          report(
            at(node),
            'class',
            'a semantic token class such as bg-muted, text-muted-foreground or border-border (F1)',
            token,
          );
        const scale = arbitraryScale.exec(utility);
        if (scale) {
          const rule = scaleRules[scale.slice(1).findIndex(Boolean)];
          report(
            at(node),
            'class',
            `a value from the scale instead of an arbitrary one (${rule})`,
            token,
          );
        }
      }
    };
    const strings = (node, inStyle) => {
      if (!node) return;
      if (node.type === 'Literal' && typeof node.value === 'string')
        checkString(node, node.value, inStyle);
      else if (node.type === 'TemplateElement')
        checkString(node, node.value.cooked ?? node.value.raw, inStyle);
      else if (node.type === 'JSXText') return;
      forEachChild(node, (child) => strings(child, inStyle));
    };
    (function walk(node) {
      if (
        node.type === 'ImportDeclaration' &&
        iconLibraries.test(node.source.value)
      )
        report(
          node,
          'import',
          'icons from lucide-react (F5)',
          node.source.value,
        );
      if (node.type === 'JSXAttribute' && isIdentifier(node.name)) {
        const name = node.name.name;
        if (name === 'className' || name === 'class')
          return strings(node.value, false);
        if (name === 'style') return strings(node.value, true);
      }
      if (
        node.type === 'CallExpression' &&
        isIdentifier(node.callee) &&
        styleCalls.has(node.callee.name)
      ) {
        for (const argument of node.arguments) strings(argument, false);
        return;
      }
      if (node.type === 'JSXOpeningElement') {
        const tag = sourceText(node.name);
        // T1.4: a business page shows an enumerated value through StatusBadge, never the Badge primitive directly.
        if (
          onPage &&
          !definesStatusBadge &&
          isIdentifier(node.name) &&
          badges.has(node.name.name)
        )
          report(
            node,
            tag,
            'StatusBadge (#components/status-badge) with a tone for a status or other enumerated value (T1.4)',
          );
        // V1: no browser validation on inputs; rules go in the form's own validation and show in FieldError.
        const validated =
          ['input', 'textarea', 'select'].includes(tag) ||
          (isIdentifier(node.name) && validatingInputs.has(node.name.name));
        if (validated)
          for (const item of node.attributes)
            if (
              item.type === 'JSXAttribute' &&
              isIdentifier(item.name) &&
              nativeValidation.has(item.name.name) &&
              !(
                item.value?.type === 'JSXExpressionContainer' &&
                item.value.expression.type === 'Literal' &&
                item.value.expression.value === false
              )
            )
              report(
                item,
                tag,
                `a rule in the form's validation shown by FieldError in the interface language instead of the native ${item.name.name} (V1)`,
                item.name.name,
              );
      }
      forEachChild(node, walk);
    })(program);
    for (const [node, tokens] of classes) {
      if (
        definesStatusBadge ||
        tokens.some((token) =>
          /^(?:size-|w-(?:full|screen)|p[ytb]?-(?:[3-9]|\d{2,})(?:\.|$))/.test(
            token,
          ),
        ) ||
        !tokens.some((token) =>
          /^bg-(?!(?:background|muted|card|popover|transparent)(?:\/|$))/.test(
            token,
          ),
        ) ||
        !tokens.some((token) =>
          /^text-(?:xs|sm|\[(?:\d|1[0-4])px\])$/.test(token),
        ) ||
        !tokens.some((token) =>
          /^text-(?!xs$|sm$|\[\d+px\]|center|left|right|wrap|nowrap|ellipsis|balance|pretty)/.test(
            token,
          ),
        )
      )
        continue;
      const children = parentOf(node).children;
      if (children.some((child) => child.type === 'JSXElement')) continue;
      const values = children
        .filter((child) => child.type === 'JSXExpressionContainer')
        .map((child) => identifiers(child.expression))
        .join(' ');
      if (/\b(?:map|filter)\b/.test(values)) continue;
      // Split identifiers only. Hint text and empty-state helpers describe the surrounding UI.
      const words = values
        .split(' ')
        .filter((name) => !/Hint$|^emptyState$/.test(name))
        .join(' ')
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .replace(/([A-Z])([A-Z][a-z])/g, '$1 $2');
      const enumValue =
        /\b(?:status|state|type|priority|stage|level|category|severity|kind|phase|role|enum|badge|tone)\b/i.test(
          words,
        );
      const pill =
        tokens.includes('rounded-full') &&
        (children.some(
          (child) => child.type === 'JSXText' && child.value.trim(),
        ) ||
          /\blabel\b/i.test(values));
      if (enumValue || pill)
        report(
          node,
          node.name.name,
          'StatusBadge with a tone for an enumerated value (T1.4, see ui-reference/status-badge.tsx and list.tsx)',
        );
    }
  }
  inspectActionColumns();
  inspectStyling();
  visit(program);
  for (const [component, { node: field, standalone }] of controlled) {
    if (
      submits.has(component) ||
      (!standalone && inferredSubmits.has(component))
    )
      report(field, sourceText(field.name), formReplacement);
  }
  for (const exception of exceptions.values()) {
    if (!exception.used)
      findings.push({
        file,
        line: exception.line + 1,
        column: 1,
        tag: 'exception',
        replacement:
          'remove the stale marker or place a specific reason immediately above one flagged element',
      });
  }
  return { findings, accepted };
}

function collectFiles(root, requested, packages) {
  const files = new Map();
  let skipped = 0;
  let hasPackages = false;
  function visit(file, owner) {
    if (!inside(root, file)) throw new Error(`Path is outside --root: ${file}`);
    const stat = lstatSync(file);
    const parts = relative(root, file).split(sep);
    if (
      stat.isSymbolicLink() ||
      parts.some(
        (part) => ignoredDirectories.has(part) || part.startsWith('.'),
      ) ||
      inside(resolve(owner, 'client/components/ui'), file) ||
      /\.(test|spec|stories)\.[jt]sx?$/.test(file) ||
      file.endsWith('.d.ts')
    ) {
      skipped += 1;
      return;
    }
    if (stat.isDirectory()) {
      for (const entry of readdirSync(file).sort())
        visit(resolve(file, entry), owner);
    } else if (/\.[jt]sx?$/.test(extname(file))) files.set(file, owner);
  }
  if (packages && isDirectory(resolve(root, 'packages'))) {
    for (const entry of readdirSync(resolve(root, 'packages'), {
      withFileTypes: true,
    })) {
      if (
        !entry.isDirectory() ||
        entry.name.startsWith('.') ||
        ignoredDirectories.has(entry.name)
      )
        continue;
      const owner = resolve(root, 'packages', entry.name);
      const client = resolve(owner, 'client');
      if (isDirectory(client)) {
        hasPackages = true;
        visit(client, owner);
      } else if (
        lstatSync(resolve(owner, 'package.json'), {
          throwIfNoEntry: false,
        })?.isFile()
      ) {
        hasPackages = true;
      }
    }
  }
  for (const file of requested.length || packages ? requested : ['client'])
    visit(resolve(root, file), root);
  return { files, skipped, hasPackages };
}

function isDirectory(path) {
  return lstatSync(path, { throwIfNoEntry: false })?.isDirectory();
}

function label(item) {
  if (item.type === 'dirty') return `<${item.tag} dirty>`;
  return item.type ? `<${item.tag} type="${item.type}">` : `<${item.tag}>`;
}

export function main(args) {
  let root = process.cwd();
  const requested = [];
  let packages = false;
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === '--help') {
      console.log(
        'Usage: node check-ui-components.mjs [--root <app-or-plugin>] [--packages] [files-or-directories...]\nPaths are relative to --root; default: client/. --packages scans packages/*/client plus any explicit paths. Exit 1: findings; exit 2: incomplete scan.',
      );
      return 0;
    }
    if (args[index] === '--root') {
      if (!args[index + 1] || args[index + 1].startsWith('--'))
        throw new Error('--root needs a directory');
      root = resolve(args[++index]);
    } else if (args[index] === '--packages') packages = true;
    else if (args[index].startsWith('--'))
      throw new Error(`Unknown option: ${args[index]}`);
    else requested.push(args[index]);
  }
  const manifest = resolve(root, 'package.json');
  JSON.parse(readFileSync(manifest, 'utf8'));
  const requireFromApp = createRequire(manifest);
  let parser;
  try {
    // The script is copied into .agents/skills and .claude/skills. Resolve the
    // parser from the package that ships it, including under pnpm's isolation.
    const skillManifest = requireFromApp.resolve(
      '@nocobase/app-skills/package.json',
    );
    parser = createRequire(skillManifest)('oxc-parser');
  } catch (error) {
    if (error.code !== 'MODULE_NOT_FOUND') throw error;
    try {
      parser = createRequire(import.meta.url)('oxc-parser');
    } catch (cause) {
      if (cause.code !== 'MODULE_NOT_FOUND') throw cause;
      throw new Error(
        `Cannot resolve the UI checker parser from ${root}. Install this project's development dependencies.`,
        { cause },
      );
    }
  }
  const { files, skipped, hasPackages } = collectFiles(
    root,
    requested,
    packages,
  );
  const noPages =
    packages &&
    ![...files].some(
      ([file, owner]) =>
        /\.[jt]sx$/.test(file) &&
        !inside(resolve(owner, 'client/components'), file),
    );
  if (noPages) {
    if (hasPackages)
      console.warn(
        'UI component check warning: packages exist but no business pages were found under client/pages or packages/*/client. Check the page locations.',
      );
    else
      console.log(
        'UI component check: no business pages under client/pages yet.',
      );
    if (!files.size) return 0;
  }
  let findings = 0;
  let accepted = 0;
  for (const file of [...files.keys()].sort()) {
    const result = inspectSource(
      parser,
      readFileSync(file, 'utf8'),
      file,
      files.get(file),
    );
    for (const item of result.findings) {
      console.log(
        `${relative(root, file)}:${item.line}:${item.column} ${label(item)}: use ${item.replacement}.`,
      );
    }
    for (const item of result.accepted) {
      console.log(
        `${relative(root, file)}:${item.line}:${item.column} REVIEW EXCEPTION ${label(item)}: ${item.reason}`,
      );
    }
    findings += result.findings.length;
    accepted += result.accepted.length;
  }
  if (!noPages || findings || accepted)
    console.log(
      `Scanned ${files.size} source files; skipped ${skipped} paths; ${findings} findings; ${accepted} exceptions requiring review.`,
    );
  return findings ? 1 : 0;
}

if (
  process.argv[1] &&
  realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (error) {
    console.error(
      `UI component check incomplete: ${error instanceof Error ? error.message : String(error)}`,
    );
    process.exitCode = 2;
  }
}
