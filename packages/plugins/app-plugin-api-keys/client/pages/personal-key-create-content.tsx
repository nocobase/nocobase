import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { actionAccess, pageAccess } from '@nocobase/authorization/core/access';
import { useTranslation } from '@nocobase/i18n/client';
import { ArrowUpRightIcon, InfoIcon } from 'lucide-react';
import { type ReactElement } from 'react';
import { Link } from 'react-router';
import { Button } from '#components/ui/button';
import { Label } from '#components/ui/label';
import type { CreatedApiKey } from '../../shared/scopes.js';
import { KeySecret } from '../components/key-secret.js';
import { API_KEYS_NAMESPACE } from '../namespace.js';

/** Shows the new key exactly once, with its owner and expiry. */
export function CreatedKey({
  created,
  onDone,
}: {
  readonly created: CreatedApiKey;
  readonly onDone: () => void;
}): ReactElement {
  const { t, i18n } = useTranslation(API_KEYS_NAMESPACE);
  const { session } = useAuthentication();
  const expires = created.key.expiresAt;
  return (
    <section className='grid min-w-0 gap-4 rounded-xl border bg-card p-4 text-card-foreground sm:p-6'>
      <KeySecret
        secret={created.secret}
        details={[
          { label: t('created.name'), value: created.key.name },
          {
            label: t('created.identity'),
            value: t('created.you', { name: session?.user.name ?? '' }),
          },
          {
            label: t('created.expires'),
            value: expires
              ? new Intl.DateTimeFormat(i18n.language, {
                  dateStyle: 'medium',
                }).format(new Date(expires))
              : t('common.never'),
          },
        ]}
      />
      <div className='flex justify-end'>
        <Button type='button' onClick={onDone}>
          {t('created.done')}
        </Button>
      </div>
    </section>
  );
}

/**
 * Why Same as me cannot be chosen. Someone who can open System settings › API keys, read rules and change them is told
 * which key rule turns it on, with a link to Key rules; anyone else is told to ask an administrator.
 */
export function SameAsMeOffNotice(): ReactElement | null {
  const { t } = useTranslation(API_KEYS_NAMESPACE);
  const pageCheck = useCan(pageAccess('settings.apiKeys'));
  const readCheck = useCan(actionAccess('apiKeys', 'read'));
  const manageCheck = useCan(actionAccess('apiKeys', 'manage'));
  if (pageCheck.isPending || readCheck.isPending || manageCheck.isPending)
    return null;
  const mayManageRules = pageCheck.can && readCheck.can && manageCheck.can;
  return (
    <div
      id='api-key-same-as-me-off'
      data-slot='api-key-same-as-me-off'
      className='flex min-w-0 items-start gap-2 rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground'
    >
      <InfoIcon aria-hidden className='mt-0.5 size-3.5 shrink-0' />
      <p className='min-w-0'>
        {mayManageRules
          ? t('create.sameAsMeOffManager')
          : t('create.sameAsMeOff')}
        {mayManageRules ? (
          <>
            {' '}
            <Link
              to='/settings/api-keys/rules'
              className='inline-flex items-center gap-0.5 font-medium text-primary hover:underline'
            >
              {t('create.goToKeyRules')}
              <ArrowUpRightIcon aria-hidden className='size-3' />
            </Link>
          </>
        ) : null}
      </p>
    </div>
  );
}

/** Groups a key form field with its label and help text. */
export function Field({
  label,
  htmlFor,
  children,
}: {
  readonly label: string;
  readonly htmlFor?: string;
  readonly children: ReactElement;
}): ReactElement {
  return (
    <div className='grid min-w-0 gap-1.5 md:grid-cols-[8rem_1fr] md:gap-4'>
      {htmlFor ? (
        <Label htmlFor={htmlFor} className='md:pt-2'>
          {label}
        </Label>
      ) : (
        <span className='text-sm font-medium md:pt-2'>{label}</span>
      )}
      <div className='min-w-0'>{children}</div>
    </div>
  );
}

/** A selectable personal key scope with its description. */
export function Choice({
  checked,
  disabled = false,
  describedBy,
  title,
  hint,
  onSelect,
}: {
  readonly checked: boolean;
  readonly disabled?: boolean;
  readonly describedBy?: string;
  readonly title: string;
  readonly hint: string;
  readonly onSelect: () => void;
}): ReactElement {
  return (
    <button
      type='button'
      role='radio'
      aria-checked={checked}
      aria-describedby={describedBy}
      disabled={disabled}
      onClick={onSelect}
      className={`flex min-w-0 items-start gap-3 rounded-lg border p-3 text-left disabled:cursor-not-allowed disabled:opacity-60 ${checked ? 'border-primary bg-primary/5' : 'hover:bg-muted/50'}`}
    >
      <span
        aria-hidden
        className={`mt-0.5 size-4 shrink-0 rounded-full border ${checked ? 'border-4 border-primary' : ''}`}
      />
      <span className='grid min-w-0 gap-0.5'>
        <span className='text-sm font-medium'>{title}</span>
        <span className='text-xs text-muted-foreground'>{hint}</span>
      </span>
    </button>
  );
}
