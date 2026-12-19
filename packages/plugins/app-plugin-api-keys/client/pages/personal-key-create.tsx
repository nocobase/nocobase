import { useTranslation } from '@nocobase/i18n/client';
import { CheckIcon, InfoIcon, TriangleAlertIcon, XIcon } from 'lucide-react';
import { useEffect, useState, type ReactElement } from 'react';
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
  KeyFormAlert,
  errorId,
  focusFirst,
  invalidProps,
  PermissionTable,
  RecordPicker,
  SegmentedChoices,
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
const FORM_ERROR_ID = 'api-key-form-error';
const PERMISSIONS_ID = 'api-key-permissions';

/** The id of the record picker of a business's row. */
function recordsId(business: string): string {
  return `api-key-records-${business}`;
}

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
    pickRecords,
    template,
    changeGrants,
    updateRisky,
    max,
    fieldErrors,
    formError,
    failures,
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

  // After a failed submission, note the rows with a records error that the table does not show now, such as rows on
  // another tab or filtered out by its search: their errors are repeated under the table, which then takes focus.
  const [unseen, setUnseen] = useState<{ readonly rows: readonly string[] }>();
  useEffect(() => {
    if (!failures) return;
    // oxlint-disable-next-line react-hooks/set-state-in-effect -- Which rows the table rendered is only known from the DOM.
    setUnseen({
      rows: Object.keys(fieldErrors)
        .filter((field) => field.startsWith('records:'))
        .map((field) => field.slice('records:'.length))
        .filter((business) => !document.getElementById(recordsId(business))),
    });
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- Checked once per failed submission, not on every edit.
  }, [failures]);
  const unseenErrors = (unseen?.rows ?? []).flatMap((business) => {
    const message = fieldErrors[`records:${business}`];
    return message ? [{ business, message }] : [];
  });
  const tableError =
    Boolean(fieldErrors.permissions) || unseenErrors.length > 0;

  // Then focus the first error from the top of the page: rows the table shows go in the order it shows them.
  useEffect(() => {
    if (!unseen) return;
    const fields: [string, string][] = [
      ['name', 'api-key-name'],
      ['scope', 'api-key-scope'],
      ['expiry', 'api-key-expiry'],
    ];
    const rows = [
      ...(document
        .getElementById(PERMISSIONS_ID)
        ?.querySelectorAll<HTMLElement>(
          '[id^="api-key-records-"][aria-invalid="true"]',
        ) ?? []),
    ].map((element) => element.id);
    focusFirst([
      ...(formError ? [FORM_ERROR_ID] : []),
      ...fields.filter(([field]) => fieldErrors[field]).map(([, id]) => id),
      ...(tableError ? [PERMISSIONS_ID] : []),
      ...rows,
    ]);
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- Focus moves once per failed submission, not on every edit.
  }, [unseen]);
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
        {formError ? (
          <KeyFormAlert id={FORM_ERROR_ID}>{formError}</KeyFormAlert>
        ) : null}
        <Field
          label={t('create.name')}
          htmlFor='api-key-name'
          required
          error={fieldErrors.name}
        >
          <Input
            id='api-key-name'
            value={name}
            maxLength={100}
            aria-required='true'
            {...invalidProps('api-key-name', fieldErrors.name)}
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
        <Field
          label={t('create.scope')}
          error={fieldErrors.scope}
          errorFor='api-key-scope'
        >
          <div className='grid max-w-2xl gap-2'>
            <div
              id='api-key-scope'
              role='radiogroup'
              aria-label={t('create.scope')}
              {...invalidProps('api-key-scope', fieldErrors.scope)}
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
        <Field
          label={t('create.expiry')}
          error={fieldErrors.expiry}
          errorFor='api-key-expiry'
        >
          <div className='grid gap-1.5'>
            <SegmentedChoices
              id='api-key-expiry'
              invalid={Boolean(fieldErrors.expiry)}
              describedBy={
                fieldErrors.expiry ? errorId('api-key-expiry') : undefined
              }
              label={t('create.expiry')}
              value={shownExpiry}
              choices={[...choices, NEVER]}
              unavailable={(choice) => choice === NEVER && !neverAllowed}
              format={(choice) =>
                choice === NEVER
                  ? t('create.never')
                  : t('create.days', { count: choice })
              }
              onChange={setExpiry}
            />
            <p className='text-xs text-muted-foreground'>
              {scoped && max !== null
                ? t('create.maxDays', { count: max })
                : t('create.neverDiscouraged')}
            </p>
          </div>
        </Field>
        {scoped ? (
          <div className='grid min-w-0 gap-2'>
            <span
              id='api-key-permissions-label'
              className={`text-sm font-medium ${tableError ? 'text-destructive' : ''}`}
            >
              {t('detail.what')}
            </span>
            <div
              id={PERMISSIONS_ID}
              role='group'
              tabIndex={-1}
              aria-labelledby='api-key-permissions-label'
              aria-describedby={
                tableError ? errorId(PERMISSIONS_ID) : undefined
              }
              data-invalid={tableError ? true : undefined}
              className='min-w-0 rounded-xl outline-none data-invalid:ring-1 data-invalid:ring-destructive focus-visible:ring-3 focus-visible:ring-ring/50 data-invalid:focus-visible:ring-destructive/40'
            >
              <PermissionTable
                value={grants}
                onChange={changeGrants}
                onRisky={updateRisky}
                ceiling={grantable}
                quick={quick}
                objectExtra={(resource) => {
                  if (!sources.has(resource.id) || !granted.has(resource.id))
                    return undefined;
                  const id = recordsId(resource.id);
                  const recordsError = fieldErrors[`records:${resource.id}`];
                  return (
                    <span className='grid justify-items-start gap-1'>
                      <RecordPicker
                        id={id}
                        business={resource.id}
                        value={objects[resource.id]}
                        invalid={Boolean(recordsError)}
                        describedBy={recordsError ? errorId(id) : undefined}
                        onChange={(next) => pickRecords(resource.id, next)}
                      />
                      {recordsError ? (
                        <span
                          id={errorId(id)}
                          role='alert'
                          className='text-sm text-destructive'
                        >
                          {recordsError}
                        </span>
                      ) : null}
                    </span>
                  );
                }}
              />
            </div>
            {tableError ? (
              <div
                id={errorId(PERMISSIONS_ID)}
                role='alert'
                className='grid gap-0.5 text-sm text-destructive'
              >
                {fieldErrors.permissions ? (
                  <p>{fieldErrors.permissions}</p>
                ) : null}
                {unseenErrors.map(({ business, message }) => (
                  <p key={business}>{message}</p>
                ))}
              </div>
            ) : null}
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
        <KeyCreateActions submitting={submitting} onCancel={onCancel} />
      </form>
    </>
  );
}
