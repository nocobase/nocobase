import { placedNodes } from '../../shared/definition/node-paths.js';
import { nodeHookPhases } from '../../shared/definition/node-types.js';
import { hasCompiler } from './typescript.js';
import { mergeAccess } from './hook-access.js';
import type { HookSource } from './hook-source.js';
import { checkWriteBackCalls } from './write-back-check.js';
import type { HookAccess } from '../../shared/definition/access.js';
/**
 * The checks of an approval's event files (`docs/approval/spec/hooks.md` section 11.2), on saving a draft, in
 * the draft check, on importing and publishing, and in `approvals check`. The file is compiled with the `lib/*.ts` it
 * imports, type-checked against `approval-env.d.ts`, and loaded once in the sandbox to read which hooks it defines.
 */
import {
  START_HOOK_PHASES,
  END_HOOK_PHASES,
  NODE_HOOK_PHASES,
  type HookManifestItem,
} from '../../shared/hook-manifest.js';
import { hookProbes, hookSites, probeActor } from './hook-probe.js';
import { hookCanSetField } from './hook-set.js';
import { modelValidators } from '../definitions/model-validation.js';

import {
  extensionHookActions,
  projectHooks,
  type OutlineEntry,
} from './hook-metadata.js';
import type { JsonObject } from '@nocobase/lifecycle';
import { createHash } from 'node:crypto';
import type {
  ApprovalProblem,
  ApprovalProblemCode,
} from '../../shared/definition/problems.js';
import type { FieldPermissions, Flow } from '../../shared/definition/types.js';
import {
  MODEL_FILE,
  parseDocumentModel,
} from '../../shared/definition/model.js';
import type {
  ApprovalPackage,
  ApprovalCheckContext,
} from '../definitions/check.js';
import {
  approvalEnv,
  CodeCompileError,
  compileCode,
  typecheckCode,
  type CodeDiagnostic,
  type CodeSource,
} from './compile.js';
import { flattenMessages } from '../compiler/compile.js';
import {
  exampleReturn,
  inspectHookSource,
  checkHookData,
  parseNodeHookName,
} from './hook-checks.js';
import { readMethods } from './hook-data.js';
import { evaluateInSandbox, executeHook, SandboxError } from './sandbox.js';

const HOOK_ENTRY = '__approval-hooks.ts';
const UNSUPPORTED_HOOK_FILE = 'hooks.ts';
export const HOOKS_LIBRARY = '@nocobase/app-plugin-approvals/hooks';
/** Shared helpers imported by event files. */
export const isHooksLibFile = (path: string): boolean =>
  /^lib\/[^/]+\.ts$/.test(path);

/** The flat names of section 3. */
const FLOW_HOOKS = new Set<string>([...START_HOOK_PHASES, ...END_HOOK_PHASES]);
const NODE_HOOKS = new Set<string>(NODE_HOOK_PHASES);

/** What the sandbox reads of the default export: the type of each value, by its place. */
interface HooksOutline {
  readonly keys: Record<string, string>;
  readonly entries: Record<string, OutlineEntry>;
}

export const HOOKS_GLOBAL = '__approvalHooks';

