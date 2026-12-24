/**
 * The condition language of a branch's `when` (`docs/approval/spec/architecture.md` section 3.3): literals, field
 * references (`values.amount`, `applicant.<field>`, `steps.<key>.outcome`, `steps.<key>.values.<field>`), comparison, logic (`and or not`, also `&& || !`), `in [...]`, arithmetic
 * and parentheses. It calls no function and reaches nothing but the fields, so the server's evaluation and the
 * designer's expected path share this one implementation. A failed evaluation, such as comparing an empty field, is
 * an `ExpressionEvaluationError`; the engine treats the branch as not taken and records why.
 */

export type Literal = number | string | boolean | null;

export type FieldReference = {
  readonly kind: 'field';
  readonly name: string;
  readonly at: number;
} & (
  | { readonly scope: 'values' | 'applicant' }
  | { readonly scope: 'steps'; readonly step: string }
);

export type ExpressionNode =
  | { readonly kind: 'literal'; readonly value: Literal; readonly at: number }
  | FieldReference
  | {
      readonly kind: 'list';
      readonly items: readonly ExpressionNode[];
      readonly at: number;
    }
  | {
      readonly kind: 'unary';
      readonly op: 'not' | '-';
      readonly operand: ExpressionNode;
      readonly at: number;
    }
  | {
      readonly kind: 'binary';
      readonly op: BinaryOperator;
      readonly left: ExpressionNode;
      readonly right: ExpressionNode;
      readonly at: number;
    };

export type BinaryOperator =
  | 'or'
  | 'and'
  | '=='
  | '!='
  | '>'
  | '>='
  | '<'
  | '<='
  | 'in'
  | 'hasAny'
  | 'hasAll'
  | 'not in'
  | '+'
  | '-'
  | '*'
  | '/'
  | '%';

/** An expression that does not parse; `at` is the character offset. */
export class ExpressionSyntaxError extends Error {
  public readonly at: number;

  public constructor(message: string, at: number) {
    super(message);
    this.name = 'ExpressionSyntaxError';
    this.at = at;
  }
}

/** An expression that parses but cannot be evaluated on the given values. */
export class ExpressionEvaluationError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = 'ExpressionEvaluationError';
  }
}

type Token =
  | { readonly type: 'number'; readonly value: number; readonly at: number }
  | { readonly type: 'string'; readonly value: string; readonly at: number }
  | { readonly type: 'step'; readonly value: string; readonly at: number }
  | { readonly type: 'name'; readonly value: string; readonly at: number }
  | { readonly type: 'op'; readonly value: string; readonly at: number }
  | { readonly type: 'end'; readonly at: number };

const OPERATORS = [
  '==',
  '!=',
  '>=',
  '<=',
  '&&',
  '||',
  '>',
  '<',
  '!',
  '+',
  '-',
  '*',
  '/',
  '%',
  '(',
  ')',
  '[',
  ']',
  ',',
  '.',
] as const;

function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < source.length) {
    const char = source[i];
    if (/\s/.test(char)) {
      i += 1;
      continue;
    }
    if (/[0-9]/.test(char)) {
      const match = /^[0-9]+(\.[0-9]+)?([eE][+-]?[0-9]+)?/.exec(
        source.slice(i),
      );
      tokens.push({ type: 'number', value: Number(match![0]), at: i });
      i += match![0].length;
      continue;
    }
    if (char === '"' || char === "'") {
      const start = i;
      let value = '';
      i += 1;
      for (;;) {
        if (i >= source.length)
          throw new ExpressionSyntaxError('Unterminated string', start);
        const c = source[i];
        if (c === char) {
          i += 1;
          break;
        }
        if (c === '\\') {
          const next = source[i + 1];
          if (next === undefined)
            throw new ExpressionSyntaxError('Unterminated string', start);
          value +=
            next === 'n'
              ? '\n'
              : next === 't'
                ? '\t'
                : next === 'r'
                  ? '\r'
                  : next;
          i += 2;
          continue;
        }
        value += c;
        i += 1;
      }
      tokens.push({ type: 'string', value, at: start });
      continue;
    }
    if (/[A-Za-z_$]/.test(char)) {
      // Treat the node key as one token even for generated keys such as approve-2.
      const step = /^steps\s*\.\s*([a-z][a-z0-9_-]*)\s*\./.exec(
        source.slice(i),
      );
      if (step) {
        tokens.push({ type: 'step', value: step[1], at: i });
        i += step[0].length;
        continue;
      }
      const match = /^[A-Za-z_$][A-Za-z0-9_$]*/.exec(source.slice(i))!;
      tokens.push({ type: 'name', value: match[0], at: i });
      i += match[0].length;
      continue;
    }
    const op = OPERATORS.find((candidate) => source.startsWith(candidate, i));
    if (!op)
      throw new ExpressionSyntaxError(`Unexpected character "${char}"`, i);
    tokens.push({ type: 'op', value: op, at: i });
    i += op.length;
  }
  tokens.push({ type: 'end', at: source.length });
  return tokens;
}

