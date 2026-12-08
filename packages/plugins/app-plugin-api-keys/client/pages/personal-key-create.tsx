import { useTranslation } from '@nocobase/i18n/client';
import { TriangleAlertIcon } from 'lucide-react';
import { type ReactElement } from 'react';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { Alert, AlertDescription } from '#components/ui/alert';
import { Button } from '#components/ui/button';
import { Input } from '#components/ui/input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#components/ui/select';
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
  const quick = (
    <div className='flex min-w-0 flex-wrap items-center gap-2'>
      <Select
        items={grantable.templates.map((entry) => ({
          value: entry.id,
          label: text(entry.title),
        }))}
        value={template || null}
        onValueChange={(next: string | null) => {
          if (next) chooseTemplate(next);
        }}
      >
        <SelectTrigger
          size='sm'
          aria-label={t('create.template')}
          className='min-w-48'
        >
          <SelectValue placeholder={t('create.template')} />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {grantable.templates.map((entry) => (
              <SelectItem key={entry.id} value={entry.id}>
                {text(entry.title)}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
      <span className='ml-auto text-xs text-muted-foreground'>
        {t('create.quick')}
      </span>
      <Button
        type='button'
        size='sm'
        variant='outline'
        onClick={selectEverything}
      >
        {t('create.everything')}
      </Button>
      {readOnlyTemplate ? (
        <Button
          type='button'
          size='sm'
          variant='outline'
          onClick={() => chooseTemplate(readOnlyTemplate.id)}
        >
          {t('create.readOnly')}
        </Button>
      ) : null}
      <Button type='button' size='sm' variant='outline' onClick={clearGrants}>
        {t('create.clear')}
      </Button>
    </div>
  );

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
          <div
            role='radiogroup'
            aria-label={t('create.scope')}
            className='grid max-w-2xl gap-2'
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
              title={t('create.sameAsMe')}
              hint={
                grantable.allowSameAsMe
                  ? t('create.sameAsMeHint')
                  : t('create.sameAsMeOff')
              }
              onSelect={() => setMode('sameAsMe')}
            />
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
              header={quick}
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
          <Alert variant='destructive'>
            <TriangleAlertIcon aria-hidden />
            <AlertDescription>{t('create.sameAsMeWarning')}</AlertDescription>
          </Alert>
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
