import { parse } from '@babel/parser';
import type { Node } from '@babel/types';

/** Include type-only nodes which disappear before esbuild resolves imports. */
export function visitSource(
  contents: string,
  visit: (node: Node, parent?: Node) => void,
): void {
  function walk(node: Node, parent?: Node) {
    visit(node, parent);
    for (const child of Object.values(node) as unknown[]) {
      for (const item of Array.isArray(child)
        ? (child as unknown[])
        : [child]) {
        if (
          item &&
          typeof item === 'object' &&
          'type' in item &&
          typeof item.type === 'string'
        )
          walk(item as Node, node);
      }
    }
  }
  walk(
    parse(contents, {
      sourceType: 'module',
      plugins: ['typescript'],
      createImportExpressions: true,
    }),
  );
}
