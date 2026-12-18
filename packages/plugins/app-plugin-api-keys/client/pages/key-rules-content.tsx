/**
 * System settings › API keys › Rules: whether "same as me" personal keys are allowed, how long a personal key may live
 * and starts with, and after how many idle days keys are disabled. They act on keys made or rotated afterwards. Who
 * may do what is a role permission, not a rule: the page links to Roles and permissions for whoever may open it.
 */
import { ROLES_PAGE, useCan } from '@nocobase/app-plugin-authorization/client';
import type { useTranslation } from '@nocobase/i18n/client';
import { InfoIcon } from 'lucide-react';
import { type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { KeyRulesForm } from '../hooks/use-key-rules.js';

import { Alert, AlertDescription } from '#components/ui/alert';
import { Button } from '#components/ui/button';
import { Checkbox } from '#components/ui/checkbox';
import { Skeleton } from '#components/ui/skeleton';
import { ErrorAlert } from '../components/key-parts.js';
import { ApiKeysSettingsFrame } from '../components/settings-frame.js';

const MAX_CHOICES = [30, 90, 180, 365] as const;
const DEFAULT_CHOICES = [7, 30, 90, 180, 365] as const;
const IDLE_CHOICES = [30, 60, 90, 180] as const;

/** Renders the API key rules form with the supplied state and actions. */
export function KeyRulesContent({
  t,
  form,
}: {
  readonly t: ReturnType<typeof useTranslation>['t'];
  readonly form: KeyRulesForm;
}): ReactElement {
  const {
    draft,
    dirty,
    error,
    mayManage,
    reload,
    reset,
    save,
    saving,
    update,
  } = form;
  const readOnly = !mayManage;
  const { can: mayOpenRoles } = useCan(ROLES_PAGE);
  return (
    <ApiKeysSettingsFrame tab='rules'>
      {error ? (
        <ErrorAlert error={error} onRetry={reload} />
      ) : !draft ? (
        <Skeleton className='h-80 w-full' />
      ) : (
        <section className='grid min-w-0 gap-5 rounded-xl border bg-card p-4 text-card-foreground sm:p-6'>
          <Alert>
            <InfoIcon aria-hidden />
            <AlertDescription>
              {t('rules.newKeysOnly')}
              {mayOpenRoles ? (
                <>
                  {' '}
                  <Link
                    to='/settings/roles'
                    className='font-medium text-primary underline-offset-4 hover:underline'
                  >
                    {t('rules.whoMay')}
                  </Link>
                </>
              ) : null}
            </AlertDescription>
          </Alert>
          <Rule
            title={t('rules.sameAsMe.title')}
            description={t('rules.sameAsMe.description')}
          >
            <label className='inline-flex items-center gap-2 text-sm'>
              <Checkbox
                checked={draft.allowSameAsMe}
                disabled={readOnly}
                onCheckedChange={(checked: boolean) =>
                  update({ allowSameAsMe: checked })
                }
              />
              {t('rules.sameAsMe.allow')}
            </label>
          </Rule>
          <Rule
            title={t('rules.maxDays.title')}
            description={t('rules.maxDays.description')}
          >
            <Choices
              label={t('rules.maxDays.title')}
              value={draft.personalMaxDays}
              choices={[...MAX_CHOICES, null]}
              disabled={readOnly}
              format={(value) =>
                value === null
                  ? t('rules.noLimit')
                  : t('create.days', { count: value })
              }
              onChange={(value) => update({ personalMaxDays: value })}
            />
          </Rule>
          <Rule
            title={t('rules.defaultDays.title')}
            description={t('rules.defaultDays.description')}
          >
            <Choices
              label={t('rules.defaultDays.title')}
              value={draft.personalDefaultDays}
              choices={DEFAULT_CHOICES.filter(
                (value) =>
                  draft.personalMaxDays === null ||
                  value <= draft.personalMaxDays,
              )}
              disabled={readOnly}
              format={(value) => t('create.days', { count: value })}
              onChange={(value) => update({ personalDefaultDays: value })}
            />
          </Rule>
          <Rule
            title={t('rules.idle.title')}
            description={t('rules.idle.description')}
          >
            <Choices
              label={t('rules.idle.title')}
              value={draft.idleDisableDays}
              choices={[null, ...IDLE_CHOICES]}
              disabled={readOnly}
              format={(value) =>
                value === null
                  ? t('rules.idle.off')
                  : t('create.days', { count: value })
              }
              onChange={(value) => update({ idleDisableDays: value })}
            />
          </Rule>
          {mayManage ? (
            <div className='flex flex-wrap justify-end gap-2 border-t pt-4'>
              {dirty ? (
                <Button type='button' variant='outline' onClick={reset}>
                  {t('system.detail.discard')}
                </Button>
              ) : null}
              <Button
                type='button'
                disabled={!dirty || saving}
                onClick={() => void save()}
              >
                {t('system.detail.save')}
              </Button>
            </div>
          ) : (
            <p className='text-xs text-muted-foreground'>
              {t('rules.readOnly')}
            </p>
          )}
        </section>
      )}
    </ApiKeysSettingsFrame>
  );
}

function Rule({
  title,
  description,
  children,
}: {
  readonly title: string;
  readonly description: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <div className='grid min-w-0 gap-2 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] md:gap-6'>
      <div className='grid gap-1'>
        <span className='text-sm font-medium'>{title}</span>
        <span className='text-xs text-muted-foreground'>{description}</span>
      </div>
      <div className='min-w-0'>{children}</div>
    </div>
  );
}

function Choices<T extends number | null>({
  label,
  value,
  choices,
  disabled,
  format,
  onChange,
}: {
  readonly label: string;
  readonly value: T;
  readonly choices: readonly T[];
  readonly disabled: boolean;
  readonly format: (value: T) => string;
  readonly onChange: (value: T) => void;
}): ReactElement {
  return (
    <div
      role='radiogroup'
      aria-label={label}
      className='inline-flex w-fit max-w-full flex-wrap overflow-hidden rounded-lg border'
    >
      {choices.map((choice) => {
        const checked = choice === value;
        return (
          <button
            key={String(choice)}
            type='button'
            role='radio'
            aria-checked={checked}
            disabled={disabled}
            onClick={() => onChange(choice)}
            className={`border-l px-3 py-1.5 text-sm first:border-l-0 disabled:cursor-not-allowed ${checked ? 'bg-primary text-primary-foreground' : 'hover:bg-muted disabled:hover:bg-transparent'}`}
          >
            {format(choice)}
          </button>
        );
      })}
    </div>
  );
}
