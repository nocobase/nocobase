// Create / edit dialog pattern: when a record is created or changed in a short form over the page it came from.
// Uses RouteDialog + FeedbackForm (`values` and `savedValues`: every way out asks "Discard changes?" by itself, so no
// DiscardGuard of your own), Controller + Field + FieldError per field with messages in the reader's language,
// the DatePicker, Textarea, FileUploadField for attachments (uploaded before the save, linked by id when it saves),
// Loading while reading, and a PendingButton submit. The status is not a form field: the status flow changes it.
import {
  ApiClientError,
  useApiClient,
  useService,
  useSubmission,
  useToaster,
} from '@nocobase/app-client';
import { clientFileRepositoryManagerToken } from '@nocobase/app-plugin-file/client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { useTranslation } from '@nocobase/i18n/client';
import { useId, useMemo, useState, type ReactElement } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useLocation, useNavigate, useParams } from 'react-router';
import { DatePicker } from '#components/date-picker';
import {
  FileUploadField,
  type FileRecord,
} from '#extensions/nocobase-file-component-ui/index';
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
import { Textarea } from '#components/ui/textarea';
import { announceDataChange } from '#hooks/use-data-changes';
import { useListData } from '#hooks/use-list-data';
import { formatDateOnly, parseDateOnly } from '#lib/date-only';
import {
  API,
  PROJECT_FILES,
  projectScope,
  uploadsScope,
  type Project,
} from './model.js';

export default function UiReferenceFormDialog(): ReactElement {
  const { t } = useTranslation();
  const { id } = useParams();
  // Editing reads the record and its uploaded files; creating reads nothing.
  const record = useListData<{ data: Project }>(
    `${API}/${encodeURIComponent(id ?? '')}`,
    { active: Boolean(id), scopes: id ? [projectScope(id)] : [] },
  );
  const uploads = useListData<{ data: FileRecord[] }>(
    `${API}/${encodeURIComponent(id ?? '')}/files`,
    { active: Boolean(id), scopes: id ? [uploadsScope(id)] : [] },
  );
  const title = t(id ? 'uiReference.edit' : 'uiReference.create');
  const source = record.error ? record : uploads;
  if (id && source.error)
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
  if (id && !(record.data && uploads.data))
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
      files={id ? (uploads.data?.data ?? []) : []}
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
  files,
}: {
  readonly project?: Project;
  /** The project's uploaded files, as the file components take them. */
  readonly files: readonly FileRecord[];
}): ReactElement {
  const { t } = useTranslation();
  const api = useApiClient();
  const fileManager = useService(clientFileRepositoryManagerToken);
  // Uploads go to the project file collection; the save links them by id.
  const fileRepository = useMemo(
    () => fileManager.repository(PROJECT_FILES),
    [fileManager],
  );
  // An upload in flight or failed blocks the save until it finishes, is retried or removed.
  const [uploading, setUploading] = useState(false);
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
    owner: project?.owner ?? '',
    dueDate: project?.dueDate ?? '',
    amount:
      project?.amount === null || project?.amount === undefined
        ? ''
        : String(project.amount),
    description: project?.description ?? '',
    files,
  }));
  const form = useForm({ defaultValues: saved, shouldFocusError: false });
  const [error, setError] = useState<unknown>();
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
              owner: input.owner.trim() || null,
              dueDate: input.dueDate || null,
              amount: input.amount.trim() ? Number(input.amount) : null,
              description: input.description.trim() || null,
              fileIds: input.files.map((file) => file.id),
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
            disabled={!session || uploading}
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
            <Controller
              control={form.control}
              name='files'
              render={({ field }) => (
                <Field>
                  <FieldLabel htmlFor={`${formId}-files`}>
                    {t('uiReference.uploads')}
                  </FieldLabel>
                  {/* Uploads start at once; removing one here only unlinks it when the form saves. */}
                  <div id={`${formId}-files`}>
                    <FileUploadField
                      repository={fileRepository}
                      value={field.value}
                      onChange={field.onChange}
                      onStatusChange={(status) =>
                        setUploading(status !== 'idle')
                      }
                      onError={() =>
                        toaster.show({
                          type: 'error',
                          title: t('uiReference.uploadFailed'),
                        })
                      }
                      multiple
                      maxFiles={10}
                      maxSize={10 * 1024 * 1024}
                      removeOnDelete={false}
                    />
                  </div>
                  <FieldDescription>
                    {t('uiReference.uploadsLimit')}
                  </FieldDescription>
                </Field>
              )}
            />
          </FieldGroup>
        </fieldset>
      </FeedbackForm>
    </RouteDialog>
  );
}
