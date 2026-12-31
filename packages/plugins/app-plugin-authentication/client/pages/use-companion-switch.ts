import { useState } from 'react';

import {
  useAuthenticatorApi,
  type AuthenticatorChange,
  type AuthenticatorView,
} from '../settings/authenticators.js';

/**
 * The switch of an authenticator that belongs to another form, such as user names to the password settings: changed
 * there as part of its draft, and saved after the form's own settings by a request of its own.
 */
export interface CompanionSwitch {
  readonly checked: boolean;
  /** Whether the reader may change it, as far as the authenticator itself goes. */
  readonly editable: boolean;
  readonly dirty: boolean;
  readonly set: (checked: boolean) => void;
  readonly discard: () => void;
  readonly save: (revision: string) => Promise<AuthenticatorChange>;
}

/** `undefined` without the authenticator; what the server has can change under the draft, which stays. */
export function useCompanionSwitch(
  authenticator: AuthenticatorView | undefined,
): CompanionSwitch | undefined {
  const api = useAuthenticatorApi();
  const enabled = authenticator?.enabled ?? false;
  const [read, setRead] = useState(enabled);
  /** What the draft is a change of: what the server has, or what was just saved until that is read. */
  const [base, setBase] = useState(enabled);
  const [checked, setChecked] = useState(enabled);
  if (enabled !== read) {
    setRead(enabled);
    setBase(enabled);
    if (checked === base) setChecked(enabled);
  }
  if (!authenticator) return undefined;
  return {
    checked,
    editable: !authenticator.readonlyFields.includes('enabled'),
    dirty: checked !== base,
    set: setChecked,
    discard: () => setChecked(base),
    save: async (revision) => {
      const change = await api.update(authenticator.name, {
        revision,
        enabled: checked,
      });
      setBase(checked);
      return change;
    },
  };
}
