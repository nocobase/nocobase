// Batch edit pattern: when people change the same field on several records at once, picked with checkboxes in a list.
// The list (list.tsx) adds a selection column and, while rows are selected, the count and "Edit selected" in
// DataTable's `toolbar`; it hands the selected rows to this RouteDialog through the Outlet context. Uses RouteDialog +
// FeedbackForm (the field to change, then its value: Select or Input), one bulk request, a PendingButton, and a toast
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
import { useLocation, useNavigate, useOutletContext } from 'react-router';
import { FeedbackForm } from '#components/feedback-form';
import { PendingButton } from '#components/pending-button';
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
import {
  API,
  PROJECT_STATUSES,
  parseStatus,
  projectsScope,
  useProjectFormat,
  type ProjectStatus,
} from './model.js';

/** What the list hands to this dialog through `<Outlet context>`. */
export interface BatchSelection {
  readonly selected: readonly { readonly id: string; readonly name: string }[];
}

type BatchField = 'status' | 'owner';

export default function UiReferenceBatchDialog(): ReactElement {
  const { t } = useTranslation();
  const context = useOutletContext<BatchSelection | undefined>();
  // The selection as it was when the dialog opened; a list refresh behind it does not change what is edited.
  // oxlint-disable-next-line react/hook-use-state -- Keep the initial value for this mount.
  const [selected] = useState(() => context?.selected ?? []);
  if (!selected.length)
    // Opened from a link or after a reload: the selection lived in the list, so there is nothing to edit.
    return (
      <RouteDialog
        title={t('uiReference.batchTitle')}
        className='sm:max-w-md'
        footer={<CancelButton />}
      >
        <Alert>
          <AlertDescription>{t('uiReference.batchNothing')}</AlertDescription>
        </Alert>
      </RouteDialog>
    );
  return <BatchForm selected={selected} />;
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
  readonly selected: BatchSelection['selected'];
}): ReactElement {
  const { t } = useTranslation();
  const format = useProjectFormat();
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
    field: 'status' as BatchField,
    status: 'active' as ProjectStatus,
    owner: '',
  }));
  const form = useForm({ defaultValues: saved, shouldFocusError: false });
  const field = useWatch({ control: form.control, name: 'field' });
  const [error, setError] = useState<unknown>();
  const fieldItems = [
    { value: 'status', label: t('uiReference.status') },
    { value: 'owner', label: t('uiReference.owner') },
  ];
  const statusItems = PROJECT_STATUSES.map((value) => ({
    value,
    label: format.status(value),
  }));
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
                input.field === 'status'
                  ? { status: input.status }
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
      await navigate({ pathname: '..', search: location.search });
    } catch (failure) {
      setError(failure);
    }
  };
  return (
    <RouteDialog
      title={t('uiReference.batchTitle')}
      className='sm:max-w-md'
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
                      if (value === 'status' || value === 'owner')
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
            {field === 'status' ? (
              <Controller
                control={form.control}
                name='status'
                render={({ field: control }) => (
                  <Field>
                    <FieldLabel htmlFor={`${formId}-status`}>
                      {t('uiReference.batchNewStatus')}
                    </FieldLabel>
                    <Select
                      items={statusItems}
                      value={control.value}
                      onValueChange={(value) => {
                        const next = parseStatus(value);
                        if (next) control.onChange(next);
                      }}
                    >
                      <SelectTrigger
                        ref={control.ref}
                        id={`${formId}-status`}
                        className='w-full'
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {statusItems.map((item) => (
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
