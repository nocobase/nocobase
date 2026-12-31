import { hookAccessSchema } from '../../shared/definition/access.js';
import { z } from 'zod';
import type {
  ApprovalProblem,
  ApprovalProblemCode,
} from '../../shared/definition/problems.js';
import {
  hookConditions,
  type ExtensionHookActions,
  type HookManifestItem,
} from '../../shared/hook-manifest.js';
import type { PluginNodeHooks } from '../../shared/definition/node-types.js';
import { parseNodeHookName } from './hook-checks.js';
import type { HookSource } from './hook-source.js';

const title = z
  .string()
  .min(1)
  .refine((v) => v.trim().length > 0);
const metadata = z.strictObject({
  id: title,
  title,
  description: title,
  kind: z.enum(['validate', 'compute', 'write', 'function', 'custom']),
  when: z
    .strictObject({
      outcome: z.array(title).min(1).optional(),
      action: z.array(title).min(1).optional(),
      summary: title.optional(),
    })
    .optional(),
});
const effectsSchema = z.object({
  dataAccess: z.array(hookAccessSchema).optional(),
  reads: z.array(z.string()),
  writes: z.array(z.string()),
  functions: z.array(z.string()),
  setFields: z.array(z.string()),
  setsRefKey: z.boolean(),
});
export const manifestItemSchema: z.ZodType<HookManifestItem> = metadata
  .partial()
  .extend({
    id: z.string(),
    moment: z.string(),
    scope: z.enum(['approval', 'node']),
    nodeKey: z.string().optional(),
    blocking: z.boolean(),
    file: z.string().optional(),
    line: z.number().optional(),
    detectedEffects: effectsSchema,
  }) as z.ZodType<HookManifestItem>;
export type OutlineEntry = Record<string, unknown>;
export function projectHooks(
  entries: Record<string, OutlineEntry>,
  sources: ReadonlyMap<string, HookSource>,
  options: {
    messages?: Readonly<Record<string, string>>;
    nodes?: ReadonlyMap<string, string>;
    eventFiles?: ReadonlyMap<string, string>;
    /** What the installed extensions add; left out, `when.action` and a step's `when.outcome` are not checked. */
    actions?: ExtensionHookActions;
  } = {},
): { items: HookManifestItem[]; problems: ApprovalProblem[] } {
  const { messages, nodes, eventFiles, actions } = options;
  const items: HookManifestItem[] = [];
  const problems: ApprovalProblem[] = [];
  const ids = new Set<string>();
  for (const [moment, entry] of Object.entries(entries)) {
    const parsed = parseNodeHookName(moment);
    const nodeKey =
      parsed?.key ?? (moment === 'afterEnd' ? undefined : 'start');
    const blocking = moment === 'beforeStart' || parsed?.moment === 'beforeAct';
    const source = sources.get(moment);
    const moduleFile = eventFiles?.get(moment);
    const file = moduleFile ?? source?.file;
    const line = moduleFile && source?.file !== moduleFile ? 1 : source?.line;
    const result = metadata.safeParse(entry);
    const meta = result.success ? result.data : undefined;
    const candidate = z.object({ id: title }).safeParse(entry);
    const id = candidate.success ? candidate.data.id : moment;
    const add = (
      code: ApprovalProblemCode,
      message: string,
      level: ApprovalProblem['level'] = 'error',
    ) => {
      problems.push({
        code,
        level,
        message,
        file: file ?? 'hooks/',
        ...(line === undefined ? {} : { line }),
        params: { hookId: id, moment },
      });
    };
    const detectedEffects = source?.effects ?? {
      reads: [],
      writes: [],
      functions: [],
      setFields: [],
      setsRefKey: false,
    };
    items.push({
      id,
      moment,
      scope: nodeKey ? 'node' : 'approval',
      ...(nodeKey ? { nodeKey } : {}),
      blocking,
      ...(meta as Partial<HookManifestItem> | undefined),
      ...(file ? { file } : {}),
      ...(line === undefined ? {} : { line }),
      detectedEffects,
    });
    if (!meta) {
      for (const issue of result.error?.issues ?? [])
        add(
          issue.path[0] === 'when'
            ? 'HOOKS_WHEN_INVALID'
            : 'HOOKS_METADATA_REQUIRED',
          moment + ' ' + issue.path.join('.') + ' ' + issue.message,
        );
      continue;
    }
    if (ids.has(id))
      add('HOOKS_DUPLICATE_ID', 'Duplicate event id "' + id + '".');
    ids.add(id);
    const allowed = hookConditions(
      moment,
      parsed && nodes?.get(parsed.key),
      actions,
    );
    if (
      // Only the installed extensions know the outcomes of a plugin step.
      ((actions || !parsed) &&
        meta.when?.outcome?.some((v) => !allowed.outcome.includes(v))) ||
      (actions && meta.when?.action?.some((v) => !allowed.action.includes(v)))
    )
      add('HOOKS_WHEN_INVALID', 'Unsupported condition for ' + moment + '.');
    const labels = [meta.title, meta.description, meta.when?.summary];
    for (const label of labels)
      if (
        messages &&
        label &&
        /^[A-Za-z][\w-]*(?:\.[\w-]+)+$/.test(label) &&
        !Object.hasOwn(messages, label)
      )
        add(
          'HOOKS_LOCALE_MISSING',
          'Missing event translation "' + label + '".',
        );
  }
  return { items, problems };
}

/** The hook actions the task actions of `extensions` report and their steps with hooks, as `hookConditions` takes them. */
export function extensionHookActions(
  extensions: readonly Pick<
    import('../spi.js').ApprovalCheckExtension,
    'runtime'
  >[] = [],
): ExtensionHookActions {
  const act: string[] = [];
  const afterAct: string[] = [];
  const nodeTypes = new Map<string, PluginNodeHooks>();
  for (const { runtime } of extensions) {
    for (const { type, hooks, outcomes } of runtime.nodeTypes.values())
      if (hooks?.length)
        nodeTypes.set(type, {
          hooks,
          outcomes: [
            ...new Set([...outcomes, 'rejected', 'returned', 'cancelled']),
          ],
        });
    for (const handler of runtime.taskActions.values())
      (handler.afterActOnly ? afterAct : act).push(
        ...Object.keys(handler.hookActions ?? {}),
      );
  }
  return { act, afterAct, nodeTypes };
}