const ENTRY = `import hooks from '#entry';
import { eventIdempotencyKey } from '${HOOKS_LIBRARY}';
const kind = (value) => (value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value);
const plain = (value) => kind(value) === 'object';
const structured = value => plain(value) && value.__approvalEvent === true && typeof value.run === 'function';
const describe = value => {
  const { run, __approvalEvent, ...metadata } = value;
  return metadata;
};
export const outline = () => {
  const entries = plain(hooks) ? Object.entries(hooks) : [];
  return {
    keys: Object.fromEntries(entries.map(([name, value]) => [name, structured(value) ? 'event' : kind(value)])),
    entries: Object.fromEntries(entries.filter(([, value]) => structured(value))
      .map(([name, value]) => [name, describe(value)])),
  };
};
export const run = async ({ name, before, context, probe }, host) => {
  const declaration = Object.hasOwn(hooks ?? {}, name) ? hooks[name] : undefined;
  if (declaration === undefined) return null;
  const reads = ['findOne', 'findMany', 'count', 'exists'];
  const writes = ['createOne', 'updateMany', 'upsertOne', 'deleteMany'];
  const methods = (names, call) => Object.freeze(Object.fromEntries(
    names.map(method => [method, options => call(method, options ?? {})]),
  ));
  const repository = (collection) => methods([...reads, ...writes],
    (method, options) => host('repository', collection, method, options));
  const connection = (name) => Object.freeze({
    repository: (collection) => methods(reads, (method, options) => host('external', name, collection, method, options)),
    outbox: (collection) => methods(writes, (method, options) => host('outbox', name, collection, method, options)),
  });
  const log = Object.fromEntries(['info', 'warn', 'error'].map(level => [
    level, (message, details) => { void host('log', level, message, details); },
  ]));
  const { messages, ...data } = context;
  const t = (key, vars) => (Object.hasOwn(messages, key) ? messages[key] : key)
    .replace(/{{\\s*([^}]+?)\\s*}}/g, (_, name) => Object.hasOwn(vars ?? {}, name) ? String(vars[name]) : '');
  let rejection;
  let document = data.document;
  const extras = before ? {
    reject: (errors) => {
      rejection = Array.isArray(errors) ? errors : [errors];
      return rejection;
    },
  } : {
    enqueue: (name,args,options = {}) => host('enqueue',name,args,options),
    setRefKey: async (value) => {
      await host('setRefKey', value);
      document = { ...document, refKey: value };
    },
  };
  const contextFor = (values, id) => Object.freeze({
    ...data, values, get document() { return document; },
    idempotencyKey: eventIdempotencyKey(data.idempotencyKey, id),
    ...extras, db: Object.freeze({ repository, connection }), log: Object.freeze(log), t,
    ...(before ? {} : {
      writeBack: (value, options) => {
        if (value == null) return Promise.resolve([]);
        const match = value === values ? null : Object.keys(values).find(
          name => typeof value === 'object' && values[name] === value,
        );
        if (match === undefined) throw new Error('Pass ctx.values or one of its top-level objects or arrays to writeBack.');
        return host('writeBack', match, options);
      },
    }),
    fn: async (name, args) => {
      const response = await host('fn', name, args, id);
      if (!before) document = { ...document, refKey: response.refKey };
      return response.result;
    },
  });
  const checkProbeSet = patch => {
    const forbidden = Object.keys(patch).find(field => !probe.setFields.includes(field));
    if (forbidden !== undefined) throw new Error('A hook cannot set "' + forbidden + '" in "' + probe.column + '".');
  };
  if (!structured(declaration)) throw new Error('Expected one hook per moment');
  const id = declaration.id;
  if ((declaration.when?.outcome && !declaration.when.outcome.includes(data.outcome)) ||
      (declaration.when?.action && !declaration.when.action.includes(data.action)))
    return probe ? { failures: [] } : null;
  try {
    const result = await declaration.run(contextFor(data.values, id));
    if (rejection) return probe ? { failures: [] } : { rejection };
    if (before && result != null &&
        (!plain(result) || Object.keys(result).some(key => key !== 'set') ||
         (result.set !== undefined && !plain(result.set)))) throw new Error('Invalid interceptor result');
    if (probe) {
      checkProbeSet(result?.set ?? {});
      return { failures: [], set: result?.set };
    }
    return before ? result ?? null : null;
  } catch (error) {
    if (!probe) throw error;
    return { failures: [{ id, message: String(error?.message ?? error) }] };
  }
};`;

export const isHookFile = (path: string): boolean =>
  /^hooks\/[^/]+\.ts$/.test(path);

interface HookModules extends CodeSource {
  readonly eventFiles: ReadonlyMap<string, string>;
  readonly entryLines: ReadonlyMap<number, string>;
}

/** Assemble a private entry so the sandbox and the type checker see the same moment map. */
function hooksSource(files: ReadonlyMap<string, string>): HookModules {
  const paths = [...files.keys()].filter(isHookFile).sort();
  const eventFiles = new Map<string, string>();
  const entryLines = new Map<number, string>();
  const lines = [
    `import type { ApprovalHooks } from '${HOOKS_LIBRARY}';`,
    "import type { Values, NodeKey } from './approval-env';",
  ];
  for (const [index, path] of paths.entries()) {
    const moment = path.slice('hooks/'.length, -'.ts'.length);
    eventFiles.set(moment, path);
    entryLines.set(
      lines.push(`import event${index} from ${JSON.stringify('./' + path)};`),
      path,
    );
  }
  lines.push('export default {');
  for (const [index, [moment, path]] of [...eventFiles].entries())
    entryLines.set(
      lines.push(`  ${JSON.stringify(moment)}: event${index},`),
      path,
    );
  lines.push('} satisfies ApprovalHooks<Values, NodeKey>;');
  files = new Map(files).set(HOOK_ENTRY, lines.join('\n'));
  return {
    files,
    entry: HOOK_ENTRY,
    library: HOOKS_LIBRARY,
    eventFiles,
    entryLines,
    imports: (path) => isHooksLibFile(path) || isHookFile(path),
    importsLabel: 'hooks/*.ts and lib/*.ts',
  };
}

