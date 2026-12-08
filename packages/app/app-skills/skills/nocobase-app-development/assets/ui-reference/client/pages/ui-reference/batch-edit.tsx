// Batch edit pattern: when people change the same field on several records at once, picked with checkboxes in a list.
// The list (list.tsx) adds a selection column and, while rows are selected, the count and "Edit selected" in
// DataTable's `toolbar`; its link carries the selected ids as `?ids=`, so a reload, a shared link or browser back and
// forward reopen this dialog with the same projects, which it reads by those ids. Uses RouteDialog +
// FeedbackForm (the field to change, then its value: Input or DatePicker), one bulk request, a PendingButton, and a toast
// that says how many changed and how many no longer existed.
import {
  ApiClientError,
  useApiClient,
  useSubmission,
  useToaster,
} from '@nocobase/app-client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { useTranslation } from '@nocobase/i18n/client';
import { useId, useState, type ReactElement } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useLocation, useNavigate } from 'react-router';
import { DatePicker } from '#components/date-picker';
import { FeedbackForm } from '#components/feedback-form';
import { PendingButton } from '#components/pending-button';
import { Loading } from '#components/loading';
import { RouteDialog } from '#components/route-dialog';
import { useRouteOverlay } from '#components/use-route-overlay';
import { Alert, AlertDescription } from '#components/ui/alert';
import { Button } from '#components/ui/button';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '#components/ui/field';
import { Input } from '#components/ui/input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#components/ui/select';
import { announceDataChange } from '#hooks/use-data-changes';
import { useListData } from '#hooks/use-list-data';
import { formatDateOnly, parseDateOnly } from '#lib/date-only';
import { API, projectsScope, type ProjectList } from './model.js';

/** The projects a batch edit changes, as the dialog shows them. */
type BatchSelection = readonly { readonly id: string; readonly name: string }[];

/** The list's own query, without the dialog's `ids`: where closing and saving return. */
function withoutIds(search: string): string {
  const params = new URLSearchParams(search);
  params.delete('ids');
  return params.size ? `?${params}` : '';
}

/** The fields a batch edit may set. Status is not one: each project moves through its own status flow. */
type BatchField = 'owner' | 'dueDate';

export default function UiReferenceBatchDialog(): ReactElement {
  const { t } = useTranslation();
  const location = useLocation();
  const ids = new URLSearchParams(location.search).get('ids') ?? '';
  // The selection lives in the URL: read those projects, so a reload edits the same ones.
  const request = useListData<ProjectList>(
    `${API}?${new URLSearchParams({ ids })}`,
    { active: Boolean(ids) },
  );
  const selected: BatchSelection =
    request.data?.data.map(({ id, name }) => ({ id, name })) ?? [];
  if (ids && !request.data && !request.error)
    return (
      <RouteDialog
        title={t('uiReference.batchTitle')}
        className='sm:max-w-md'
        closeTo={{ pathname: '..', search: withoutIds(location.search) }}
        footer={<CancelButton />}
      >
        <Loading label={t('uiReference.loading')} className='min-h-24' />
      </RouteDialog>
    );
  if (!selected.length)
    // No ids, or none of them exists any more: there is nothing to edit.
    return (
      <RouteDialog
        title={t('uiReference.batchTitle')}
        className='sm:max-w-md'
        closeTo={{ pathname: '..', search: withoutIds(location.search) }}
        footer={<CancelButton />}
      >
        <Alert>
          <AlertDescription>{t('uiReference.batchNothing')}</AlertDescription>
        </Alert>
      </RouteDialog>
    );
  return <BatchForm key={ids} selected={selected} />;
}

function CancelButton({ disabled = false }: { readonly disabled?: boolean }) {
  const { t } = useTranslation();
  const { close } = useRouteOverlay();
  return (
    <Button variant='outline' disabled={disabled} onClick={() => void close()}>
      {t('uiReference.cancel')}
    </Button>
  );
}

