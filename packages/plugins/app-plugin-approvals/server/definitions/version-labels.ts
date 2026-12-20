import type { Flow, FlowNode } from '../../shared/definition/types.js';
import { flattenMessages } from '../../shared/definition/locale.js';

const LOCALE_KEY = /^[A-Za-z][A-Za-z0-9_-]*(?:\.[A-Za-z0-9_-]+)+$/;

export function parse<T>(text: string | undefined): T | undefined {
  if (text === undefined) return undefined;
  try {
    return JSON.parse(text) as T;
  } catch {
    return undefined;
  }
}

function* walk(nodes: readonly FlowNode[]): Generator<FlowNode> {
  for (const node of nodes) {
    yield node;
    if (node.type === 'branch')
      for (const branch of node.branches ?? []) yield* walk(branch.nodes ?? []);
  }
}

export function flowNodes(files: Readonly<Record<string, string>>): FlowNode[] {
  const flow = parse<Flow>(files['flow.json']);
  return Array.isArray(flow?.nodes) ? [...walk(flow.nodes)] : [];
}

/** A name as a page shows it: a locale key resolved in the files' locales, else the text itself. */
export function textOf(
  files: Readonly<Record<string, string>>,
  value: string | undefined,
  locale: string | undefined,
): string {
  if (!value) return '';
  if (!LOCALE_KEY.test(value)) return value;
  for (const candidate of [locale, 'en-US'])
    if (candidate) {
      const texts = parse<Record<string, unknown>>(
        files[`locales/${candidate}.json`],
      );
      const text = texts ? flattenMessages(texts)[value] : undefined;
      if (typeof text === 'string') return text;
    }
  return value;
}

/** Every node's name on one side, so a change is named as that version calls the node. */
export function nodeNames(
  files: Readonly<Record<string, string>>,
  locale?: string,
): Record<string, string> {
  return Object.fromEntries(
    flowNodes(files).map((node) => [
      node.key,
      textOf(files, node.name, locale) || node.key,
    ]),
  );
}
