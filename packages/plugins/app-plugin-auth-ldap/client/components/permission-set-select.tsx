import { useClientApplication } from '@nocobase/app-client';
import { authorizationClientToken } from '@nocobase/app-plugin-authorization/client';
import { useTranslation } from '@nocobase/i18n/client';
import { useEffect, useMemo, useState, type ReactElement } from 'react';

import { MASKED_VALUE } from '../../shared/directory-defaults.js';
import { AUTH_LDAP_NAMESPACE } from '../namespace.js';
import { Button } from './ui/button.js';
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from './ui/combobox.js';

/** The names of the application's permission sets by key, or `null` when the reader may not see them. */
type PermissionSets = ReadonlyMap<string, string> | null | undefined;

/** Chooses permission sets by name. Without the permission to list them, only the chosen ones show, by their keys. */
export function PermissionSetSelect({
  id,
  label,
  value,
  disabled,
  onChange,
}: {
  readonly id: string;
  readonly label: string;
  readonly value: readonly string[];
  readonly disabled: boolean;
  readonly onChange: (value: readonly string[]) => void;
}): ReactElement {
  const { t } = useTranslation(AUTH_LDAP_NAMESPACE);
  const { container } = useClientApplication();
  const [sets, setSets] = useState<PermissionSets>();
  useEffect(() => {
    let active = true;
    const load = async (): Promise<PermissionSets> => {
      if (!container.has(authorizationClientToken)) return null;
      const list = await container
        .resolve(authorizationClientToken)
        .listPermissionSets();
      return new Map(
        list.map(({ key, title }) => [
          key,
          title === undefined
            ? key
            : typeof title === 'string'
              ? title || key
              : t(title.key, { ns: title.ns, defaultValue: key }),
        ]),
      );
    };
    load().then(
      (loaded) => {
        if (active) setSets(loaded);
      },
      () => {
        if (active) setSets(null);
      },
    );
    return () => {
      active = false;
    };
  }, [container, t]);
  const items = useMemo(
    () => [...new Set([...(sets?.keys() ?? []), ...value])],
    [sets, value],
  );
  const nameOf = (key: string): string =>
    key === MASKED_VALUE
      ? t('authenticator.setHidden')
      : !sets
        ? key
        : (sets.get(key) ?? t('authenticator.setMissing', { name: key }));
  const summary = value.length
    ? value.map(nameOf).join(', ')
    : t('authenticator.setsNone');
  return (
    <div className='grid gap-1.5'>
      <Combobox
        items={items}
        itemToStringLabel={nameOf}
        multiple
        value={[...value]}
        disabled={disabled || !sets}
        onValueChange={(next) => onChange(next)}
      >
        <ComboboxTrigger
          id={id}
          aria-label={`${label}: ${summary}`}
          aria-describedby={sets === null ? `${id}-hint` : undefined}
          disabled={disabled || !sets}
          render={
            <Button
              type='button'
              variant='outline'
              className='w-full justify-between font-normal'
            />
          }
        >
          <span className='min-w-0 truncate' title={summary}>
            {summary}
          </span>
        </ComboboxTrigger>
        <ComboboxContent className='min-w-(--anchor-width)'>
          <ComboboxInput
            aria-label={t('authenticator.setsSearch')}
            placeholder={t('authenticator.setsSearch')}
            showTrigger={false}
          />
          <ComboboxEmpty>{t('authenticator.setsEmpty')}</ComboboxEmpty>
          <ComboboxList>
            {(key: string) => (
              <ComboboxItem key={key} value={key}>
                <span className='min-w-0 break-words whitespace-normal'>
                  {nameOf(key)}
                </span>
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      {sets === null ? (
        <p id={`${id}-hint`} className='text-sm text-muted-foreground'>
          {t('authenticator.setsUnavailable')}
        </p>
      ) : null}
    </div>
  );
}
