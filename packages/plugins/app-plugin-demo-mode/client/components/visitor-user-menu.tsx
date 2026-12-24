import { HideUserMenuItems } from '@nocobase/app-client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import type { PropsWithChildren, ReactElement } from 'react';

import { DEMO_VISITOR_SESSION } from '../../shared/accounts.js';
import { useDemoMode } from '../demo-mode-context.js';

const SIGN_OUT: readonly string[] = ['signOut'];
const NOTHING: readonly string[] = [];

/**
 * Hides Sign out from visitors: signing one out only signs the default account in again. Someone who signed in on the
 * sign-in page keeps it, to end that sign-in.
 */
export function VisitorUserMenu({ children }: PropsWithChildren): ReactElement {
  const enabled = useDemoMode();
  const { session } = useAuthentication();
  const visitor =
    enabled && session?.session.token.startsWith(DEMO_VISITOR_SESSION) === true;
  return (
    <HideUserMenuItems names={visitor ? SIGN_OUT : NOTHING}>
      {children}
    </HideUserMenuItems>
  );
}
