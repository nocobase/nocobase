// Create / edit dialog pattern: when a record is created or changed in a short form over the page it came from.
// Uses RouteDialog + FeedbackForm (`values` and `savedValues`: every way out asks "Discard changes?" by itself, so no
// DiscardGuard of your own), Controller + Field + FieldError per field with messages in the reader's language,
// Select, the application's DatePicker, Textarea, Loading while reading, and a PendingButton submit.
import {
  ApiClientError,
  useApiClient,
  useSubmission,
  useToaster,
} from '@nocobase/app-client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { useTranslation } from '@nocobase/i18n/client';
import { useId, useState, type ReactElement } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useLocation, useNavigate, useParams } from 'react-router';
import { DatePicker } from '#components/date-picker';
import { FeedbackForm } from '#components/feedback-form';
import { Loading } from '#components/loading';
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
import { Textarea } from '#components/ui/textarea';
import { announceDataChange } from '#hooks/use-data-changes';
import { useListData } from '#hooks/use-list-data';
import { formatDateOnly, parseDateOnly } from '#lib/date-only';
import {
  API,
  PROJECT_STATUSES,
  parseStatus,
  projectScope,
  settingsScope,
  useProjectFormat,
  type Project,
  type ProjectSettings,
  type ProjectStatus,
} from './model.js';

