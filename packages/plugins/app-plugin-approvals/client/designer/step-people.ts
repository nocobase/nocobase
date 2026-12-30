/**
 * The people of one position (the start or a step) as the version page reads and edits them: the defaults of
 * flow.json, what this environment puts in their place, and the env change that saves an edit.
 */
import {
  defaultPeople,
  envOverride,
  peopleField,
  scopeValues,
  userConditions,
  type EnvFieldsPatch,
  type EnvPatch,
  type Flow,
  type FlowNode,
  type UserScopeCondition,
} from '../../shared/definition.js';
import type {
  ApprovalEnvView,
  ApprovalVersionDetail,
} from '../../shared/management-views.js';
import { isEnvPlaceholder, type PeopleField } from '../../shared/user-scope.js';
import { findNode } from './flow-model.js';

export interface StepPeople {
  /** `start` or the node's key. */
  readonly key: string;
  readonly field: PeopleField;
  /** The conditions of flow.json; empty when everyone may start. */
  readonly defaults: readonly UserScopeCondition[];
  /** flow.json lets everyone start. */
  readonly defaultEveryone: boolean;
  /** Everyone may start, here too. */
  readonly everyone: boolean;
  /** The conditions in effect, with the environment's people in place of a placeholder. */
  readonly current: readonly UserScopeCondition[];
  /** The conditions this environment puts in place of the defaults, as stored. */
  readonly override?: readonly UserScopeCondition[];
  /** This environment replaces defaults it can go back to. */
  readonly restorable: boolean;
  /** flow.json leaves the position to the people named here, which fill its placeholder. */
  readonly placeholder: boolean;
}

/** The people of the start or of a step; undefined for a step whose people cannot be replaced. */
export function stepPeople(
  flow: Flow,
  env: ApprovalEnvView | undefined,
  key: string,
): StepPeople | undefined {
  const node: FlowNode | undefined =
    key === 'start' ? undefined : findNode(flow, key)?.node;
  if (key !== 'start' && !node) return undefined;
  const type = node?.type ?? 'start';
  const field = peopleField(type);
  if (!field) return undefined;
  const fields = key === 'start' ? env?.start : env?.nodes[key];
  const defaultEveryone = key === 'start' && flow.start?.allUsers === true;
  const defaults = defaultEveryone ? [] : defaultPeople(node ?? flow.start);
  const override = envOverride(fields, type);
  return {
    key,
    field,
    defaults,
    defaultEveryone,
    everyone: defaultEveryone && !override,
    current: userConditions(
      override ?? defaults,
      (fields?.users ?? []).map((person) => person.id),
    ),
    ...(override ? { override } : {}),
    restorable:
      Boolean(override) &&
      (defaultEveryone ||
        defaults.some((entry) => !isEnvPlaceholder(entry.type))),
    placeholder:
      defaults.length > 0 && defaults.every((entry) => entry.type === 'env'),
  };
}

const patchOf = (key: string, fields: EnvFieldsPatch): EnvPatch =>
  key === 'start' ? { start: fields } : { nodes: { [key]: fields } };

export const sameConditions = (
  left: readonly UserScopeCondition[],
  right: readonly UserScopeCondition[],
): boolean => JSON.stringify(left) === JSON.stringify(right);

/** Goes back to the people of flow.json. */
export const restorePatch = ({ key, field }: StepPeople): EnvPatch =>
  patchOf(key, { [field]: null });

/** Sets the people in effect again, which keeps them although the defaults have changed. */
export const keepPatch = ({
  key,
  field,
  override = [],
}: StepPeople): EnvPatch => patchOf(key, { [field]: override });

/** Puts `conditions` in place, or everyone for a start that is open by default. */
export function savePatch(
  step: StepPeople,
  conditions: readonly UserScopeCondition[] | 'everyone',
): EnvPatch {
  const { key, field } = step;
  if (conditions === 'everyone') return restorePatch(step);
  if (step.placeholder) {
    const [only] = conditions;
    // People chosen by name fill the placeholder; anything else replaces it.
    return conditions.length === 0
      ? patchOf(key, { [field]: null, users: null })
      : conditions.length === 1 && only.type === 'users'
        ? patchOf(key, { [field]: null, users: scopeValues([only], 'users') })
        : patchOf(key, { [field]: conditions, users: null });
  }
  return patchOf(key, { [field]: conditions });
}

/** The steps nobody can handle yet, or whose people name something that is gone. */
export const unresolvedSteps = (
  version: ApprovalVersionDetail,
): readonly string[] =>
  version.frozen
    ? []
    : [
        ...new Set([
          ...version.missing.map((item) => item.nodeKey),
          ...version.unavailablePeople,
        ]),
      ];