interface Artifact {
  source: string;
  script: string;
  analysis: [string, HookSource][];
  checked?: string;
}
const restored = new WeakMap<ReadonlyMap<string, string>, string>();
const artifacts = new WeakMap<ReadonlyMap<string, string>, Artifact>();
const digest = (text: string) =>
  createHash('sha256').update(text).digest('hex');
const runtime = digest('1:' + ENTRY);
function fingerprint(files: ReadonlyMap<string, string>) {
  return digest(
    runtime +
      JSON.stringify(
        [...files]
          .filter(([path]) => isHookFile(path) || isHooksLibFile(path))
          .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
      ),
  );
}

export function compiledHooks(
  files: ReadonlyMap<string, string>,
): string | null {
  const artifact = artifacts.get(files);
  if (!artifact) return null;
  const body = JSON.stringify(artifact);
  return digest(body) + body;
}

/** Only restore artifacts from the deployment manifest or the version store, never an uploaded package. */
export function restoreHooks(
  files: ReadonlyMap<string, string>,
  stored?: string | null,
): boolean {
  if (!stored) return false;
  if (restored.get(files) === stored) return true;
  if (digest(stored.slice(64)) !== stored.slice(0, 64)) return false;
  const artifact = JSON.parse(stored.slice(64)) as Artifact;
  if (artifact.source !== fingerprint(files)) return false;
  restored.set(files, stored);
  artifacts.set(files, artifact);
  scripts.set(files, Promise.resolve(artifact.script));
  return true;
}

export function versionMap(
  files: Readonly<Record<string, string>>,
  stored?: string | null,
): Map<string, string> {
  const map = new Map(Object.entries(files));
  restoreHooks(map, stored);
  return map;
}

async function analyze(
  files: ReadonlyMap<string, string>,
  source: HookModules,
) {
  const artifact = artifacts.get(files);
  if (artifact && (artifact.checked || !hasCompiler()))
    return new Map(artifact.analysis);
  if (!hasCompiler())
    return (await import('./legacy-hooks.js')).legacySources(
      source.files,
      source.eventFiles,
    );
  return (await import('./hook-source.js')).hookSources(
    source.files,
    source.entry,
    source.eventFiles,
  );
}

/** A running historical version can execute again, but compilation alone never authorizes activation. */
export async function legacyHooks(
  files: ReadonlyMap<string, string>,
): Promise<string | null> {
  if (![...files.keys()].some(isHookFile)) return null;
  const script = await compileHooks(files);
  const analysis = await analyze(files, hooksSource(files));
  artifacts.set(files, {
    source: fingerprint(files),
    script,
    analysis: [...analysis],
  });
  return compiledHooks(files);
}

const compiled = new Map<string, Promise<string>>();
const scripts = new WeakMap<ReadonlyMap<string, string>, Promise<string>>();

/** Checks and locked versions share the same cached compilation. */
export function compileHooks(
  files: ReadonlyMap<string, string>,
): Promise<string> {
  const cached = scripts.get(files);
  if (cached) return cached;
  const key = fingerprint(files);
  let script = compiled.get(key);
  if (!script) {
    script = compileCode(hooksSource(files), ENTRY, HOOKS_GLOBAL);
    compiled.set(key, script);
    if (compiled.size > 256) compiled.delete(compiled.keys().next().value!);
  }
  scripts.set(files, script);
  return script;
}

function isTimeout(error: unknown): boolean {
  return error instanceof SandboxError && error.kind === 'timeout';
}

async function retryTimeout<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    if (!isTimeout(error)) throw error;
    return run();
  }
}

const outlines = new WeakMap<Promise<string>, Promise<HooksOutline>>();

