import { createElement, use, type ReactElement } from 'react';
import type {
  AuthorizationContentTab,
  AuthorizationRoleTabProps,
} from './extensions.js';
import { roleTabModule } from './role-tab-module.js';

type RoleTab = AuthorizationContentTab<AuthorizationRoleTabProps>;

export function RoleTabContent({
  tab,
  props,
}: {
  readonly tab: RoleTab;
  readonly props: AuthorizationRoleTabProps;
}): ReactElement {
  return createElement(use(roleTabModule(tab)).default, props);
}
