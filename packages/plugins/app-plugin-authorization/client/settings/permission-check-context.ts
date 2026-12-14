import type { ReactElement } from 'react';

import type {
  AuthorizationContentTab,
  AuthorizationRoleTabProps,
} from './extensions.js';

import type { AuthorizationOptionsResponse } from '../authorization-client.js';
import {
  DEFAULT_ACCESS_RULES,
  RESTRICTION_RULES,
  SHARING_RULES,
  type DataRuleKind,
} from './data-rule-kinds.js';
import type { DataRule } from './default-access-model.js';
import type { CheckTabResource } from './permission-check-model.js';
import type { PermissionWorkspace } from './permissions-model.js';

export const RULE_KINDS: readonly DataRuleKind[] = [
  DEFAULT_ACCESS_RULES,
  SHARING_RULES,
  RESTRICTION_RULES,
];

/** One kind of data rule as the page read it: its rules, `null` when its plugin is not installed, or an error. */
export interface LoadedRules {
  readonly kind: DataRuleKind;
  readonly rules?: readonly DataRule[] | null;
  readonly error?: unknown;
}

/** The data rules of every kind, read once for the page, with a way to read them again. */
export interface DataRules {
  readonly kinds: readonly LoadedRules[] | undefined;
  readonly retry: () => void;
}

/** An extension tab of the role editor, such as Multi-portal, with the resources it owns in the inspector's catalog. */
export interface CheckExtensionTab {
  /** The registered tab, whose own view shows what the subject may do there, read-only. */
  readonly tab: AuthorizationContentTab<AuthorizationRoleTabProps>;
  readonly key: string;
  readonly label: string;
  readonly icon?: ReactElement;
  readonly resources: readonly CheckTabResource[];
}

/** What every part of the page shares once the catalog has loaded. */
export interface CheckContext {
  readonly catalog: AuthorizationOptionsResponse;
  /** The catalog laid out as the role editor lays it out. */
  readonly workspace: PermissionWorkspace;
  readonly tabs: readonly CheckExtensionTab[];
  readonly rules: DataRules;
}
