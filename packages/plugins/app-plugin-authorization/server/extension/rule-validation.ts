import {
  dataScopeTarget,
  type ResourceRef,
  type RuleAction,
} from '@nocobase/authorization/core';
import { databaseHost } from '../database/api.js';
import {
  databaseRecordAccessFields,
  databaseRecordAccessApplicable,
} from '../database/record-access.js';
import type { AuthorizationExtensionHost } from '../host.js';
import { AuthorizationInputError } from './http.js';

export interface DataScopeRuleInput {
  readonly resource: ResourceRef;
  readonly actions: readonly RuleAction[];
}

const COLLECTION_ACTIONS: readonly string[] = [
  'read',
  'create',
  'update',
  'delete',
];

type RuleHost = Pick<
  AuthorizationExtensionHost,
  'resources' | 'compositeResources' | 'database' | 'recordAccess'
>;
function ruleComposite(authz: RuleHost, rule: DataScopeRuleInput) {
  return rule.resource.type === 'resource'
    ? authz.resources?.projection(rule.resource.id)
    : rule.resource.type === 'composite'
      ? authz.compositeResources
          .list()
          .find((item) => item.name === rule.resource.id)
      : undefined;
}

/**
 * Checks a rule against the registered model: a composite's actions and data
 * scopes, or a registered collection's actions, and record access that
 * applies to the targeted collection. Throws `AuthorizationInputError`, a `TypeError` naming the offending field, such
 * as `actions.1.scopeKey`, which a settings router reports as a field violation.
 */
export function validateDataScopeRule(
  authz: RuleHost,
  rule: DataScopeRuleInput,
): void {
  const composite = ruleComposite(authz, rule);
  if (rule.resource.type === 'composite' && !composite)
    throw new AuthorizationInputError('Unknown composite', 'resource.id');
  if (!composite && rule.resource.type !== 'database.collection')
    throw new AuthorizationInputError(
      'Unsupported rule resource',
      'resource.type',
    );
  const collection = authz.database.collections
    .list()
    .find((item) => item.name === rule.resource.id);
  if (!composite && !collection)
    throw new AuthorizationInputError(
      'Unknown data rule collection',
      'resource.id',
    );
  const actions = composite
    ? composite.actions.map((item) => item.name)
    : (collection?.actions ?? COLLECTION_ACTIONS);
  if (
    new Set(
      rule.actions.map((item) => JSON.stringify([item.action, item.scopeKey])),
    ).size !== rule.actions.length
  )
    throw new AuthorizationInputError('Duplicate rule actions', 'actions');
  for (const [index, entry] of rule.actions.entries()) {
    const field = `actions.${index}`;
    if (
      (!composite && entry.action === 'create') ||
      !actions.includes(entry.action)
    )
      throw new AuthorizationInputError(
        'Unsupported data rule action',
        `${field}.action`,
      );
    const action = composite?.actions.find(
      (item) => item.name === entry.action,
    );
    const scope = action?.dataScopes?.find(
      (item) => item.key === entry.scopeKey,
    );
    const scopeTarget =
      action && scope ? dataScopeTarget(action, scope.key) : undefined;
    if (composite) {
      if (
        !scopeTarget ||
        scopeTarget.type !== 'database.collection' ||
        !authz.database.collections.has(scopeTarget.id)
      )
        throw new AuthorizationInputError(
          'Unknown composite resource data scope',
          `${field}.scopeKey`,
        );
    } else if (entry.scopeKey !== undefined)
      throw new AuthorizationInputError(
        'Collection rules do not accept scopeKey',
        `${field}.scopeKey`,
      );
    if (entry.selection.type !== 'recordAccess') continue;
    const definition = authz.recordAccess.get(entry.selection.key);
    if (!definition)
      throw new AuthorizationInputError(
        'Unknown record access',
        `${field}.selection.key`,
      );
    const target = scopeTarget?.id ?? rule.resource.id;
    if (
      !definition.collections.some((name) => name === '*' || name === target) ||
      (scope?.options && !scope.options.includes(definition.key))
    )
      throw new AuthorizationInputError(
        'Record access does not apply to this data scope',
        `${field}.selection.key`,
      );
  }
}

/** Check a model-validated rule against live collection metadata before persisting it. */
export async function validateRuleFields(
  authz: RuleHost,
  rule: DataScopeRuleInput,
): Promise<void> {
  const database = databaseHost(authz.database);
  const composite = ruleComposite(authz, rule);
  const fieldsByTable = new Map<string, readonly string[]>();
  for (const [index, entry] of rule.actions.entries()) {
    const { action, scopeKey, selection } = entry;
    if (selection.type !== 'recordAccess') continue;
    const definition = authz.recordAccess.get(selection.key);
    if (!definition)
      throw new AuthorizationInputError(
        'Unknown record access',
        `actions.${index}.selection.key`,
      );
    const required = databaseRecordAccessFields(definition, selection.params);
    if (Array.isArray(required) && required.length === 0) continue;
    const operation = composite?.actions.find((item) => item.name === action);
    const target =
      operation && scopeKey !== undefined
        ? dataScopeTarget(operation, scopeKey).id
        : rule.resource.id;
    let fields = fieldsByTable.get(target);
    if (!fields) {
      fields = (await database?.describe(target))?.fields ?? [];
      fieldsByTable.set(target, fields);
    }
    if (!databaseRecordAccessApplicable(required, fields))
      throw new AuthorizationInputError(
        `Collection ${target} lacks a field required by record access ${definition.key}.`,
        `actions.${index}.selection.key`,
      );
  }
}
