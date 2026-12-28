import { validatePaths } from '../definitions/env.js';
import { UserScopeError } from '@nocobase/app-plugin-users/server/tokens';
import { selections } from '../engine/assignees.js';
import {
  flowCondition,
  type UserScopeCondition,
} from '../../shared/user-scope.js';
import { parseJsonSource, pointerSegment } from '../definitions/json-source.js';
import { definitionSchemas } from '../definitions/definition-schemas.js';
import { validateAgainstSchema } from '../definitions/schema-validation.js';
import type { ResultFieldTypes } from '../node-types.js';
import type { Flow } from '../../shared/definition/types.js';
import { checkRelationTargets } from '../definitions/field-model-check.js';
import {
  MODEL_FILE,
  parseDocumentModel,
} from '../../shared/definition/model.js';
/**
 * Every check of an approval package: the structure and semantic checks of `server/definitions/check.ts`, then those
 * that compile its code, `hooks/*.ts`, and those of its test cases (`tests/`). Asynchronous because compiling is; `approvals check`, saving a draft, the draft
 * check, importing and publishing all go through here.
 */
import type { ApprovalProblem } from '../../shared/definition/problems.js';
import {
  checkApprovalPackage,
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
  const parsed = parseJsonSource(pkg.files.get('flow.json') ?? '');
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
): Promise<ApprovalProblem[]> {
  const context: ApprovalCheckContext = {
    ...given,
    resultFields: await resolvedResultFields(pkg, given),
  };
  const service = context.userScopes;
  const document = parseDocumentModel(pkg.files.get(MODEL_FILE));
  const errors: ApprovalProblem[] = [];
  const pending = new Map<
    string,
    { condition: UserScopeCondition; path: string }
  >();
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
      if (!service) return;
      for (const { condition, path, position } of selections(
        flow,
        context.extensions,
      )) {
        if (!service.has(condition.type)) continue;
        const normalized = flowCondition(condition);
        try {
          const [needs] = service.validate([normalized], {
            subject: true,
            variables: position !== 'initiator',
          });
          validatePaths(needs, condition, context, document);
          if (needs.subject || needs.variables?.length) continue;
        } catch (error) {
          errors.push({
            file: 'flow.json',
            level: 'error',
            code: 'SCHEMA',
            message:
              error instanceof Error ? error.message : 'Invalid condition',
            path:
              path +
              '/' +
              (error instanceof UserScopeError
                ? (error.field ?? 'params')
                : 'params.field'
              )
                .split('.')
                .map(pointerSegment)
                .join('/'),
          });
          continue;
        }
        const key = JSON.stringify(normalized);
        if (!pending.has(key))
          pending.set(key, { condition: normalized, path });
      }
    }),
  ];
  for (const result of await Promise.all(checks)) problems.push(...result);
  problems.push(...errors);
  // The users service validates all parameters before resolving, then filters active accounts in batches.
  const entries = [...pending.values()];
  for (let start = 0; service && start < entries.length;) {
    try {
      await service.resolve(
        entries.slice(start).map(({ condition }) => condition),
      );
      break;
    } catch (error) {
      if (!(error instanceof UserScopeError) || error.index === undefined)
        throw error;
      const entry = entries[start + error.index];
      if (!entry) throw error;
      start += error.index + 1;
      if (error.code === 'USER_SCOPE_SUBJECT_REQUIRED') continue;
      const field = error.field ?? 'params';
      const path =
        entry.path + '/' + field.split('.').map(pointerSegment).join('/');
      if (
        error.code === 'USER_SCOPE_REFERENCE_NOT_FOUND' &&
        problems.some(
          (problem) => problem.code === 'ROLE_UNKNOWN' && problem.path === path,
        )
      )
        continue;
      problems.push({
        file: 'flow.json',
        level: 'error',
        code: 'SCHEMA',
        message: field + ': ' + error.message,
        path,
      });
    }
  }
  const model = parseDocumentModel(pkg.files.get(MODEL_FILE));
  const targetProblems =
    model && context.relationDatabase
      ? await checkRelationTargets(model, context.relationDatabase)
      : [];
  return [
    ...problems,
    ...targetProblems,
    ...(problems.some(
      ({ file, level }) => file === MODEL_FILE && level === 'error',
    )
      ? []
      : await checkApprovalHooks(pkg, context)),
    ...checkTestFiles(pkg.files, context.extensions),
  ];
}
