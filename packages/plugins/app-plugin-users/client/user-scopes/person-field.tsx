import { useApiClient } from '@nocobase/app-client';
import { useMemo, type ReactElement } from 'react';

import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
} from '../components/ui/combobox.js';
import { UsersClient, type UserScopeUser } from '../user-client.js';
import { ScopeCandidateList } from './candidates.js';
import { useScopeCandidates } from './use-scope-candidates.js';

/** Chooses one person by name. */
export function PersonField({
  id,
  value,
  onChange,
  disabled,
  placeholder,
}: {
  readonly id: string;
  readonly value: UserScopeUser | undefined;
  readonly onChange: (user: UserScopeUser) => void;
  readonly disabled?: boolean;
  readonly placeholder: string;
}): ReactElement {
  const api = useApiClient();
  const client = useMemo(() => new UsersClient(api), [api]);
  const candidates = useScopeCandidates(client, { disabled });
  return (
    <Combobox<UserScopeUser>
      items={candidates.items}
      filter={null}
      value={value ?? null}
      disabled={disabled}
      open={candidates.open}
      onOpenChange={candidates.onOpenChange}
      itemToStringLabel={(user) => user.name}
      itemToStringValue={(user) => user.id}
      isItemEqualToValue={(item, current) => item.id === current.id}
      onInputValueChange={(input, details) =>
        candidates.onInput(input, details.reason)
      }
      onValueChange={(user) => {
        if (user) onChange(user);
      }}
    >
      <ComboboxInput
        id={id}
        className='w-full bg-background'
        placeholder={placeholder}
        disabled={disabled}
      />
      <ComboboxContent>
        <ScopeCandidateList candidates={candidates} />
      </ComboboxContent>
    </Combobox>
  );
}
