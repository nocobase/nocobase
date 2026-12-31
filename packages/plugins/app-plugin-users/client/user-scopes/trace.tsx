import { useTranslation } from '@nocobase/i18n/client';
import { Fragment, type ReactElement } from 'react';

import type { UserScopeText } from '../../shared/user-scope.js';
import { USERS_NAMESPACE } from '../namespace.js';
import type {
  UserScopePerson,
  UserScopeTraceStepView,
} from '../user-client.js';

export interface UserScopeTraceProps {
  /** Whom the condition was resolved for, where the chain starts. */
  readonly subject?: string | undefined;
  readonly steps: readonly UserScopeTraceStepView[];
  /** The people found, where it ends. */
  readonly users: readonly UserScopePerson[];
  readonly total: number;
  readonly className?: string;
}

/**
 * How a condition found its people, as one line: the person it was resolved for, the steps in between, such as the
 * departments looked in, and the people at the end.
 */
export function UserScopeTrace({
  subject,
  steps,
  users,
  total,
  className,
}: UserScopeTraceProps): ReactElement {
  const { t } = useTranslation(USERS_NAMESPACE);
  const read = ({ text, i18nKey, i18nNs, values }: UserScopeText) =>
    i18nKey ? t(i18nKey, { ...values, ns: i18nNs, defaultValue: text }) : text;
  const names = (people: readonly UserScopePerson[], count = people.length) =>
    people.map((person) => person.name).join(t('userScopes.trace.separator')) +
    (count > people.length
      ? ' ' + t('userScopes.trace.more', { count: count - people.length })
      : '');
  const parts = [
    ...(subject ? [subject] : []),
    ...steps.map(({ label, note, users: passed }) => {
      const title = passed?.length
        ? t('userScopes.trace.passed', {
            step: read(label),
            people: names(passed),
          })
        : read(label);
      return note
        ? t('userScopes.trace.noted', { step: title, note: read(note) })
        : title;
    }),
  ];
  return (
    <p className={className}>
      {parts.map((part, index) => (
        // The steps never change places.
        // eslint-disable-next-line react/no-array-index-key
        <Fragment key={index}>
          <span>{part}</span>
          <span className='text-muted-foreground'>{' → '}</span>
        </Fragment>
      ))}
      <span className='font-medium'>
        {total ? names(users, total) : t('userScopes.trace.nobody')}
      </span>
    </p>
  );
}
