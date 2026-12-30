import type { UserSyncConnectionFormProps } from '@nocobase/app-plugin-user-sync/client';
import { useTranslation } from '@nocobase/i18n/client';
import { useEffect, useEffectEvent, useId, type ReactElement } from 'react';

import {
  defaultsOf,
  textOf,
  valueAt,
  withDirectoryType,
  withValue,
} from '../lib/directory-values.js';
import { AUTH_LDAP_NAMESPACE } from '../namespace.js';
import { directoryFields } from './directory-fields.js';
import { Pair } from './field-layout.js';

/** The connection of an LDAP sync source that uses no authenticator. */
export default function LdapSyncConnectionForm({
  value,
  disabled = false,
  onChange,
  fields,
  problems,
  savedSecrets,
  lockedFields,
}: UserSyncConnectionFormProps): ReactElement {
  const { t } = useTranslation(AUTH_LDAP_NAMESPACE);
  const id = useId();
  const isLocked = (path: string): boolean => Object.hasOwn(lockedFields, path);
  const labels = new Map(fields.map((field) => [field.path, field]));

  // What the form shows as chosen is what is saved: the external ID never follows the directory type by itself later.
  const complete = useEffectEvent(() => {
    const directoryType = textOf(value.directoryType) || 'activeDirectory';
    const externalId = textOf(valueAt(value, 'attributes.id'));
    if (value.directoryType && externalId) return;
    onChange(
      withValue(
        { ...value, directoryType },
        'attributes.id',
        externalId || defaultsOf(directoryType).id,
      ),
    );
  });
  useEffect(() => complete(), []);

  const set = (path: string, next: unknown): void =>
    onChange(withValue(value, path, next));
  const { text, choice, servers, password, certificate } = directoryFields({
    id,
    value,
    set,
    labels,
    hintOf: (path, hint) =>
      [hint, lockedFields[path]].filter(Boolean).join(' ') || undefined,
    isDisabled: (path) => disabled || isLocked(path),
    t,
  });
  return (
    <div className='grid gap-5'>
      <Pair>
        {choice(
          'directoryType',
          textOf(value.directoryType),
          (next) => onChange(withDirectoryType(value, next, isLocked)),
          { mandatory: true, problem: problems.directoryType },
        )}
        {choice(
          'attributes.id',
          textOf(valueAt(value, 'attributes.id')),
          (next) => set('attributes.id', next),
          {
            mandatory: true,
            hint: t('syncSource.externalIdHint'),
            problem: problems['attributes.id'],
          },
        )}
      </Pair>
      {servers(problems.url)}
      {certificate(problems['tls.ca'])}
      <Pair>
        {text('bindDn', {
          mandatory: true,
          hint: t('syncSource.bindDnHint'),
          problem: problems.bindDn,
          placeholder: 'CN=nocobase,OU=Services,DC=example,DC=com',
        })}
        {password(
          // A refused password cannot be kept, such as after the server changed.
          savedSecrets.includes('bindPassword') && !problems.bindPassword,
          {
            mandatory: !savedSecrets.includes('bindPassword'),
            problem: problems.bindPassword,
          },
        )}
      </Pair>
    </div>
  );
}
