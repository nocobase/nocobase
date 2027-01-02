import {
  envSelections,
  isMissingReference,
  isReplaced,
  validatePaths,
} from '../definitions/env.js';
import { parse } from '../definitions/version-labels.js';
import { envFileName } from '../settings/config.js';
import type { StoredEnv } from '../compiler/model.js';
import { UserScopeError } from '@nocobase/app-plugin-users/server/tokens';
import { selections, type ApprovalSelection } from '../engine/assignees.js';
import { modernEnv } from '../../shared/definition/environment.js';
import type { Flow } from '../../shared/definition/types.js';
import { flowCondition } from '../../shared/user-scope.js';
import { parseJsonSource, pointerSegment } from '../definitions/json-source.js';
import { definitionSchemas } from '../definitions/definition-schemas.js';
import { validateAgainstSchema } from '../definitions/schema-validation.js';
import type { ResultFieldTypes } from '../node-types.js';
import { checkRelationTargets } from '../definitions/field-model-check.js';
import {
  MODEL_FILE,
  parseDocumentModel,
} from '../../shared/definition/model.js';
const FLOW_FILE = 'flow.json';

type ScopeService = NonNullable<ApprovalCheckContext['userScopes']>;

/**
 * Checks conditions with the users plugin: their parameters, and with `resolve` whether what they name exists here.
 * A missing reference, such as a department, is `REFERENCE_NOT_FOUND`, which stops running a version but not importing it.
 * The users plugin does not look up the ids of a `users` condition; `PEOPLE_NOT_PORTABLE` warns about those.
 */
async function checkConditions(
  entries: Iterable<ApprovalSelection>,
  source: { readonly file: string; readonly code: 'SCHEMA' | 'ENV_SCHEMA' },
  context: ApprovalCheckContext & { readonly userScopes: ScopeService },
  document: ReturnType<typeof parseDocumentModel>,
  inEffect: (selection: ApprovalSelection) => boolean = () => true,
): Promise<ApprovalProblem[]> {
  const service = context.userScopes;
  const problems: ApprovalProblem[] = [];
  const report = (
    { key, field: owner, path }: ApprovalSelection,
    code: ApprovalProblem['code'],
    message: string,
    field: string,
  ) =>
    problems.push({
      file: source.file,
      level: 'error',
      code,
      message,
      path: path + '/' + field.split('.').map(pointerSegment).join('/'),
      ...(source.code === 'ENV_SCHEMA' && owner
        ? { params: { node: key, field: owner } }
        : {}),
    });
  const pending = new Map<string, ApprovalSelection>();
  for (const selection of entries) {
    if (!service.has(selection.condition.type)) continue;
    const condition = flowCondition(selection.condition);
    try {
      const [needs] = service.validate([condition], {
        subject: true,
        variables: selection.position !== 'initiator',
      });
      validatePaths(needs, condition, context, document);
      if (needs.subject || needs.variables?.length) continue;
    } catch (error) {
      report(
        selection,
        source.code,
        error instanceof Error ? error.message : 'Invalid condition',
        error instanceof UserScopeError
          ? (error.field ?? 'params')
          : 'params.field',
      );
      continue;
    }
    const key = JSON.stringify(condition);
    if (inEffect(selection) && !pending.has(key))
      pending.set(key, { ...selection, condition });
  }
  // The users service validates all parameters before resolving, then filters active accounts in batches.
  const conditions = [...pending.values()];
  for (let start = 0; service.resolve && start < conditions.length;) {
    try {
      await service.resolve(
        conditions.slice(start).map(({ condition }) => condition),
      );
      break;
    } catch (error) {
      if (!(error instanceof UserScopeError) || error.index === undefined)
        throw error;
      const entry = conditions[start + error.index];
      if (!entry) throw error;
      start += error.index + 1;
      if (error.code === 'USER_SCOPE_SUBJECT_REQUIRED') continue;
      const field = error.field ?? 'params';
      report(
        entry,
        error.code === 'USER_SCOPE_REFERENCE_NOT_FOUND'
          ? 'REFERENCE_NOT_FOUND'
          : source.code,
        field + ': ' + error.message,
        field,
      );
    }
  }
  return problems;
}

