import { useApiClient } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useEffect, useMemo, useState, type ReactElement } from 'react';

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
import { UserScopeChoiceField } from './choice-field.js';
import type { UserScopeParamsEditorProps } from './registry.js';

export interface RoleParams {
  /** The role scope, `app` for the application's roles. */
  readonly scope: string;
  readonly roles: readonly string[];
  /**
   * Whether several roles may be chosen. Left out, a condition holding several roles was saved before the flag existed
   * and still names them all (`isMultipleRoles`).
   */
  readonly multiple?: boolean;
}

/** Whether a role condition names several roles: `multiple: true`, or several roles saved before the flag existed. */
function isMultipleRoles(params: RoleParams): boolean {
  return (
    params.multiple === true ||
    (params.multiple === undefined && params.roles.length > 1)
  );
}

/**
 * Chooses one role of a role scope, or several once Multiple roles is on; the scope selector appears only when the
 * application has more than one. A saved role that no longer exists stays visible, marked, until it is removed.
 */
export function RoleEditor({
  value,
  onChange,
  disabled,
  error,
  errorId,
  label,
}: UserScopeParamsEditorProps<RoleParams>): ReactElement {
  const { t } = useTranslation(USERS_NAMESPACE);
  const api = useApiClient();
  const client = useMemo(() => new UsersClient(api), [api]);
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
  // A disabled editor shows the condition as it is and changes nothing.
  useEffect(() => {
    if (!disabled && !value.scope && scopes?.[0])
      onChange({ ...value, scope: scopes[0].key });
  }, [disabled, scopes, value, onChange]);

  const translate = (
    item: Pick<UserRoleOption, 'label' | 'labelI18nKey' | 'labelI18nNs'>,
  ) =>
    item.labelI18nKey
      ? t(item.labelI18nKey, { ns: item.labelI18nNs, defaultValue: item.label })
      : item.label;

  return (
    <div className='flex min-w-0 flex-col gap-1.5 sm:flex-row sm:items-start'>
      {scopes && scopes.length > 1 && (
        <Select
          value={value.scope}
          disabled={disabled}
          onValueChange={(next) => {
            if (disabled || typeof next !== 'string' || !next) return;
            onChange({
              scope: next,
              roles: [],
              ...(isMultipleRoles(value) ? { multiple: true } : {}),
            });
          }}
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
        <UserScopeChoiceField
          options={
            scope
              ? scope.options.map((option) => ({
                  value: option.value,
                  label: translate(option),
                }))
              : undefined
          }
          value={value.roles}
          multiple={isMultipleRoles(value)}
          disabled={disabled}
          searchLabel={t('userScopes.searchRolesFor', { label })}
          placeholder={t('userScopes.searchRoles')}
          emptyText={t('userScopes.noRolesFound')}
          multipleLabel={t('userScopes.multipleRoles')}
          missingLabel={(role) => t('userScopes.missingRole', { role })}
          error={error}
          errorId={errorId}
          onChange={(roles, multiple) => {
            if (disabled) return;
            onChange({
              scope: value.scope,
              roles,
              ...(multiple ? { multiple: true } : {}),
            });
          }}
        />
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
      </div>
    </div>
  );
}
