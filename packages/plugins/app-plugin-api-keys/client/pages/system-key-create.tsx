import { useTranslation } from '@nocobase/i18n/client';
import { useEffect, type ReactElement } from 'react';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { Button } from '#components/ui/button';
import { Input } from '#components/ui/input';
import { Skeleton } from '#components/ui/skeleton';
import { Textarea } from '#components/ui/textarea';
import type { GrantablePermissions } from '@nocobase/app-plugin-api-keys/shared/scopes';
import {
  ErrorAlert,
  KeyOptionPicker,
  KeyCreateActions,
  KeyFormAlert,
  KeySecret,
  errorId,
  focusFirst,
  invalidProps,
  PermissionTable,
  ScopeRecordPicker,
  RecordPicker,
  SegmentedChoices,
} from '@nocobase/app-plugin-api-keys/client/key-components';

import {
  useSystemKeyCreation,
  useSystemKeyForm,
  Row,
  type CreatedSystemKey,
} from '@nocobase/app-plugin-api-keys/client/page-parts/system-key-create';

const EXPIRY_DAYS = [30, 90, 180, 365] as const;
const NEVER = 'never' as const;
const FORM_ERROR_ID = 'system-key-form-error';
const PERMISSIONS_ID = 'system-key-permissions';
export default function SystemKeyCreatePage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-api-keys');
  const { grantable, loadError, created, setCreated, back, openCreated } =
    useSystemKeyCreation();
  return (
    <PageContainer>
      <PageHeader
        title={created ? t('system.created.title') : t('system.create.title')}
      />
      {loadError ? (
        <ErrorAlert error={loadError} />
      ) : !grantable ? (
        <Skeleton className='h-96 w-full' />
      ) : created ? (
        <section className='grid min-w-0 gap-4 rounded-xl border bg-card p-4 text-card-foreground sm:p-6'>
          <KeySecret
            secret={created.secret}
            details={[
              { label: t('created.name'), value: created.key.name },
              {
                label: t('created.identity'),
                value: t('system.created.identity'),
              },
            ]}
          />
          <div className='flex justify-end gap-2'>
            <Button type='button' onClick={openCreated}>
              {t('created.done')}
            </Button>
          </div>
        </section>
      ) : (
        <CreateForm
          grantable={grantable}
          onCreated={setCreated}
          onCancel={back}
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
  readonly onCreated: (created: CreatedSystemKey) => void;
  readonly onCancel: () => void;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-api-keys');
  const {
    name,
    setName,
    description,
    setDescription,
    ownerId,
    setOwnerId,
    expiry,
    setExpiry,
    grants,
    setGrants,
    objects,
    pickRecords,
    fieldErrors,
    formError,
    failures,
    submitting,
    sources,
    granted,
    searchUsers,
    resolveUser,
    submit,
  } = useSystemKeyForm(t, { grantable, onCreated });

  // After a failed submission, focus the first error from the top of the page.
  useEffect(() => {
    if (!failures) return;
    const fields: [string, string][] = [
      ['name', 'system-key-name'],
      ['expiry', 'system-key-expiry'],
      ['permissions', PERMISSIONS_ID],
    ];
    focusFirst([
      ...(formError ? [FORM_ERROR_ID] : []),
      ...fields.filter(([field]) => fieldErrors[field]).map(([, id]) => id),
    ]);
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- Focus moves once per failed submission, not on every edit.
  }, [failures]);
  return (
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
      <Row
        label={t('create.name')}
        htmlFor='system-key-name'
        required
        error={fieldErrors.name}
      >
        <Input
          id='system-key-name'
          value={name}
          maxLength={100}
          aria-required='true'
          {...invalidProps('system-key-name', fieldErrors.name)}
          placeholder={t('system.create.namePlaceholder')}
          className='max-w-md'
          onChange={(event) => setName(event.target.value)}
        />
      </Row>
      <Row label={t('create.description')} htmlFor='system-key-description'>
        <Textarea
          id='system-key-description'
          value={description}
          maxLength={500}
          rows={2}
          placeholder={t('system.create.descriptionPlaceholder')}
          className='max-w-md'
          onChange={(event) => setDescription(event.target.value)}
        />
      </Row>
      <Row label={t('system.create.owner')}>
        <div className='grid gap-1.5'>
          <KeyOptionPicker
            value={ownerId ?? ''}
            onChange={setOwnerId}
            search={searchUsers}
            resolve={resolveUser}
            label={t('system.create.owner')}
          />
          <p className='text-xs text-muted-foreground'>
            {t('system.create.ownerHint')}
          </p>
        </div>
      </Row>
      <Row
        label={t('create.expiry')}
        error={fieldErrors.expiry}
        errorFor='system-key-expiry'
      >
        <div className='grid gap-1.5'>
          <SegmentedChoices
            id='system-key-expiry'
            invalid={Boolean(fieldErrors.expiry)}
            describedBy={
              fieldErrors.expiry ? errorId('system-key-expiry') : undefined
            }
            label={t('create.expiry')}
            value={expiry}
            choices={[...EXPIRY_DAYS, NEVER]}
            format={(choice) =>
              choice === NEVER
                ? t('create.never')
                : t('create.days', { count: choice })
            }
            onChange={setExpiry}
          />
          <p className='text-xs text-muted-foreground'>
            {t('system.create.expiryHint')}
          </p>
        </div>
      </Row>
      <div className='grid min-w-0 gap-2'>
        <div
          id={PERMISSIONS_ID}
          role='group'
          tabIndex={-1}
          aria-label={t('detail.what')}
          aria-describedby={
            fieldErrors.permissions ? errorId(PERMISSIONS_ID) : undefined
          }
          data-invalid={fieldErrors.permissions ? true : undefined}
          className='min-w-0 rounded-xl outline-none data-invalid:ring-1 data-invalid:ring-destructive focus-visible:ring-3 focus-visible:ring-ring/50 data-invalid:focus-visible:ring-destructive/40'
        >
          <PermissionTable
            value={grants}
            onChange={setGrants}
            ceiling={grantable}
            systemKey
            scopeRecords={(props) => <ScopeRecordPicker {...props} />}
            quick={{ readOnly: true, clear: true }}
            objectExtra={(resource) =>
              sources.has(resource.id) && granted.has(resource.id) ? (
                <RecordPicker
                  business={resource.id}
                  value={objects[resource.id]}
                  onChange={(next) => pickRecords(resource.id, next)}
                />
              ) : undefined
            }
          />
        </div>
        {fieldErrors.permissions ? (
          <p
            id={errorId(PERMISSIONS_ID)}
            role='alert'
            className='text-sm text-destructive'
          >
            {fieldErrors.permissions}
          </p>
        ) : null}
        <p className='text-xs text-muted-foreground'>
          {t('system.create.dataRules')}
        </p>
      </div>
      <KeyCreateActions submitting={submitting} onCancel={onCancel} />
    </form>
  );
}
