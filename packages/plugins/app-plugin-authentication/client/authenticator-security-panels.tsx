import { useService } from '@nocobase/app-client';
import type { ReactElement } from 'react';

import type {
  AccountSecurityPanelProps,
  AuthenticatorAccount,
} from './authenticators.js';
import { LazyComponent } from './components/lazy-component.js';
import { useActiveAuthenticators } from './settings/data.js';
import { clientAuthenticatorTypesToken } from './tokens.js';

/**
 * What the authenticators in use add to a person's Account and security page, such as setting up two-factor
 * authentication or managing passkeys. Each section is loaded when the page shows it.
 */
export function AuthenticatorSecurityPanels({
  client,
  user,
  accounts,
}: {
  readonly client: AccountSecurityPanelProps['client'];
  readonly user: AccountSecurityPanelProps['user'] | undefined;
  readonly accounts?: {
    readonly items?: readonly AuthenticatorAccount[];
  };
}): ReactElement | null {
  const types = useService(clientAuthenticatorTypesToken);
  const authenticators = useActiveAuthenticators();
  if (!user) return null;
  return (
    <>
      {authenticators.map((authenticator) => {
        const loader = types.get(authenticator.type)?.accountSecurityPanel;
        return loader ? (
          <LazyComponent
            key={authenticator.name}
            loader={loader}
            props={{ authenticator, client, user, accounts: accounts?.items }}
          />
        ) : null;
      })}
    </>
  );
}
