import { useTranslation } from '@nocobase/i18n/client';
import { CheckIcon, InfoIcon, TriangleAlertIcon, XIcon } from 'lucide-react';
import { type ReactElement } from 'react';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { Alert, AlertDescription } from '#components/ui/alert';
import { Input } from '#components/ui/input';
import { Skeleton } from '#components/ui/skeleton';
import { Textarea } from '#components/ui/textarea';
import type {
  CreatedApiKey,
  GrantablePermissions,
} from '@nocobase/app-plugin-api-keys/shared/scopes';
import {
  ConfirmDialog,
  ErrorAlert,
} from '@nocobase/app-plugin-api-keys/client/key-components';
import {
  KeyCreateActions,
  PermissionTable,
  RecordPicker,
} from '@nocobase/app-plugin-api-keys/client/key-components';

import {
  usePersonalKeyCreation,
  usePersonalKeyForm,
  Field,
  CreatedKey,
  Choice,
  SameAsMeOffNotice,
} from '@nocobase/app-plugin-api-keys/client/page-parts/personal-key-create';

const NEVER = 'never' as const;

export default function PersonalKeyCreatePage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-api-keys');
  const { grantable, loadError, created, setCreated, close, cancel } =
    usePersonalKeyCreation();
  return (
    <PageContainer>
      <PageHeader title={created ? t('created.title') : t('create.title')} />
      {loadError ? (
        <ErrorAlert error={loadError} />
      ) : !grantable ? (
        <Skeleton className='h-96 w-full' />
      ) : !grantable.mayCreate && !created ? (
        <Alert variant='destructive'>
          <AlertDescription>
            {t('create.errors.API_KEY_CREATION_FORBIDDEN')}
          </AlertDescription>
        </Alert>
      ) : created ? (
        <CreatedKey created={created} onDone={close} />
      ) : (
        <CreateForm
          grantable={grantable}
          onCreated={setCreated}
          onCancel={cancel}
        />
      )}
    </PageContainer>
  );
}

