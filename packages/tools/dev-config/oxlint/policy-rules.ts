import {
  clientEnvKeys,
  clientEnvMessage,
  commandOutputMessages,
} from '../lint/policy.js';

interface Node {
  type: string;
  name?: string;
  object?: Node;
  property?: Node;
  callee?: Node;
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

const plugin: { rules: Record<string, Rule> } = {
  rules: {
    'no-client-env': noClientEnv,
    'no-direct-command-output': noDirectCommandOutput,
  },
};
export default plugin;