const KEYWORDS = new Set(['and', 'or', 'not', 'in', 'true', 'false', 'null']);

/** Parses `source`, or throws `ExpressionSyntaxError`. */
export function parseExpression(source: string): ExpressionNode {
  const tokens = tokenize(source);
  let position = 0;
  const peek = (): Token => tokens[position];
  const next = (): Token => tokens[position++];
  const isOp = (token: Token, ...values: string[]): boolean =>
    token.type === 'op' && values.includes(token.value);
  const isWord = (token: Token, ...values: string[]): boolean =>
    token.type === 'name' && values.includes(token.value);
  const expectOp = (value: string): Token => {
    const token = next();
    if (!isOp(token, value))
      throw new ExpressionSyntaxError(`Expected "${value}"`, token.at);
    return token;
  };

  const parseOr = (): ExpressionNode => {
    let left = parseAnd();
    while (isOp(peek(), '||') || isWord(peek(), 'or')) {
      const at = next().at;
      left = { kind: 'binary', op: 'or', left, right: parseAnd(), at };
    }
    return left;
  };
  const parseAnd = (): ExpressionNode => {
    let left = parseNot();
    while (isOp(peek(), '&&') || isWord(peek(), 'and')) {
      const at = next().at;
      left = { kind: 'binary', op: 'and', left, right: parseNot(), at };
    }
    return left;
  };
  const parseNot = (): ExpressionNode => {
    const token = peek();
    if (
      isOp(token, '!') ||
      (isWord(token, 'not') && !isWord(tokens[position + 1], 'in'))
    ) {
      next();
      return { kind: 'unary', op: 'not', operand: parseNot(), at: token.at };
    }
    return parseComparison();
  };
  const parseComparison = (): ExpressionNode => {
    const left = parseAdditive();
    const token = peek();
    if (isOp(token, '==', '!=', '>', '>=', '<', '<=')) {
      next();
      return {
        kind: 'binary',
        op: (token as { readonly value: string }).value as BinaryOperator,
        left,
        right: parseAdditive(),
        at: token.at,
      };
    }
    if (isWord(token, 'hasAny') || isWord(token, 'hasAll')) {
      next();
      return {
        kind: 'binary',
        op: isWord(token, 'hasAny') ? 'hasAny' : 'hasAll',
        left,
        right: parseList(),
        at: token.at,
      };
    }
    if (isWord(token, 'in')) {
      next();
      return {
        kind: 'binary',
        op: 'in',
        left,
        right: parseList(),
        at: token.at,
      };
    }
    if (isWord(token, 'not') && isWord(tokens[position + 1], 'in')) {
      next();
      next();
      return {
        kind: 'binary',
        op: 'not in',
        left,
        right: parseList(),
        at: token.at,
      };
    }
    return left;
  };
  const parseAdditive = (): ExpressionNode => {
    let left = parseMultiplicative();
    while (isOp(peek(), '+', '-')) {
      const token = next();
      left = {
        kind: 'binary',
        op: (token as { readonly value: string }).value as BinaryOperator,
        left,
        right: parseMultiplicative(),
        at: token.at,
      };
    }
    return left;
  };
  const parseMultiplicative = (): ExpressionNode => {
    let left = parseUnary();
    while (isOp(peek(), '*', '/', '%')) {
      const token = next();
      left = {
        kind: 'binary',
        op: (token as { readonly value: string }).value as BinaryOperator,
        left,
        right: parseUnary(),
        at: token.at,
      };
    }
    return left;
  };
  const parseUnary = (): ExpressionNode => {
    const token = peek();
    if (isOp(token, '-')) {
      next();
      return { kind: 'unary', op: '-', operand: parseUnary(), at: token.at };
    }
    return parsePrimary();
  };
  const parseList = (): ExpressionNode => {
    const open = expectOp('[');
    const items: ExpressionNode[] = [];
    if (!isOp(peek(), ']')) {
      items.push(parseOr());
      while (isOp(peek(), ',')) {
        next();
        items.push(parseOr());
      }
    }
    expectOp(']');
    return { kind: 'list', items, at: open.at };
  };
  const fieldName = (): string => {
    const name = next();
    if (name.type !== 'name')
      throw new ExpressionSyntaxError('Expected a name after "."', name.at);
    return name.value;
  };
  const parsePrimary = (): ExpressionNode => {
    const token = peek();
    if (token.type === 'number' || token.type === 'string') {
      next();
      return { kind: 'literal', value: token.value, at: token.at };
    }
    if (isOp(token, '(')) {
      next();
      const inner = parseOr();
      expectOp(')');
      return inner;
    }
    if (isOp(token, '[')) return parseList();
    if (token.type === 'step') {
      next();
      let name = fieldName();
      if (name === 'values' && isOp(peek(), '.')) {
        next();
        name += '.' + fieldName();
      }
      return {
        kind: 'field',
        scope: 'steps',
        step: token.value,
        name,
        at: token.at,
      };
    }
    if (token.type === 'name') {
      next();
      if (token.value === 'true' || token.value === 'false')
        return { kind: 'literal', value: token.value === 'true', at: token.at };
      if (token.value === 'null')
        return { kind: 'literal', value: null, at: token.at };
      if (KEYWORDS.has(token.value))
        throw new ExpressionSyntaxError(
          `Unexpected "${token.value}"`,
          token.at,
        );
      if (isOp(peek(), '(')) {
        throw new ExpressionSyntaxError(
          `Functions cannot be called: "${token.value}"`,
          token.at,
        );
      }
      const scope = token.value;
      if (scope !== 'values' && scope !== 'applicant')
        throw new ExpressionSyntaxError(
          `Expected values.<field>, applicant.<field> or steps.<key>.<output> at "${scope}"`,
          token.at,
        );
      expectOp('.');
      let name = fieldName();
      for (let i = 1; scope === 'values' && i < 3 && isOp(peek(), '.'); i++) {
        next();
        name += '.' + fieldName();
      }
      return { kind: 'field', scope, name, at: token.at };
    }
    if (token.type === 'end')
      throw new ExpressionSyntaxError('Unexpected end of expression', token.at);
    throw new ExpressionSyntaxError(`Unexpected "${token.value}"`, token.at);
  };

  const tree = parseOr();
  const rest = peek();
  if (rest.type !== 'end')
    throw new ExpressionSyntaxError(
      `Unexpected "${rest.type === 'op' || rest.type === 'name' ? rest.value : String(rest.value)}"`,
      rest.at,
    );
  return tree;
}

