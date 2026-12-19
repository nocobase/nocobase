/**
 * System settings › API keys › Rules: whether "same as me" personal keys are allowed, how long a personal key may live
 * and starts with, and after how many idle days keys are disabled. They act on keys made or rotated afterwards. Each
 * rule says where its value comes from (a default, config.yml, an environment variable or this page) and why it cannot
 * be changed here when that is so; a value saved here over config.yml can be restored. Who may do what is a role
 * permission, not a rule: the page links to Roles and permissions for whoever may open it.
 */
import { ROLES_PAGE, useCan } from '@nocobase/app-plugin-authorization/client';
import type { useTranslation } from '@nocobase/i18n/client';
import { InfoIcon, LockIcon, RotateCcwIcon } from 'lucide-react';
import { type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { KeyRulesForm } from '../hooks/use-key-rules.js';
import { useLeaveGuard } from '../hooks/use-leave-guard.js';
import type { KeyRuleField, KeyRuleSetting } from '../lib/admin-api.js';

import { Alert, AlertDescription } from '#components/ui/alert';
import { Badge } from '#components/ui/badge';
import { Button } from '#components/ui/button';
import { Checkbox } from '#components/ui/checkbox';
import { Skeleton } from '#components/ui/skeleton';
import { ErrorAlert } from '../components/key-parts.js';
import { SegmentedChoices } from '../components/segmented-choices.js';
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
    rules,
    draft,
    dirty,
    editable,
    error,
    mayManage,
    reload,
    reset,
    restore,
    save,
    saving,
    update,
  } = form;
  const { can: mayOpenRoles } = useCan(ROLES_PAGE);
  const leaveGuard = useLeaveGuard(dirty, t);
  const days = (value: number | null, none: string) =>
    value === null ? none : t('create.days', { count: value });
  const origin = (field: KeyRuleField, show: (value: never) => string) => {
    const setting = rules?.fields[field];
    return setting ? (
      <RuleOrigin
        t={t}
        setting={setting}
        canRestore={mayManage && !saving}
        show={show as (value: boolean | number | null) => string}
        onRestore={() => void restore(field)}
      />
    ) : null;
  };
  const storeOff =
    rules !== undefined && rules.configuration?.storeEnabled !== true;
  return (
    <ApiKeysSettingsFrame tab='rules'>
      {leaveGuard}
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
          {storeOff ? (
            <Alert>
              <LockIcon aria-hidden />
              <AlertDescription>{t('rules.storeDisabled')}</AlertDescription>
            </Alert>
          ) : null}
          <Rule
            title={t('rules.sameAsMe.title')}
            description={t('rules.sameAsMe.description')}
          >
            <label className='inline-flex items-center gap-2 text-sm'>
              <Checkbox
                checked={draft.allowSameAsMe}
                disabled={!editable('allowSameAsMe')}
                onCheckedChange={(checked: boolean) =>
                  update({ allowSameAsMe: checked })
                }
              />
              {t('rules.sameAsMe.allow')}
            </label>
            {origin('allowSameAsMe', (value: boolean) =>
              t(value ? 'rules.allowed' : 'rules.notAllowed'),
            )}
          </Rule>
          <Rule
            title={t('rules.maxDays.title')}
            description={t('rules.maxDays.description')}
          >
            <SegmentedChoices
              label={t('rules.maxDays.title')}
              value={draft.personalMaxDays}
              choices={withValue([...MAX_CHOICES, null], draft.personalMaxDays)}
              disabled={!editable('personalMaxDays')}
              format={(value) => days(value, t('rules.noLimit'))}
              onChange={(value) => update({ personalMaxDays: value })}
            />
            {origin('personalMaxDays', (value: number | null) =>
              days(value, t('rules.noLimit')),
            )}
          </Rule>
          <Rule
            title={t('rules.defaultDays.title')}
            description={t('rules.defaultDays.description')}
          >
            <SegmentedChoices
              label={t('rules.defaultDays.title')}
              value={draft.personalDefaultDays}
              choices={withValue(
                DEFAULT_CHOICES.filter(
                  (value) =>
                    draft.personalMaxDays === null ||
                    value <= draft.personalMaxDays,
                ),
                draft.personalDefaultDays,
              )}
              disabled={!editable('personalDefaultDays')}
              format={(value) => t('create.days', { count: value })}
              onChange={(value) => update({ personalDefaultDays: value })}
            />
            {origin('personalDefaultDays', (value: number | null) =>
              days(value, t('rules.noLimit')),
            )}
          </Rule>
          <Rule
            title={t('rules.idle.title')}
            description={t('rules.idle.description')}
          >
            <SegmentedChoices
              label={t('rules.idle.title')}
              value={draft.idleDisableDays}
              choices={withValue(
                [null, ...IDLE_CHOICES],
                draft.idleDisableDays,
              )}
              disabled={!editable('idleDisableDays')}
              format={(value) => days(value, t('rules.idle.off'))}
              onChange={(value) => update({ idleDisableDays: value })}
            />
            {origin('idleDisableDays', (value: number | null) =>
              days(value, t('rules.idle.off')),
            )}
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
                disabled={!dirty || saving || storeOff}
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
      <div className='grid min-w-0 content-start gap-2'>{children}</div>
    </div>
  );
}

/**
 * The choices with the value in use among them, in order, so a value config.yml or an environment variable sets, such
 * as 45 days, still shows as chosen.
 */
function withValue<T extends number | null>(
  choices: readonly T[],
  value: T,
): readonly T[] {
  if (choices.includes(value)) return choices;
  const at = choices.findIndex(
    (choice) => choice === null || (value !== null && choice > value),
  );
  return at < 0
    ? [...choices, value]
    : [...choices.slice(0, at), value, ...choices.slice(at)];
}

/** Where a rule's value comes from, why it is fixed when it is, and restoring a value saved here. */
function RuleOrigin({
  t,
  setting,
  canRestore,
  show,
  onRestore,
}: {
  readonly t: ReturnType<typeof useTranslation>['t'];
  readonly setting: KeyRuleSetting;
  readonly canRestore: boolean;
  readonly show: (value: boolean | number | null) => string;
  readonly onRestore: () => void;
}): ReactElement {
  const reason =
    setting.source === 'environment' && setting.env
      ? t('rules.reason.environment', { name: setting.env })
      : setting.readonlyReason === 'locked'
        ? t('rules.reason.locked')
        : setting.readonlyReason === 'notWritable'
          ? t('rules.reason.notWritable')
          : undefined;
  return (
    <div className='flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground'>
      <span>{t('rules.sourceLabel')}</span>
      <Badge variant='outline'>{t(`rules.source.${setting.source}`)}</Badge>
      {setting.env ? <code>{setting.env}</code> : null}
      {reason ? <span>{reason}</span> : null}
      {setting.stored && setting.editable && canRestore ? (
        <Button
          type='button'
          variant='link'
          size='sm'
          className='h-auto cursor-pointer p-0 text-xs'
          onClick={onRestore}
        >
          <RotateCcwIcon aria-hidden />
          {t(
            setting.overridden ? 'rules.restoreConfig' : 'rules.restoreDefault',
            {
              value: show(setting.restoreValue ?? null),
            },
          )}
        </Button>
      ) : null}
    </div>
  );
}
