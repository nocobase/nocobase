import { useService } from '@nocobase/app-client';
import type { ReactElement } from 'react';

import { departmentClientExtensionsToken } from '../../extensions.js';

/**
 * The buttons other plugins add to the member list (`memberListActions`). `emptyOnly` keeps those that also work while
 * the organization has no department. Each decides by itself whether the viewer may see it. A component of its own, as
 * an action's `render` may use hooks.
 */
export function MemberActionButtons({
  onOpen,
  emptyOnly = false,
  className = 'empty:hidden',
}: {
  readonly onOpen: (key: string) => void;
  readonly emptyOnly?: boolean;
  readonly className?: string;
}): ReactElement {
  const actions = useService(departmentClientExtensionsToken)
    .memberListActions.list()
    .filter((action) => !emptyOnly || action.availableWhenEmpty);
  return (
    <>
      {actions.map((action) => (
        <span
          key={action.key}
          data-member-action={action.key}
          className={className}
        >
          {action.render({ open: () => onOpen(action.key) })}
        </span>
      ))}
    </>
  );
}