/** The fields an expression references, in order of appearance, each once. */
export function referencedFields(
  node: ExpressionNode,
): readonly FieldReference[] {
  const out: FieldReference[] = [];
  const seen = new Set<string>();
  const visit = (n: ExpressionNode): void => {
    if (n.kind === 'field') {
      const id =
        n.scope === 'steps'
          ? `steps.${n.step}.${n.name}`
          : `${n.scope}.${n.name}`;
      if (!seen.has(id)) {
        seen.add(id);
        out.push(n);
      }
    } else if (n.kind === 'list') n.items.forEach(visit);
    else if (n.kind === 'unary') visit(n.operand);
    else if (n.kind === 'binary') {
      visit(n.left);
      visit(n.right);
    }
  };
  visit(node);
  return out;
}

/** The type of a value as the checks see it; `unknown` matches anything. */
export type ValueType =
  'number' | 'string' | 'boolean' | 'date' | 'list' | 'null' | 'unknown';

export interface ExpressionTypeProblem {
  readonly kind: 'unknownField' | 'type';
  readonly message: string;
  readonly at: number;
}

/**
 * The types an expression's parts take, given each field's type (`fieldType` answers `undefined` for a field that
 * does not exist). Returns the problems: unknown fields and operands of the wrong type.
 */
export function checkExpressionTypes(
  node: ExpressionNode,
  fieldType: (reference: FieldReference) => ValueType | undefined,
): readonly ExpressionTypeProblem[] {
  const problems: ExpressionTypeProblem[] = [];
  const comparable = (a: ValueType, b: ValueType): boolean =>
    a === 'unknown' ||
    b === 'unknown' ||
    a === 'null' ||
    b === 'null' ||
    a === b ||
    (a === 'date' && b === 'string') ||
    (a === 'string' && b === 'date');
  const typeOf = (n: ExpressionNode): ValueType => {
    switch (n.kind) {
      case 'literal':
        return n.value === null ? 'null' : (typeof n.value as ValueType);
      case 'field': {
        const type = fieldType(n);
        if (type === undefined) {
          problems.push({
            kind: 'unknownField',
            message:
              n.scope === 'steps'
                ? `Unknown or unavailable upstream output "steps.${n.step}.${n.name}"`
                : n.scope === 'applicant'
                  ? `The applicant has no field "${n.name}"`
                  : `There is no form field "${n.name}"`,
            at: n.at,
          });
          return 'unknown';
        }
        return type;
      }
      case 'list':
        n.items.forEach(typeOf);
        return 'list';
      case 'unary': {
        const operand = typeOf(n.operand);
        if (n.op === '-' && operand !== 'number' && operand !== 'unknown')
          problems.push({
            kind: 'type',
            message: `"-" needs a number, not ${operand}`,
            at: n.at,
          });
        return n.op === '-' ? 'number' : 'boolean';
      }
      case 'binary': {
        const left = typeOf(n.left);
        const right = typeOf(n.right);
        switch (n.op) {
          case 'or':
          case 'and':
            return 'boolean';
          case '==':
          case '!=':
            if (left === 'list' || right === 'list' || !comparable(left, right))
              problems.push({
                kind: 'type',
                message: `Cannot compare ${left} with ${right}`,
                at: n.at,
              });
            return 'boolean';
          case '>':
          case '>=':
          case '<':
          case '<=':
            if (
              left === 'boolean' ||
              right === 'boolean' ||
              left === 'list' ||
              right === 'list' ||
              !comparable(left, right)
            )
              problems.push({
                kind: 'type',
                message: `"${n.op}" cannot compare ${left} with ${right}`,
                at: n.at,
              });
            return 'boolean';
          case 'hasAny':
          case 'hasAll':
            if (left !== 'list' && left !== 'unknown')
              problems.push({
                kind: 'type',
                message: 'Expected an array',
                at: n.at,
              });
            return 'boolean';
          case 'in':
          case 'not in':
            if (n.right.kind === 'list')
              for (const item of n.right.items) {
                const itemType = typeOf(item);
                if (!comparable(left, itemType))
                  problems.push({
                    kind: 'type',
                    message: `Cannot compare ${left} with ${itemType} in the list`,
                    at: item.at,
                  });
              }
            return 'boolean';
          default:
            if (n.op === '+' && left === 'string' && right === 'string')
              return 'string';
            for (const [side, type] of [
              [n.left, left],
              [n.right, right],
            ] as const)
              if (type !== 'number' && type !== 'unknown')
                problems.push({
                  kind: 'type',
                  message: `"${n.op}" needs numbers, not ${type}`,
                  at: side.at,
                });
            return 'number';
        }
      }
    }
  };
  typeOf(node);
  return problems;
}

