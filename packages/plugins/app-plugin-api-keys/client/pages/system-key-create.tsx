import { useTranslation } from '@nocobase/i18n/client';
import { type ReactElement } from 'react';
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
  KeySecret,
  PermissionTable,
  ScopeRecordPicker,
  RecordPicker,
} from '@nocobase/app-plugin-api-keys/client/key-components';

import {
  useSystemKeyCreation,
  useSystemKeyForm,
  Row,
  type CreatedSystemKey,
} from '@nocobase/app-plugin-api-keys/client/page-parts/system-key-create';

const EXPIRY_DAYS = [30, 90, 180, 365] as const;
const NEVER = 'never' as const;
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
    setObjects,
    error,
    submitting,
    sources,
    granted,
    searchUsers,
    submit,
  } = useSystemKeyForm(t, { grantable, onCreated });
  return (
    <form
      noValidate
      className='relative grid min-w-0 gap-6 rounded-xl border bg-card p-4 text-card-foreground sm:p-6'
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <Row label={t('create.name')} htmlFor='system-key-name'>
        <Input
          id='system-key-name'
          value={name}
          maxLength={100}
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
            label={t('system.create.owner')}
          />
          <p className='text-xs text-muted-foreground'>
            {t('system.create.ownerHint')}
          </p>
        </div>
      </Row>
      <Row label={t('create.expiry')}>
        <div className='grid gap-1.5'>
          <div
            role='radiogroup'
            aria-label={t('create.expiry')}
            className='inline-flex w-fit flex-wrap overflow-hidden rounded-lg border'
          >
            {[...EXPIRY_DAYS, NEVER].map((choice: number | typeof NEVER) => {
              const checked = expiry === choice;
              return (
                <button
                  key={choice}
                  type='button'
                  role='radio'
                  aria-checked={checked}
                  onClick={() => setExpiry(choice)}
                  className={`border-l px-3 py-1.5 text-sm first:border-l-0 ${checked ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}
                >
                  {choice === NEVER
                    ? t('create.never')
                    : t('create.days', { count: choice })}
                </button>
              );
            })}
          </div>
          <p className='text-xs text-muted-foreground'>
            {t('system.create.expiryHint')}
          </p>
        </div>
      </Row>
      <div className='grid min-w-0 gap-2'>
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
          {t('system.create.dataRules')}
        </p>
      </div>
      {error ? (
        <p role='alert' className='text-sm text-destructive'>
          {error}
        </p>
      ) : null}
      <KeyCreateActions submitting={submitting} onCancel={onCancel} />
    </form>
  );
}