/** Checks the conditions an environment puts in place of the defaults, with the users plugin of this application. */
export async function checkEnvConditions(
  flow: Flow,
  env: StoredEnv,
  context: ApprovalCheckContext,
  document: ReturnType<typeof parseDocumentModel>,
  file = 'env.json',
): Promise<ApprovalProblem[]> {
  const { userScopes } = context;
  if (!userScopes) return [];
  return checkConditions(
    envSelections(flow, env),
    { file, code: 'ENV_SCHEMA' },
    { ...context, userScopes },
    document,
  );
}

/**
 * The problems of a package whose people come from `env` instead of its own file: what the file names and the defaults
 * `env` replaces no longer matter, and what `env` names does.
 */
export async function withEnvPeople(
  problems: readonly ApprovalProblem[],
  flow: Flow,
  env: StoredEnv,
  context: ApprovalCheckContext,
  files: Readonly<Record<string, string>>,
): Promise<ApprovalProblem[]> {
  const replaced = [...selections(flow, context.extensions)]
    .filter((selection) => isReplaced(selection, env))
    .map((selection) => selection.path + '/');
  return [
    ...problems.filter(
      (problem) =>
        !isMissingReference(problem) ||
        (problem.file === FLOW_FILE &&
          !replaced.some((path) => problem.path?.startsWith(path))),
    ),
    ...(await checkEnvConditions(
      flow,
      env,
      context,
      parseDocumentModel(files[MODEL_FILE]),
    )),
  ];
}

/**
 * The steps whose people in effect name something this environment does not have, which keeps a version from being used
 * until someone changes them: a department, or a role this environment names. A role of the application that flow.json
 * names is only the warning `ROLE_UNKNOWN`, so it does not count.
 */
export async function unavailablePeople(
  flow: Flow,
  env: StoredEnv,
  context: ApprovalCheckContext,
  files: Readonly<Record<string, string>>,
): Promise<string[]> {
  const { userScopes } = context;
  if (!userScopes) return [];
  const document = parseDocumentModel(files[MODEL_FILE]);
  const conditionOf = (selection: ApprovalSelection) =>
    JSON.stringify(flowCondition(selection.condition));
  const stepsMissing = async (
    inEffect: readonly ApprovalSelection[],
    warned: ReadonlySet<string> = new Set(),
  ) => {
    const problems = await checkConditions(
      inEffect,
      { file: FLOW_FILE, code: 'SCHEMA' },
      { ...context, userScopes },
      document,
    );
    const missing = new Set(
      problems
        .filter(
          (problem) =>
            isMissingReference(problem) && !warned.has(problem.path ?? ''),
        )
        .flatMap((problem) =>
          inEffect
            .filter(({ path }) => problem.path?.startsWith(path + '/'))
            .map(conditionOf),
        ),
    );
    // A condition several steps share is looked up, and reported, once.
    return inEffect
      .filter((selection) => missing.has(conditionOf(selection)))
      .map(({ key }) => key);
  };
  const defaults = [...selections(flow)].filter(
    (selection) =>
      !isReplaced(selection, env) &&
      !(selection.key === 'start' && flow.start?.allUsers),
  );
  const warned = defaults.flatMap(({ condition, path }) =>
    condition.type === 'role'
      ? unknownRoles(flowCondition(condition).params, context).map(
          ([index]) => `${path}/params/roles/${index}`,
        )
      : [],
  );
  return [
    ...new Set([
      ...(await stepsMissing(defaults, new Set(warned))),
      ...(await stepsMissing([...envSelections(flow, env)])),
    ]),
  ];
}

function readEnv(text: string | undefined, flow: Flow): StoredEnv | undefined {
  const env = text === undefined ? undefined : parse<StoredEnv>(text);
  return env && modernEnv(env, flow);
}

/**
 * Every check of an approval package: the structure and semantic checks of `server/definitions/check.ts`, then those
 * that compile its code, `hooks/*.ts`, and those of its test cases (`tests/`). Asynchronous because compiling is; `approvals check`, saving a draft, the draft
 * check, importing and publishing all go through here.
 */