function CreateForm({
  grantable,
  onCreated,
  onCancel,
}: {
  readonly grantable: GrantablePermissions;
  readonly onCreated: (created: CreatedApiKey) => void;
  readonly onCancel: () => void;
}): ReactElement {
  const { t, i18n } = useTranslation('@nocobase/app-plugin-api-keys');
  const {
    text,
    name,
    setName,
    description,
    setDescription,
    mode,
    setMode,
    grants,
    objects,
    setObjects,
    template,
    changeGrants,
    updateRisky,
    max,
    error,
    submitting,
    scoped,
    choices,
    neverAllowed,
    shownExpiry,
    setExpiry,
    sources,
    granted,
    readOnlyTemplate,
    confirming,
    setConfirming,
    chooseTemplate,
    applyTemplate,
    submit,
    selectEverything,
    clearGrants,
  } = usePersonalKeyForm(t, { grantable, onCreated });
  const quick = {
    templates: grantable.templates.map((entry) => ({
      id: entry.id,
      title: text(entry.title),
    })),
    template,
    onTemplate: chooseTemplate,
    everything: selectEverything,
    readOnly: readOnlyTemplate
      ? () => chooseTemplate(readOnlyTemplate.id)
      : false,
    clear: clearGrants,
  };

  return (
    <>
      <ConfirmDialog
        open={confirming !== undefined}
        title={t('create.riskyTemplateTitle')}
        description={t('create.riskyTemplate', {
          actions: new Intl.ListFormat(i18n.language, {
            type: 'conjunction',
          }).format(confirming?.actions ?? []),
        })}
        action={t('create.riskyTemplateApply')}
        destructive
        onCancel={() => setConfirming(undefined)}
        onConfirm={() => {
          if (confirming) applyTemplate(confirming.id);
          setConfirming(undefined);
          return Promise.resolve();
        }}
      />
      <form
        noValidate
        className='relative grid min-w-0 gap-6 rounded-xl border bg-card p-4 text-card-foreground sm:p-6'
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <Field label={t('create.name')} htmlFor='api-key-name'>
          <Input
            id='api-key-name'
            value={name}
            maxLength={100}
            placeholder={t('create.namePlaceholder')}
            className='max-w-md'
            onChange={(event) => setName(event.target.value)}
          />
        </Field>
        <Field label={t('create.description')} htmlFor='api-key-description'>
          <Textarea
            id='api-key-description'
            value={description}
            maxLength={500}
            rows={2}
            placeholder={t('create.descriptionPlaceholder')}
            className='max-w-md'
            onChange={(event) => setDescription(event.target.value)}
          />
        </Field>
        <Field label={t('create.scope')}>
          <div className='grid max-w-2xl gap-2'>
            <div
              role='radiogroup'
              aria-label={t('create.scope')}
              className='grid gap-2'
            >
              <Choice
                checked={mode === 'custom'}
                title={t('create.custom')}
                hint={t('create.customHint')}
                onSelect={() => setMode('custom')}
              />
              <Choice
                checked={mode === 'sameAsMe'}
                disabled={!grantable.allowSameAsMe}
                describedBy={
                  grantable.allowSameAsMe ? undefined : 'api-key-same-as-me-off'
                }
                title={t('create.sameAsMe')}
                hint={t('create.sameAsMeHint')}
                onSelect={() => setMode('sameAsMe')}
              />
            </div>
            {grantable.allowSameAsMe ? null : <SameAsMeOffNotice />}
          </div>
        </Field>
        <Field label={t('create.expiry')}>
          <div className='grid gap-1.5'>
            <div
              role='radiogroup'
              aria-label={t('create.expiry')}
              className='inline-flex w-fit flex-wrap overflow-hidden rounded-lg border'
            >
              {[...choices, NEVER].map((choice: number | typeof NEVER) => {
                const disabled = choice === NEVER && !neverAllowed;
                const checked = shownExpiry === choice;
                return (
                  <button
                    key={choice}
                    type='button'
                    role='radio'
                    aria-checked={checked}
                    disabled={disabled}
                    onClick={() => setExpiry(choice)}
                    className={`border-l px-3 py-1.5 text-sm first:border-l-0 disabled:cursor-not-allowed disabled:opacity-40 ${checked ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}
                  >
                    {choice === NEVER
                      ? t('create.never')
                      : t('create.days', { count: choice })}
                  </button>
                );
              })}
            </div>
            <p className='text-xs text-muted-foreground'>
              {scoped && max !== null
                ? t('create.maxDays', { count: max })
                : t('create.neverDiscouraged')}
            </p>
          </div>
        </Field>
        {scoped ? (
          <div className='grid min-w-0 gap-2'>
            <span className='text-sm font-medium'>{t('detail.what')}</span>
            <PermissionTable
              value={grants}
              onChange={changeGrants}
              onRisky={updateRisky}
              ceiling={grantable}
              quick={quick}
              objectExtra={(resource) =>
                sources.has(resource.id) && granted.has(resource.id) ? (
                  <RecordPicker
                    business={resource.id}
                    value={objects[resource.id]}
                    onChange={(next) =>
                      setObjects((current) => {
                        const { [resource.id]: _removed, ...rest } = current;
                        return next === undefined
                          ? rest
                          : { ...rest, [resource.id]: next };
                      })
                    }
                  />
                ) : undefined
              }
            />
            <p className='text-xs text-muted-foreground'>
              {t('create.dataRules')}
            </p>
          </div>
        ) : (
          <div className='grid min-w-0 gap-2'>
            <Alert data-slot='api-key-same-as-me-scope'>
              <InfoIcon aria-hidden />
              <AlertDescription>
                <ul className='grid gap-1'>
                  <li className='flex items-start gap-1.5'>
                    <CheckIcon
                      aria-hidden
                      className='mt-0.5 size-3.5 shrink-0 text-emerald-600'
                    />
                    {t('create.sameAsMeKeeps')}
                  </li>
                  <li className='flex items-start gap-1.5'>
                    <XIcon
                      aria-hidden
                      className='mt-0.5 size-3.5 shrink-0 text-destructive'
                    />
                    {t('create.sameAsMeNever')}
                  </li>
                </ul>
              </AlertDescription>
            </Alert>
            <Alert variant='destructive'>
              <TriangleAlertIcon aria-hidden />
              <AlertDescription>{t('create.sameAsMeWarning')}</AlertDescription>
            </Alert>
          </div>
        )}
        {error ? (
          <p role='alert' className='text-sm text-destructive'>
            {error}
          </p>
        ) : null}
        <KeyCreateActions submitting={submitting} onCancel={onCancel} />
      </form>
    </>
  );
}