export interface ExpressionScope {
  readonly relationKey?: (field: string) => string | undefined;
  readonly values: Readonly<Record<string, unknown>>;
  readonly steps?: ReadonlyMap<string, Readonly<Record<string, unknown>>>;
  readonly applicant?: Readonly<Record<string, unknown>>;
}

const isEmpty = (value: unknown): boolean =>
  value === null || value === undefined;

function same(a: unknown, b: unknown): boolean {
  if (isEmpty(a) && isEmpty(b)) return true;
  if (
    typeof a === 'number' &&
    typeof b === 'string' &&
    b.trim() !== '' &&
    !Number.isNaN(Number(b))
  )
    return a === Number(b);
  if (
    typeof b === 'number' &&
    typeof a === 'string' &&
    a.trim() !== '' &&
    !Number.isNaN(Number(a))
  )
    return b === Number(a);
  return a === b;
}

function numeric(value: unknown, op: string): number {
  if (typeof value === 'number') return value;
  // Decimal fields arrive as strings from some dialects.
  if (
    typeof value === 'string' &&
    value.trim() !== '' &&
    !Number.isNaN(Number(value))
  )
    return Number(value);
  throw new ExpressionEvaluationError(
    `"${op}" needs a number, got ${isEmpty(value) ? 'an empty value' : JSON.stringify(value)}`,
  );
}