export default function UiReferenceFormDialog(): ReactElement {
  const { t } = useTranslation();
  const { id } = useParams();
  // Editing reads the record; creating reads the settings for the default status.
  const record = useListData<{ data: Project }>(
    `${API}/${encodeURIComponent(id ?? '')}`,
    { active: Boolean(id), scopes: id ? [projectScope(id)] : [] },
  );
  const settings = useListData<{ data: ProjectSettings }>(settingsScope, {
    active: !id,
    scopes: [settingsScope],
  });
  const title = t(id ? 'uiReference.edit' : 'uiReference.create');
  const source = id ? record : settings;
  if (source.error && id)
    return (
      <RouteDialog
        title={title}
        className='sm:max-w-lg'
        footer={<CancelButton />}
      >
        <Alert variant='destructive'>
          <AlertDescription className='flex flex-col items-start gap-2'>
            <p>
              {t(
                source.error instanceof ApiClientError &&
                  source.error.status === 404
                  ? 'uiReference.gone'
                  : 'uiReference.failed',
              )}
            </p>
            <Button variant='outline' onClick={source.reload}>
              {t('uiReference.retry')}
            </Button>
          </AlertDescription>
        </Alert>
      </RouteDialog>
    );
  if (!source.data && !source.error)
    return (
      <RouteDialog
        title={title}
        className='sm:max-w-lg'
        footer={<CancelButton />}
      >
        <Loading label={t('uiReference.loading')} className='min-h-24' />
      </RouteDialog>
    );
  return (
    <ProjectForm
      key={id ?? 'new'}
      project={id ? record.data?.data : undefined}
      // Without settings, a new project starts at planning.
      defaultStatus={
        parseStatus(settings.data?.data?.defaultStatus ?? null) ?? 'planning'
      }
    />
  );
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

function ProjectForm({
  project,
  defaultStatus,
}: {
  readonly project?: Project;
  readonly defaultStatus: ProjectStatus;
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
    scope: `${session?.user.id}:uiReference:${project?.id ?? 'new'}`,
  });
  // What is saved, as the form shows it. Optional text starts as '' so its input stays controlled; it is sent as
  // null when empty. The amount is typed as text and parsed on submit.
  // oxlint-disable-next-line react/hook-use-state -- Keep the initial value for this mount.
  const [saved] = useState(() => ({
    name: project?.name ?? '',
    status: project?.status ?? defaultStatus,
    owner: project?.owner ?? '',
    dueDate: project?.dueDate ?? '',
    amount:
      project?.amount === null || project?.amount === undefined
        ? ''
        : String(project.amount),
    description: project?.description ?? '',
  }));
  const form = useForm({ defaultValues: saved, shouldFocusError: false });
  const [error, setError] = useState<unknown>();
  const statusItems = PROJECT_STATUSES.map((value) => ({
    value,
    label: format.status(value),
  }));
  const submit = async () => {
    setError(undefined);
    try {
      const result = await submission.run(
        { ...form.getValues(), id: project?.id },
        async (key, signal, input) => {
          // Validation runs inside the submission lock, so a second click waits for it.
          let valid = false;
          await form.handleSubmit(() => {
            valid = true;
          })();
          if (!valid) return;
          return api.request<{ data: Project }>({
            path: input.id ? `${API}/${encodeURIComponent(input.id)}` : API,
            method: input.id ? 'PATCH' : 'POST',
            headers: { 'Idempotency-Key': key },
            signal,
            json: {
              name: input.name.trim(),
              status: input.status,
              owner: input.owner.trim() || null,
              dueDate: input.dueDate || null,
              amount: input.amount.trim() ? Number(input.amount) : null,
              description: input.description.trim() || null,
            },
          });
        },
      );
      if (!result) return;
      const scope = projectScope(result.data.id);
      // The open detail and drawer take the response; the list reads again.
      announceDataChange({ scopes: [scope], results: { [scope]: result } });
      toaster.show({
        type: 'success',
        title: t(project ? 'uiReference.saved' : 'uiReference.created', {
          name: result.data.name,
        }),
      });
      await navigate({ pathname: '..', search: location.search });
    } catch (failure) {
      setError(failure);
    }
  };
  return (
    <RouteDialog
      title={t(project ? 'uiReference.edit' : 'uiReference.create')}
      className='sm:max-w-lg'
      // Only a save in flight blocks leaving; an unknown outcome still lets the user discard.
      beforeClose={() => !submission.submitting}
      footer={
        <>
          <CancelButton disabled={submission.submitting} />
          {/* The dialog's one primary button, showing its own busy state while the save runs. */}
          <PendingButton
            type='submit'
            form={formId}
            busy={submission.submitting}
            pendingLabel={t('uiReference.saving')}
            disabled={!session}
          >
            {t(project ? 'uiReference.save' : 'uiReference.createAction')}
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
            <Controller
              control={form.control}
              name='name'
              rules={{
                validate: (value) =>
                  !value.trim()
                    ? t('uiReference.required')
                    : value.trim().length > 100
                      ? t('uiReference.tooLong', { max: 100 })
                      : true,
              }}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={`${formId}-name`}>
                    {t('uiReference.name')}
                    <span aria-hidden='true' className='text-destructive'>
                      *
                    </span>
                  </FieldLabel>
                  <Input
                    {...field}
                    id={`${formId}-name`}
                    aria-required='true'
                    aria-invalid={fieldState.invalid}
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name='status'
              render={({ field }) => (
                <Field>
                  <FieldLabel htmlFor={`${formId}-status`}>
                    {t('uiReference.status')}
                  </FieldLabel>
                  <Select
                    items={statusItems}
                    value={field.value}
                    onValueChange={(value) => {
                      const next = parseStatus(value);
                      if (next) field.onChange(next);
                    }}
                  >
                    <SelectTrigger
                      ref={field.ref}
                      id={`${formId}-status`}
                      onBlur={field.onBlur}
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
            <Controller
              control={form.control}
              name='owner'
              rules={{
                validate: (value) =>
                  value.trim().length > 100
                    ? t('uiReference.tooLong', { max: 100 })
                    : true,
              }}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={`${formId}-owner`}>
                    {t('uiReference.owner')}
                  </FieldLabel>
                  <Input
                    {...field}
                    id={`${formId}-owner`}
                    aria-invalid={fieldState.invalid}
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name='dueDate'
              render={({ field }) => (
                <Field>
                  <FieldLabel htmlFor={`${formId}-due-date`}>
                    {t('uiReference.dueDate')}
                  </FieldLabel>
                  {/* The application's DatePicker; the form keeps 'yyyy-MM-dd' and converts at this boundary. */}
                  <DatePicker
                    id={`${formId}-due-date`}
                    value={parseDateOnly(field.value)}
                    onChange={(date) => field.onChange(formatDateOnly(date))}
                    clearable
                  />
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name='amount'
              rules={{
                validate: (value) =>
                  !value.trim() || /^\d{1,10}(\.\d{1,2})?$/u.test(value.trim())
                    ? true
                    : t('uiReference.amountInvalid'),
              }}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={`${formId}-amount`}>
                    {t('uiReference.amount')}
                  </FieldLabel>
                  <Input
                    {...field}
                    id={`${formId}-amount`}
                    inputMode='decimal'
                    aria-invalid={fieldState.invalid}
                    className='tabular-nums'
                  />
                  <FieldDescription>
                    {t('uiReference.amountHint')}
                  </FieldDescription>
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name='description'
              rules={{
                validate: (value) =>
                  value.trim().length > 2000
                    ? t('uiReference.tooLong', { max: 2000 })
                    : true,
              }}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={`${formId}-description`}>
                    {t('uiReference.descriptionField')}
                  </FieldLabel>
                  <Textarea
                    {...field}
                    id={`${formId}-description`}
                    rows={4}
                    aria-invalid={fieldState.invalid}
                  />
                  <FieldDescription>
                    {field.value.length} / 2000
                  </FieldDescription>
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
          </FieldGroup>
        </fieldset>
      </FeedbackForm>
    </RouteDialog>
  );
}