function BatchForm({
  selected,
}: {
  readonly selected: BatchSelection;
}): ReactElement {
  const { t } = useTranslation();
  const api = useApiClient();
  const toaster = useToaster();
  const navigate = useNavigate();
  const location = useLocation();
  const { session } = useAuthentication();
  const formId = useId();
  const submission = useSubmission({
    scope: `${session?.user.id}:uiReference:batch`,
  });
  // oxlint-disable-next-line react/hook-use-state -- Keep the initial value for this mount.
  const [saved] = useState(() => ({
    field: 'owner' as BatchField,
    owner: '',
    dueDate: '',
  }));
  const form = useForm({ defaultValues: saved, shouldFocusError: false });
  const field = useWatch({ control: form.control, name: 'field' });
  const [error, setError] = useState<unknown>();
  const fieldItems = [
    { value: 'owner', label: t('uiReference.owner') },
    { value: 'dueDate', label: t('uiReference.dueDate') },
  ];
  const submit = async () => {
    setError(undefined);
    try {
      const result = await submission.run(
        { ...form.getValues(), ids: selected.map((project) => project.id) },
        async (key, signal, input) => {
          let valid = false;
          await form.handleSubmit(() => {
            valid = true;
          })();
          if (!valid) return;
          return api.request<{ data: { updated: number; missing: string[] } }>({
            path: `${API}/batch`,
            method: 'POST',
            headers: { 'Idempotency-Key': key },
            signal,
            json: {
              ids: input.ids,
              // One field for all of them: the one chosen above.
              values:
                input.field === 'dueDate'
                  ? { dueDate: input.dueDate || null }
                  : { owner: input.owner.trim() || null },
            },
          });
        },
      );
      if (!result) return;
      // Every open view of these projects reads again; the list's refresh also clears its selection.
      announceDataChange({ scopes: [projectsScope] });
      toaster.show({
        type: result.data.missing.length ? 'warning' : 'success',
        title: t('uiReference.batchDone', { count: result.data.updated }),
        description: result.data.missing.length
          ? t('uiReference.batchMissing', {
              count: result.data.missing.length,
            })
          : undefined,
      });
      await navigate({ pathname: '..', search: withoutIds(location.search) });
    } catch (failure) {
      setError(failure);
    }
  };
  return (
    <RouteDialog
      title={t('uiReference.batchTitle')}
      className='sm:max-w-md'
      closeTo={{ pathname: '..', search: withoutIds(location.search) }}
      beforeClose={() => !submission.submitting}
      footer={
        <>
          <CancelButton disabled={submission.submitting} />
          <PendingButton
            type='submit'
            form={formId}
            busy={submission.submitting}
            pendingLabel={t('uiReference.saving')}
            disabled={!session}
          >
            {t('uiReference.batchApply', { count: selected.length })}
          </PendingButton>
        </>
      }
    >
      <FeedbackForm
        id={formId}
        values={form.getValues}
        savedValues={saved}
        error={error}
        errorContent={
          submission.pending
            ? t('uiReference.saveUncertain')
            : error instanceof ApiClientError && error.status === 400
              ? t('uiReference.saveFailed')
              : undefined
        }
        validationErrors={form.formState.errors}
        submitting={submission.submitting}
        onSubmit={async (event) => {
          event.preventDefault();
          await submit();
        }}
      >
        <fieldset disabled={submission.submitting}>
          <FieldGroup>
            {/* Name what is about to change, so a wrong selection is caught before Apply. */}
            <p className='text-sm text-muted-foreground'>
              {t('uiReference.batchSelected', { count: selected.length })}{' '}
              <span className='break-words text-foreground'>
                {selected
                  .slice(0, 3)
                  .map((project) => project.name)
                  .join(t('uiReference.listSeparator'))}
                {selected.length > 3
                  ? t('uiReference.andMore', { count: selected.length - 3 })
                  : null}
              </span>
            </p>
            <Controller
              control={form.control}
              name='field'
              render={({ field: control }) => (
                <Field>
                  <FieldLabel htmlFor={`${formId}-field`}>
                    {t('uiReference.batchField')}
                  </FieldLabel>
                  <Select
                    items={fieldItems}
                    value={control.value}
                    onValueChange={(value) => {
                      if (value === 'owner' || value === 'dueDate')
                        control.onChange(value);
                    }}
                  >
                    <SelectTrigger
                      ref={control.ref}
                      id={`${formId}-field`}
                      className='w-full'
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {fieldItems.map((item) => (
                          <SelectItem key={item.value} value={item.value}>
                            {item.label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>
              )}
            />
            {field === 'dueDate' ? (
              <Controller
                control={form.control}
                name='dueDate'
                render={({ field: control }) => (
                  <Field>
                    <FieldLabel htmlFor={`${formId}-due-date`}>
                      {t('uiReference.batchNewDueDate')}
                    </FieldLabel>
                    <DatePicker
                      id={`${formId}-due-date`}
                      value={parseDateOnly(control.value)}
                      onChange={(date) =>
                        control.onChange(formatDateOnly(date))
                      }
                      clearable
                    />
                    <FieldDescription>
                      {t('uiReference.batchDueDateHint')}
                    </FieldDescription>
                  </Field>
                )}
              />
            ) : (
              <Controller
                control={form.control}
                name='owner'
                rules={{
                  validate: (value) =>
                    value.trim().length > 100
                      ? t('uiReference.tooLong', { max: 100 })
                      : true,
                }}
                render={({ field: control, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={`${formId}-owner`}>
                      {t('uiReference.batchNewOwner')}
                    </FieldLabel>
                    <Input
                      {...control}
                      id={`${formId}-owner`}
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldDescription>
                      {t('uiReference.batchOwnerHint')}
                    </FieldDescription>
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
            )}
          </FieldGroup>
        </fieldset>
      </FeedbackForm>
    </RouteDialog>
  );
}
