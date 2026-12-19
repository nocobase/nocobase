import {
  Component,
  createElement,
  use,
  type ReactElement,
  type ReactNode,
} from 'react';
import type {
  AuthorizationContentTab,
  AuthorizationRoleTabProps,
} from './extensions.js';
import { roleTabModule } from './role-tab-module.js';
import { SettingsError } from './shared.js';

type RoleTab = AuthorizationContentTab<AuthorizationRoleTabProps>;

/**
 * Shows a tab whose module failed to load as an error in the tab, not the whole editor. It offers no retry: the failed
 * load stays, so the editor never loads the module again on its own.
 */
export class RoleTabBoundary extends Component<
  { readonly children: ReactNode },
  { readonly error: unknown }
> {
  override state: { readonly error: unknown } = { error: undefined };

  static getDerivedStateFromError(error: unknown): { error: unknown } {
    return { error };
  }

  override render(): ReactNode {
    return this.state.error === undefined ? (
      this.props.children
    ) : (
      <SettingsError error={this.state.error} />
    );
  }
}

export function RoleTabContent({
  tab,
  props,
}: {
  readonly tab: RoleTab;
  readonly props: AuthorizationRoleTabProps;
}): ReactElement {
  return createElement(use(roleTabModule(tab)).default, props);
}
