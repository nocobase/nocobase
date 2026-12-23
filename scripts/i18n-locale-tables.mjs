import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript6';

/**
 * Finds the locale resources that are written inside a source file as an object keyed by locale, such as
 * `const labels = { 'en-US': { title: 'Mail' }, 'zh-CN': { title: '邮件' } }`.
 *
 * Most of these objects are not exported and some hold functions, so they are read from the syntax tree instead of
 * being evaluated. An entry becomes the same nested object a locale file exports. A function, or any other expression
 * that builds text, becomes an `Expression`; a value without text, such as a calendar locale of a library, is one
 * without any.
 */
export class Expression {
  /** Every string in the expression, with `{{name}}` in place of its variables. */
  texts = [];
  variables = new Set();
}

const cache = new Map();
function parse(file) {
  const text = readFileSync(file, 'utf8');
  if (cache.get(file)?.text !== text)
    cache.set(
      file,
      ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true),
    );
  return cache.get(file);
}

const unwrap = (node) => {
  let current = node;
  while (
    ts.isParenthesizedExpression(current) ||
    ts.isAsExpression(current) ||
    ts.isSatisfiesExpression(current) ||
    (ts.isCallExpression(current) &&
      current.expression.getText() === 'Object.freeze')
  )
    current = ts.isCallExpression(current)
      ? current.arguments[0]
      : current.expression;
  return current;
};

const keyOf = (property) => {
  if (!property.name) return undefined;
  const name = ts.isComputedPropertyName(property.name)
    ? property.name.expression
    : property.name;
  return ts.isIdentifier(name) || ts.isStringLiteralLike(name)
    ? name.text
    : undefined;
};

/** The file a relative import names; packages are not followed. */
function importedFile(from, specifier) {
  if (!specifier.startsWith('.')) return undefined;
  const base = path.resolve(path.dirname(from), specifier);
  return [
    base.replace(/\.js$/u, '.ts'),
    base.replace(/\.js$/u, '.tsx'),
    base,
  ].find((file) => /\.\w+$/u.test(file) && existsSync(file));
}

/** The expression a top-level name stands for, following relative imports. */
function resolveName(file, name) {
  for (const statement of file.statements) {
    if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations)
        if (declaration.name.getText() === name) return declaration.initializer;
    } else if (
      name === 'default' &&
      ts.isExportAssignment(statement) &&
      !statement.isExportEquals
    )
      return statement.expression;
    else if (ts.isImportDeclaration(statement) && statement.importClause) {
      const { name: defaultName, namedBindings } = statement.importClause;
      const named =
        namedBindings && ts.isNamedImports(namedBindings)
          ? namedBindings.elements.find((element) => element.name.text === name)
          : undefined;
      if (defaultName?.text !== name && !named) continue;
      const imported = importedFile(
        file.fileName,
        statement.moduleSpecifier.text,
      );
      return imported
        ? resolveName(
            parse(imported),
            named ? (named.propertyName ?? named.name).text : 'default',
          )
        : undefined;
    }
  }
  return undefined;
}

/** Strings that select something, such as `mode === 'end'`, are not text anybody reads. */
function isText(node) {
  const { parent } = node;
  if (ts.isBinaryExpression(parent))
    return [
      ts.SyntaxKind.PlusToken,
      ts.SyntaxKind.QuestionQuestionToken,
      ts.SyntaxKind.BarBarToken,
      ts.SyntaxKind.AmpersandAmpersandToken,
    ].includes(parent.operatorToken.kind);
  return !(
    ts.isCaseClause(parent) ||
    ts.isElementAccessExpression(parent) ||
    ts.isLiteralTypeNode(parent) ||
    (ts.isPropertyAssignment(parent) && parent.name === node) ||
    (ts.isCallExpression(parent) &&
      parent.expression.kind === ts.SyntaxKind.ImportKeyword)
  );
}

function readExpression(root) {
  const result = new Expression();
  const visit = (node) => {
    if (ts.isStringLiteralLike(node)) {
      if (isText(node)) result.texts.push(node.text);
      return;
    }
    if (ts.isTemplateExpression(node)) {
      result.texts.push(
        node.head.text +
          node.templateSpans
            .map(({ expression, literal }) => {
              const name = ts.isIdentifier(expression) ? expression.text : '';
              if (name) result.variables.add(name);
              return `{{${name}}}${literal.text}`;
            })
            .join(''),
      );
      for (const span of node.templateSpans) visit(span.expression);
      return;
    }
    ts.forEachChild(node, visit);
  };
  visit(root);
  return result;
}

function readValue(expression) {
  const node = unwrap(expression);
  if (ts.isStringLiteralLike(node)) return node.text;
  if (ts.isIdentifier(node)) {
    const resolved = resolveName(node.getSourceFile(), node.text);
    return resolved ? readValue(resolved) : new Expression();
  }
  if (!ts.isObjectLiteralExpression(node)) return readExpression(node);
  const result = {};
  for (const property of node.properties) {
    if (ts.isSpreadAssignment(property)) {
      const spread = readValue(property.expression);
      if (!(spread instanceof Expression) && typeof spread === 'object')
        Object.assign(result, spread);
      continue;
    }
    const key = keyOf(property);
    if (key !== undefined) result[key] = readProperty(property);
  }
  return result;
}

function readProperty(property) {
  if (ts.isPropertyAssignment(property)) return readValue(property.initializer);
  if (ts.isShorthandPropertyAssignment(property))
    return readValue(property.name);
  return property.body ? readExpression(property.body) : new Expression();
}

/** Every object keyed by one of the locales, with its line and the resource of each locale it holds. */
export function readLocaleTables(file, locales) {
  if (!locales.some((locale) => readFileSync(file, 'utf8').includes(locale)))
    return [];
  const source = parse(file);
  const tables = [];
  const visit = (node) => {
    if (ts.isObjectLiteralExpression(node)) {
      const entries = node.properties.filter((property) =>
        locales.includes(keyOf(property)),
      );
      if (entries.length) {
        tables.push({
          line:
            source.getLineAndCharacterOfPosition(node.getStart(source)).line +
            1,
          resources: Object.fromEntries(
            entries.map((property) => {
              const value = readProperty(property);
              return [
                keyOf(property),
                typeof value === 'string' || value instanceof Expression
                  ? { text: value }
                  : value,
              ];
            }),
          ),
        });
        return;
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return tables;
}
