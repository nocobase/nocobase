import { useHiddenUserMenuItems } from '@nocobase/app-client';
import { render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { expect, it, vi } from 'vitest';

import { VisitorUserMenu } from '../../client/components/visitor-user-menu.js';
import { DemoModeContext } from '../../client/demo-mode-context.js';

const auth = vi.hoisted(() => ({ token: '' }));
vi.mock('@nocobase/app-plugin-authentication/client', () => ({
  useAuthentication: () => ({ session: { session: { token: auth.token } } }),
}));

function Hidden(): ReactElement {
  return <output>{[...useHiddenUserMenuItems()].join()}</output>;
}

it.each([
  {
    who: 'a visitor',
    token: 'demo-visitor_a',
    enabled: true,
    hidden: 'signOut',
  },
  {
    who: 'a password sign-in',
    token: 'demo-password_a',
    enabled: true,
    hidden: '',
  },
  {
    who: 'anyone outside Demo Mode',
    token: 'demo-visitor_a',
    enabled: false,
    hidden: '',
  },
])('hides "$hidden" for $who', ({ token, enabled, hidden }) => {
  auth.token = token;
  render(
    <DemoModeContext value={enabled}>
      <VisitorUserMenu>
        <Hidden />
      </VisitorUserMenu>
    </DemoModeContext>,
  );
  expect(screen.getByRole('status')).toHaveTextContent(
    new RegExp(`^${hidden}$`, 'u'),
  );
});