function ordered(value: unknown, op: string): number | string {
  if (isEmpty(value))
    throw new ExpressionEvaluationError(
      `"${op}" cannot compare an empty value`,
    );
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'number' || typeof value === 'string') return value;
  throw new ExpressionEvaluationError(
    `"${op}" cannot compare ${JSON.stringify(value)}`,
  );
}

/** Evaluates a parsed expression, or throws `ExpressionEvaluationError`. */
export function evaluateExpression(
  node: ExpressionNode,
  scope: ExpressionScope,
): unknown {
  const value = (n: ExpressionNode): unknown => {
    switch (n.kind) {
      case 'literal':
        return n.value;
      case 'field': {
        const source =
          n.scope === 'steps' ? scope.steps?.get(n.step) : scope[n.scope];
        if (
          n.scope === 'steps' &&
          !n.name.startsWith('values.') &&
          (!source || !Object.hasOwn(source, n.name))
        )
          throw new ExpressionEvaluationError(
            `Missing step output "steps.${n.step}.${n.name}"`,
          );
        return (
          n.name
            .split('.')
            .reduce<unknown>(
              (value, key) =>
                value && typeof value === 'object' && Object.hasOwn(value, key)
                  ? Reflect.get(value, key)
                  : null,
              source,
            ) ?? null
        );
      }
      case 'list':
        return n.items.map(value);
      case 'unary':
        return n.op === 'not'
          ? !truthy(value(n.operand))
          : -numeric(value(n.operand), '-');
      case 'binary': {
        if (n.op === 'or')
          return truthy(value(n.left)) || truthy(value(n.right));
        if (n.op === 'and')
          return truthy(value(n.left)) && truthy(value(n.right));
        const left = value(n.left);
        const right = value(n.right);
        switch (n.op) {
          case '==':
            return same(left, right);
          case '!=':
            return !same(left, right);
          case 'hasAny':
          case 'hasAll': {
            if (!Array.isArray(left) || !left.length || !Array.isArray(right))
              return false;
            const key =
              (n.left.kind === 'field' && n.left.scope === 'values'
                ? scope.relationKey?.(n.left.name)
                : undefined) ?? 'id';
            const has = (needle: unknown) =>
              left.some((item: unknown) => {
                if (item && typeof item === 'object') {
                  return (
                    Object.hasOwn(item, key) &&
                    same(Reflect.get(item, key), needle)
                  );
                }
                return same(item, needle);
              });
            return n.op === 'hasAny' ? right.some(has) : right.every(has);
          }
          case 'in':
          case 'not in': {
            const found = (right as unknown[]).some((item) => same(left, item));
            return n.op === 'in' ? found : !found;
          }
          case '>':
          case '>=':
          case '<':
          case '<=': {
            let a = ordered(left, n.op);
            let b = ordered(right, n.op);
            if (typeof a !== typeof b) {
              a = numeric(a, n.op);
              b = numeric(b, n.op);
            }
            if (n.op === '>') return a > b;
            if (n.op === '>=') return a >= b;
            if (n.op === '<') return a < b;
            return a <= b;
          }
          case '+':
            if (typeof left === 'string' && typeof right === 'string')
              return left + right;
            return numeric(left, '+') + numeric(right, '+');
          case '-':
            return numeric(left, '-') - numeric(right, '-');
          case '*':
            return numeric(left, '*') * numeric(right, '*');
          case '/': {
            const divisor = numeric(right, '/');
            if (divisor === 0)
              throw new ExpressionEvaluationError('Division by zero');
            return numeric(left, '/') / divisor;
          }
          case '%': {
            const divisor = numeric(right, '%');
            if (divisor === 0)
              throw new ExpressionEvaluationError('Division by zero');
            return numeric(left, '%') % divisor;
          }
        }
      }
    }
  };
  return value(node);
}

function truthy(value: unknown): boolean {
  return (
    value !== null &&
    value !== undefined &&
    value !== false &&
    value !== 0 &&
    value !== ''
  );
}

/** Whether a condition holds: its value is truthy. Throws `ExpressionEvaluationError` like `evaluateExpression`. */
export function conditionHolds(
  node: ExpressionNode,
  scope: ExpressionScope,
): boolean {
  return truthy(evaluateExpression(node, scope));
}
