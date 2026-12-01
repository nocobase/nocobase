import { useApiClient } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useEffect, useId, useMemo, useState, type ReactElement } from 'react';

import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from '../components/ui/combobox.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select.js';
import { USERS_NAMESPACE } from '../namespace.js';
import {
  UsersClient,
  type UserRoleOption,
  type UserRoleScopeOption,
} from '../user-client.js';
import type { UserScopeParamsEditorProps } from './registry.js';

export interface RoleParams {
  /** The role scope, `app` for the application's roles. */
  readonly scope: string;
  readonly roles: readonly string[];
}

/**
 * Chooses roles of one role scope; the scope selector appears only when the application has more than one. A saved
 * role that no longer exists stays visible, marked, until it is removed.
 */
export function RoleEditor({
  value,
  onChange,
  disabled,
  error,
  label,
}: UserScopeParamsEditorProps<RoleParams>): ReactElement {
  const { t } = useTranslation(USERS_NAMESPACE);
  const api = useApiClient();
  const client = useMemo(() => new UsersClient(api), [api]);
  const anchor = useComboboxAnchor();
  const errorId = useId();
  const [scopes, setScopes] = useState<readonly UserRoleScopeOption[]>();
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let active = true;
    client.options().then(
      (options) => {
        if (active) setScopes(options.roleScopes);
      },
      () => {
        if (active) setLoadError(true);
      },
    );
    return () => {
      active = false;
    };
  }, [client]);

  const scope = scopes?.find((item) => item.key === value.scope);
  // A new condition names no scope until the application's are known.
  useEffect(() => {
    if (!value.scope && scopes?.[0])
      onChange({ scope: scopes[0].key, roles: value.roles });
  }, [scopes, value.scope, value.roles, onChange]);

  const translate = (
    item: Pick<UserRoleOption, 'label' | 'labelI18nKey' | 'labelI18nNs'>,
  ) =>
    item.labelI18nKey
      ? t(item.labelI18nKey, { ns: item.labelI18nNs, defaultValue: item.label })
      : item.label;
  const options = scope?.options ?? [];
  const known = new Set(options.map((option) => option.value));
  const roleLabel = (role: string) => {
    const option = options.find((item) => item.value === role);
    return option
      ? translate(option)
      : scopes
        ? t('userScopes.missingRole', { role })
        : role;
  };
  const describedBy = error ? errorId : undefined;

  return (
    <div className='flex min-w-0 flex-col gap-1.5 sm:flex-row sm:items-start'>
      {scopes && scopes.length > 1 && (
        <Select
          value={value.scope}
          disabled={disabled}
          onValueChange={(next) => onChange({ scope: String(next), roles: [] })}
        >
          <SelectTrigger
            className='w-full sm:w-44'
            aria-label={t('userScopes.roleScopeFor', { label })}
          >
            <SelectValue>
              {(key: string) => {
                const item = scopes.find((entry) => entry.key === key);
                return item ? translate(item) : key;
              }}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {scopes.map((item) => (
              <SelectItem key={item.key} value={item.key}>
                {translate(item)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      <div className='flex min-w-0 flex-1 flex-col gap-1.5'>
        <Combobox<string, true>
          multiple
          items={options.map((option) => option.value)}
          value={[...value.roles]}
          disabled={disabled || !scope}
          itemToStringLabel={roleLabel}
          onValueChange={(next) =>
            onChange({ scope: value.scope, roles: next })
          }
        >
          <ComboboxChips ref={anchor} className='w-full'>
            <ComboboxValue>
              {(roles: string[]) => (
                <>
                  {roles.map((role) => (
                    <ComboboxChip
                      key={role}
                      className={
                        scopes && !known.has(role)
                          ? 'bg-destructive/10 text-destructive'
                          : undefined
                      }
                    >
                      <span className='max-w-48 truncate'>
                        {roleLabel(role)}
                      </span>
                    </ComboboxChip>
                  ))}
                  <ComboboxChipsInput
                    aria-label={t('userScopes.searchRolesFor', { label })}
                    aria-invalid={Boolean(error)}
                    aria-describedby={describedBy}
                    placeholder={
                      roles.length ? '' : t('userScopes.searchRoles')
                    }
                  />
                </>
              )}
            </ComboboxValue>
          </ComboboxChips>
          <ComboboxContent anchor={anchor}>
            <ComboboxEmpty>{t('userScopes.noRolesFound')}</ComboboxEmpty>
            <ComboboxList>
              {(role: string) => (
                <ComboboxItem key={role} value={role}>
                  <span className='min-w-0 whitespace-normal break-words'>
                    {roleLabel(role)}
                  </span>
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
        {loadError && (
          <p role='alert' className='text-sm text-destructive'>
            {t('userScopes.loadRolesFailed')}
          </p>
        )}
        {scopes && value.scope && !scope && (
          <p className='text-sm text-destructive'>
            {t('userScopes.missingRoleScope', { scope: value.scope })}
          </p>
        )}
        {error && (
          <p id={describedBy} className='text-sm text-destructive'>
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