function outlineOf(files: ReadonlyMap<string, string>): Promise<HooksOutline> {
  const script = compileHooks(files);
  let outline = outlines.get(script);
  if (!outline) {
    outline = script.then(
      async (code) =>
        (await retryTimeout(() =>
          evaluateInSandbox(
            code,
            HOOKS_GLOBAL,
            'outline',
            [],
            new Date(0).toISOString(),
          ),
        )) as HooksOutline,
    );
    outlines.set(script, outline);
    void outline.catch(() => outlines.delete(script));
  }
  return outline;
}

export async function hookManifest(
  files: ReadonlyMap<string, string>,
): Promise<HookManifestItem[]> {
  if (![...files.keys()].some(isHookFile)) return [];
  try {
    const outline = await outlineOf(files);
    const source = hooksSource(files);
    return projectHooks(outline.entries, await analyze(files, source), {
      eventFiles: source.eventFiles,
    }).items;
  } catch (error) {
    if (error instanceof CodeCompileError || error instanceof SandboxError)
      return [];
    throw error;
  }
}

const runtimeValidation = new WeakMap<
  ReadonlyMap<string, string>,
  Promise<void>
>();
export function validateHookDeclarations(
  files: ReadonlyMap<string, string>,
): Promise<void> {
  const cached = runtimeValidation.get(files);
  if (cached) return cached;
  const validation = outlineOf(files).then((outline) => {
    const { problems } = projectHooks(outline.entries, new Map());
    const invalid = problems.find((p) => p.level === 'error');
    if (invalid) throw new Error(invalid.message);
  });
  runtimeValidation.set(files, validation);
  void validation.catch(() => runtimeValidation.delete(files));
  return validation;
}

/** Treat load failures as present so invocation reports the error for the operation's event. */
export async function hasHook(
  files: ReadonlyMap<string, string>,
  name: string,
): Promise<boolean> {
  try {
    const { keys } = await outlineOf(files);
    return Object.hasOwn(keys, name) && keys[name] !== 'undefined';
  } catch {
    return true;
  }
}

function parse<T>(text: string | undefined): T | undefined {
  if (text === undefined) return undefined;
  try {
    return JSON.parse(text) as T;
  } catch {
    return undefined;
  }
}

const problem = (
  code: ApprovalProblemCode,
  message: string,
  diagnostic: Partial<CodeDiagnostic> = {},
  params?: Record<string, string>,
): ApprovalProblem => ({
  level: 'error',
  code,
  file: diagnostic.file ?? 'hooks/',
  ...(diagnostic.line === undefined ? {} : { line: diagnostic.line }),
  ...(diagnostic.column === undefined ? {} : { column: diagnostic.column }),
  message,
  ...(params ? { params } : {}),
});

/** Compute the review inventory without compiling or executing user code. */
export async function hookDataAccess(
  files: ReadonlyMap<string, string>,
  db: ApprovalCheckContext['relationDatabase'],
): Promise<HookAccess[]> {
  if (![...files.keys()].some(isHookFile)) return [];
  const source = hooksSource(files);
  const sources = await analyze(files, source);
  const access = [...sources.values()].flatMap((entry) =>
    entry.calls.map((call) => call.access),
  );
  const model = parseDocumentModel(files.get(MODEL_FILE));
  if (model?.type === 'object' && model.properties)
    await checkWriteBackCalls(sources, model, access, db);
  return mergeAccess(access);
}

