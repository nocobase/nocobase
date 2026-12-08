import {
  clientEnvKeys,
  clientEnvMessage,
  commandOutputMessages,
  partialClockFakeMessage,
} from '../lint/policy.js';

interface Node {
  type: string;
  name?: string;
  value?: unknown;
  computed?: boolean;
  object?: Node;
  property?: Node;
  callee?: Node;
  left?: Node;
  arguments?: Node[];
}

type Rule = {
  create(context: {
    report(diagnostic: { node: Node; message: string }): void;
  }): Record<string, (node: Node) => void>;
};

const noClientEnv: Rule = {
  create(context) {
    return {
      MemberExpression(node) {
        const { object, property } = node;
        if (
          object?.type === 'MemberExpression' &&
          object.object?.type === 'MetaProperty' &&
          object.property?.name === 'env' &&
          !clientEnvKeys.includes(property?.name ?? '')
        )
          context.report({ node, message: clientEnvMessage });
      },
    };
  },
};

const noDirectCommandOutput: Rule = {
  create(context) {
    return {
      CallExpression(node) {
        const { callee } = node;
        if (
          callee?.type !== 'MemberExpression' ||
          callee.object?.type !== 'ThisExpression'
        )
          return;
        const name = callee.property?.name ?? '';
        if (Object.hasOwn(commandOutputMessages, name))
          context.report({ node, message: commandOutputMessages[name] });
      },
    };
  },
};

const globalObjects = ['globalThis', 'global', 'window', 'self'];

const stringValue = (node: Node | undefined): string | undefined =>
  node?.type === 'Literal' && typeof node.value === 'string'
    ? node.value
    : undefined;

// The property a member expression names, written either `a.b` or `a['b']`.
const propertyName = (node: Node): string | undefined =>
  node.computed ? stringValue(node.property) : node.property?.name;

const isGlobalObject = (node: Node | undefined): boolean =>
  node?.type === 'Identifier' && globalObjects.includes(node.name ?? '');

const isDate = (node: Node | undefined): boolean =>
  (node?.type === 'Identifier' && node.name === 'Date') ||
  (node?.type === 'MemberExpression' &&
    isGlobalObject(node.object) &&
    propertyName(node) === 'Date');

// `Date.now`, or the global `Date` itself.
const isClock = (target: Node | undefined, key: string | undefined) =>
  (isDate(target) && key === 'now') ||
  (isGlobalObject(target) && key === 'Date');

const noPartialClockFake: Rule = {
  create(context) {
    const report = (node: Node) =>
      context.report({ node, message: partialClockFakeMessage });
    return {
      AssignmentExpression(node) {
        const { left } = node;
        if (
          left?.type === 'MemberExpression' &&
          isClock(left.object, propertyName(left))
        )
          report(node);
      },
      CallExpression(node) {
        const { callee } = node;
        const [first, second] = node.arguments ?? [];
        const method =
          callee?.type === 'Identifier'
            ? callee.name
            : callee?.type === 'MemberExpression'
              ? propertyName(callee)
              : undefined;
        const onObject =
          callee?.type === 'MemberExpression' &&
          callee.object?.type === 'Identifier' &&
          callee.object.name === 'Object';
        if (
          ((method === 'spyOn' || (method === 'defineProperty' && onObject)) &&
            isClock(first, stringValue(second))) ||
          (method === 'stubGlobal' && stringValue(first) === 'Date')
        )
          report(node);
      },
    };
  },
};

const plugin: { rules: Record<string, Rule> } = {
  rules: {
    'no-client-env': noClientEnv,
    'no-direct-command-output': noDirectCommandOutput,
    'no-partial-clock-fake': noPartialClockFake,
  },
};
export default plugin;