import type { ApprovalProblem } from '../../shared/definition/problems.js';
import {
  checkApprovalPackage,
  reservedCollections,
  unknownRoles,
  type ApprovalCheckContext,
  type ApprovalPackage,
} from '../definitions/check.js';
import { checkTestFiles } from '../package-tests/cases.js';
import { checkApprovalHooks } from './hooks.js';

import { placedNodes } from '../../shared/definition/node-paths.js';

/** By node key, the result types that node types have to look up. A flow the checks refuse anyway has none. */
async function resolvedResultFields(
  pkg: ApprovalPackage,
  context: ApprovalCheckContext,
): Promise<ReadonlyMap<string, ResultFieldTypes>> {
  const resolved = new Map<string, ResultFieldTypes>();
  const types = (context.extensions ?? []).flatMap(({ runtime }) =>
    [...runtime.nodeTypes.values()].filter((type) => type.resolveResultFields),
  );
  if (!types.length) return resolved;
  const parsed = parseJsonSource(pkg.files.get(FLOW_FILE) ?? '');
  if (
    !parsed.ok ||
    validateAgainstSchema(definitionSchemas(context).flow, parsed.value).length
  )
    return resolved;
  for (const { node } of placedNodes((parsed.value as Flow).nodes)) {
    const type = types.find((entry) => entry.type === (node.type as string));
    if (type?.resolveResultFields)
      resolved.set(
        node.key,
        await type.resolveResultFields(Reflect.get(node, 'config')),
      );
  }
  return resolved;
}

export async function checkApprovalPackageFully(
  pkg: ApprovalPackage,
  given: ApprovalCheckContext = {},
  verifiedBuild = false,
): Promise<ApprovalProblem[]> {
  const context: ApprovalCheckContext = {
    ...given,
    resultFields: await resolvedResultFields(pkg, given),
  };
  const service = context.userScopes;
  const document = parseDocumentModel(pkg.files.get(MODEL_FILE));
  const flows: Flow[] = [];
  const checks: Promise<readonly ApprovalProblem[]>[] = [];
  const problems = [
    ...checkApprovalPackage(pkg, context, (flow) => {
      for (const { node, pointer } of placedNodes(flow.nodes)) {
        for (const { runtime } of context.extensions ?? []) {
          const plugin = runtime.nodeTypes.get(node.type);
          if (plugin?.check)
            checks.push(
              plugin.check(Reflect.get(node, 'config'), {
                ...context,
                path: pointer + '/config',
                approvalKey: pkg.key,
                nodeKey: node.key,
                flow,
                documentModel: document,
              }),
            );
        }
      }
      flows.push(flow);
    }),
  ];
  for (const result of await Promise.all(checks)) problems.push(...result);
  const [flow] = flows;
  if (service && flow) {
    const file = envFileName(context.envFile);
    const stored = context.storedEnv && modernEnv(context.storedEnv, flow);
    const references = await checkConditions(
      selections(flow, context.extensions),
      { file: FLOW_FILE, code: 'SCHEMA' },
      { ...context, userScopes: service },
      document,
      // Nobody reads the defaults this environment replaces, so whom they name does not matter.
      (selection) => !isReplaced(selection, stored),
    );
    problems.push(
      ...references.filter(
        // A role the application lacks is already reported as a warning.
        (problem) =>
          !isMissingReference(problem) ||
          !problems.some(
            (known) =>
              known.code === 'ROLE_UNKNOWN' && known.path === problem.path,
          ),
      ),
    );
    const env =
      stored ??
      (problems.some((p) => p.file === file && p.level === 'error')
        ? undefined
        : readEnv(pkg.files.get(file), flow));
    if (env)
      problems.push(
        ...(await checkEnvConditions(
          flow,
          env,
          context,
          document,
          stored ? 'env.json' : file,
        )),
      );
  }
  const model = parseDocumentModel(pkg.files.get(MODEL_FILE));
  const targetProblems =
    model && context.relationDatabase
      ? await checkRelationTargets(
          model,
          context.relationDatabase,
          reservedCollections(context),
        )
      : [];
  return [
    ...problems,
    ...targetProblems,
    ...(problems.some(
      ({ file, level }) => file === MODEL_FILE && level === 'error',
    )
      ? []
      : await checkApprovalHooks(pkg, context, verifiedBuild)),
    ...checkTestFiles(pkg.files, context.extensions),
  ];
}