/** Check event declarations and data access. */
export async function checkApprovalHooks(
  pkg: ApprovalPackage,
  context: ApprovalCheckContext,
  verifiedBuild = false,
): Promise<ApprovalProblem[]> {
  const problems: ApprovalProblem[] = [];
  if (pkg.files.has(UNSUPPORTED_HOOK_FILE))
    problems.push(
      problem(
        'HOOKS_SHAPE',
        'Use hooks/<moment>.ts with defineHook for each event.',
        {
          file: UNSUPPORTED_HOOK_FILE,
        },
      ),
    );
  if (problems.length) return problems;
  if (![...pkg.files.keys()].some(isHookFile)) return problems;
  const flow = parse<Flow>(pkg.files.get('flow.json'));
  const nodes = new Map<string, string>();
  for (const { node } of placedNodes(flow?.nodes ?? []))
    if (typeof node.key === 'string') nodes.set(node.key, node.type);
  const actions = extensionHookActions(context.extensions);
  const source = hooksSource(pkg.files);
  const position = (moment: string): Partial<CodeDiagnostic> => {
    const file = source.eventFiles.get(moment);
    return file ? { file, line: 1 } : {};
  };
  for (const name of source.eventFiles.keys()) {
    if (FLOW_HOOKS.has(name)) continue;
    const node = parseNodeHookName(name);
    if (!node || !NODE_HOOKS.has(node.moment)) {
      problems.push(
        problem(
          'HOOKS_SHAPE',
          `"${name}" is not a hook: use beforeStart, afterStart, afterEnd or node.<key>.<moment>`,
          position(name),
        ),
      );
      continue;
    }
    const { key, moment } = node;
    const type = nodes.get(key);
    if (type === undefined) {
      problems.push(
        problem(
          'HOOKS_UNKNOWN_NODE',
          `${name}: flow.json has no node "${key}"`,
          position(name),
          { key },
        ),
      );
      continue;
    }
    const phases = nodeHookPhases(type, actions.nodeTypes);
    if (!phases.some((phase) => phase === moment))
      problems.push(
        problem(
          'HOOKS_SHAPE',
          phases.length
            ? `${name}: node "${key}" (${type}) supports only ${phases.join(', ')}.`
            : `${name}: node "${key}" (${type}) does not support node hooks. Use afterEnter on the next approve or handle node, or afterEnd on the approval.`,
          position(name),
        ),
      );
  }
  if (problems.length) return problems;
  const model = parseDocumentModel(pkg.files.get(MODEL_FILE));
  if (model?.type !== 'object' || !model.properties) return problems;
  const env = approvalEnv({
    model,
    // Keep the compiled environment fingerprint stable, including plugin keys but excluding branches.
    nodeKeys: [...nodes]
      .filter(([, type]) => type !== 'branch')
      .map(([key]) => key),
    pluginTypes: new Map(
      [...(actions.nodeTypes ?? [])]
        .filter(([type]) => [...nodes.values()].includes(type))
        .map(([type, { outcomes }]) => [type, outcomes]),
    ),
    ...(context.functions ? { functions: context.functions } : {}),
  });
  const extensionTypes =
    context.extensions
      ?.flatMap(({ runtime }) => runtime.hookTypes)
      .join('\n') ?? '';
  const checked = digest(env + extensionTypes);
  const artifact = artifacts.get(pkg.files);
  const compiler = hasCompiler();
  if (!compiler && artifact?.checked !== checked)
    return [
      problem(
        'HOOKS_TYPE',
        'Put this approval back in the repository and rebuild the application before using this version.',
        { file: 'flow.json' },
        { rebuild: 'required' },
      ),
    ];
  let script: string;
  try {
    script = await compileHooks(pkg.files);
  } catch (error) {
    if (!(error instanceof CodeCompileError)) throw error;
    return error.diagnostics.map((diagnostic) =>
      problem('HOOKS_COMPILE', diagnostic.message, diagnostic),
    );
  }
  if (compiler)
    for (const diagnostic of await typecheckCode(
      source,
      env + extensionTypes,
    )) {
      const file =
        diagnostic.file === HOOK_ENTRY && diagnostic.line
          ? source.entryLines.get(diagnostic.line)
          : undefined;
      problems.push(
        problem(
          'HOOKS_TYPE',
          diagnostic.message,
          file ? { file, line: 1 } : diagnostic,
        ),
      );
    }

  let outline: HooksOutline;
  try {
    outline = await outlineOf(pkg.files);
  } catch (error) {
    if (!(error instanceof SandboxError)) throw error;
    problems.push(
      problem(
        isTimeout(error) ? 'HOOKS_LOAD_TIMEOUT' : 'HOOKS_SHAPE',
        `Hook code fails when it is loaded: ${error.message}`,
      ),
    );
    return problems;
  }

  for (const [name, type] of Object.entries(outline.keys)) {
    if (type !== 'event')
      problems.push(
        problem(
          'HOOKS_SHAPE',
          name + ' must default-export one defineHook declaration.',
          position(name),
        ),
      );
  }
  const locale = context.defaultLocale ?? 'en-US';
  const messages = parse<object>(pkg.files.get(`locales/${locale}.json`)) ?? {};
  const sources = await analyze(pkg.files, source);
  if (compiler && !problems.length)
    artifacts.set(pkg.files, {
      source: fingerprint(pkg.files),
      script,
      analysis: [...sources],
      checked,
    });
  const projection = projectHooks(outline.entries, sources, {
    messages: flattenMessages(messages),
    nodes,
    eventFiles: source.eventFiles,
    actions,
  });
  problems.push(...projection.problems);
  const permissions = parse<FieldPermissions>(
    pkg.files.get('permissions.json'),
  );
  problems.push(
    ...inspectHookSource(sources, model, permissions, messages, context),
  );
  if (problems.some(({ level }) => level === 'error')) return problems;
  problems.push(
    ...(await checkHookData(sources, context)),
    ...(await checkWriteBackCalls(
      sources,
      model,
      [],
      context.relationDatabase,
      new Set(
        context.extensions?.flatMap(({ runtime }) => [
          ...runtime.reservedHookCollections,
        ]),
      ),
    )),
  );
  if (problems.some(({ level }) => level === 'error')) return problems;

  // Only a verified startup artifact was already probed against these types at build time.
  if (verifiedBuild && artifact?.checked === checked) return problems;

  const interceptors = new Map(
    projection.items
      .filter((item) => item.blocking)
      .map((item) => [item.moment, item]),
  );
  if (!interceptors.size) return problems;
  const translations = flattenMessages(messages);
  const sites = hookSites(flow?.nodes);
  for (const probe of hookProbes(sites, translations, context.extensions)) {
    const name = probe.event;
    const item = interceptors.get(name);
    if (
      !item ||
      (item.when?.action &&
        (!probe.action || !item.when.action.includes(probe.action)))
    )
      continue;
    const label =
      probe.event +
      (probe.action
        ? ' (' + probe.action + ')'
        : probe.column === 'resubmit'
          ? ' (resubmit)'
          : '');
    try {
      const { failures, set } = (await retryTimeout(() =>
        executeHook(
          script,
          HOOKS_GLOBAL,
          {
            name,
            before: true,
            probe: {
              column: probe.column,
              setFields: probe.canSet
                ? Object.keys(model.properties).filter((field) =>
                    hookCanSetField(
                      model,
                      field,
                      permissions?.fields?.[field]?.[probe.column],
                    ),
                  )
                : [],
            },
            context: {
              event: probe.event,
              values: {},
              previous: {},
              initialValues: {},
              changes: {},
              messages: translations,
              document: {
                id: '0',
                title: '',
                refKey: null,
                documentNo: null,
                status: probe.action
                  ? 'running'
                  : probe.column === 'resubmit'
                    ? 'returned'
                    : 'draft',
                applicant: probeActor,
                version: 1,
                run: probe.column === 'resubmit' ? 2 : 1,
              },
              actor: probeActor,
              locale,
              now: '1970-01-01T00:00:00.000Z',
              idempotencyKey: JSON.stringify([
                'check',
                probe.event,
                name,
                probe.action ?? probe.column,
              ]),
              ...probe.extra,
            },
          },
          (method, args) => {
            const action = method === 'repository' ? args[1] : args[2];
            if (
              (method === 'repository' || method === 'external') &&
              typeof action === 'string' &&
              readMethods.has(action)
            ) {
              if (action === 'findMany') return [];
              if (action === 'count') return 0;
              if (action === 'exists') return false;
              return null;
            }
            if (method === 'log') return null;
            if (method === 'fn')
              return {
                result: exampleReturn(
                  context.functions?.find((fn) => fn.name === args[0])?.result,
                ),
              };
            throw new Error('The capability is unavailable to an interceptor.');
          },
        ),
      )) as { failures: { id: string; message: string }[]; set?: JsonObject };
      for (const failure of failures) {
        problems.push(
          problem(
            'HOOKS_EMPTY_RUN',
            `${label}: ${item.id} failed with empty values: ${failure.message}`,
            { file: item.file, line: item.line },
            { moment: name, hookId: item.id },
          ),
        );
      }
      if (set && Object.keys(set).length) {
        // Empty probes can omit required inputs, but computed values must match the model.
        const validate = modelValidators(model).partial;
        if (!validate(set))
          throw new Error(
            validate.errors
              ?.map((e) => e.instancePath + ' ' + e.message)
              .join(', '),
          );
      }
    } catch (error) {
      problems.push(
        problem(
          isTimeout(error) ? 'HOOKS_EMPTY_RUN_TIMEOUT' : 'HOOKS_EMPTY_RUN',
          `${label} failed with empty values: ${error instanceof Error ? error.message : String(error)}`,
          position(name),
        ),
      );
    }
  }
  return problems;
}
