import {
  ApiClientError,
  useApiClient,
  useSubmission,
  useNavigationGuard,
  useToaster,
} from '@nocobase/app-client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { useTranslation } from '@nocobase/i18n/client';
import { useEffect, useId, useRef, useState, type ReactElement } from 'react';
import { Link, useNavigate, useParams, useLocation } from 'react-router';
import { Controller, useForm } from 'react-hook-form';
import { FeedbackForm } from '#components/feedback-form';
import { Loading } from '#components/loading';
import { RouteDialog } from '#components/route-dialog';
import { useRouteOverlay } from '#components/use-route-overlay';
import { Alert, AlertDescription } from '#components/ui/alert';
import { Button } from '#components/ui/button';
import { DatePicker } from '#components/date-picker';
import { PendingButton } from '#components/pending-button';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '#components/ui/field';
import { Input } from '#components/ui/input';
import { Textarea } from '#components/ui/textarea';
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
import type { SkillProject } from './index.js';
import { projectScope, projectsScope } from './scopes.js';
import { formatDateOnly, parseDateOnly } from '#lib/date-only';
import {
  PROJECT_STATUSES,
  parseProjectStatus,
  useProjectStatusLabel,
  type ProjectStatus,
} from './status.js';

export default function SkillProjectEditPage(): ReactElement {
  const { projectId } = useParams();
  const { t } = useTranslation();
  const request = useListData<{ data: SkillProject }>(
    `skillProjects/${encodeURIComponent(projectId ?? '')}`,
    { active: Boolean(projectId) },
  );
  const status =
    request.error instanceof ApiClientError ? request.error.status : undefined;
  useEffect(() => {
    // Views still showing the missing record read again.
    if (status === 404 && projectId)
      announceDataChange({ scopes: [projectScope(projectId)] });
  }, [status, projectId]);
  // A new project starts at the settings' default status; without settings it starts at planning.
  const settings = useListData<{ data: { defaultStatus: string } }>(
    'skillProjects/settings',
    { active: !projectId },
  );
  if (!projectId) {
    if (settings.loading && !settings.data && !settings.error)
      return <EditorLoading />;
    return (
      <ProjectEditor
        key='new'
        defaultStatus={
          parseProjectStatus(settings.data?.data?.defaultStatus ?? null) ??
          'planning'
        }
      />
    );
  }
  if (request.error || !request.data)
    return (
      <RouteDialog
        title={t('skillProjects.edit')}
        className='sm:max-w-md'
        footer={<CancelButton />}
      >
        {request.error ? (
          <Alert variant='destructive'>
            <AlertDescription className='flex flex-col items-start gap-2'>
              <p>
                {t(
                  status === 404
                    ? 'skillProjects.gone'
                    : status === 401
                      ? 'skillProjects.expired'
                      : status === 403
                        ? 'skillProjects.denied'
                        : 'skillProjects.failed',
                )}
              </p>
              {status === 401 ? (
                <Link to='/login'>{t('skillProjects.signIn')}</Link>
              ) : [403, 404].includes(status ?? 0) ? null : (
                <Button onClick={request.reload}>
                  {t('skillProjects.retry')}
                </Button>
              )}
            </AlertDescription>
          </Alert>
        ) : (
          <Loading label={t('skillProjects.loading')} className='min-h-24' />
        )}
      </RouteDialog>
    );
  return (
    <ProjectEditor key={request.data.data.id} project={request.data.data} />
  );
}

/** The dialog while what the form starts from is read. */
function EditorLoading(): ReactElement {
  const { t } = useTranslation();
  return (
    <RouteDialog
      title={t('skillProjects.create')}
      className='sm:max-w-md'
      footer={<CancelButton />}
    >
      <Loading label={t('skillProjects.loading')} className='min-h-24' />
    </RouteDialog>
  );
}

function CancelButton({
  disabled = false,
}: {
  readonly disabled?: boolean;
}): ReactElement {
  const { t } = useTranslation();
  const { close } = useRouteOverlay();
  return (
    <Button variant='outline' disabled={disabled} onClick={() => void close()}>
      {t('skillProjects.cancel')}
    </Button>
  );
}

function ProjectEditor({
  project,
  defaultStatus = 'planning',
}: {
  readonly project?: SkillProject;
  readonly defaultStatus?: ProjectStatus;
}): ReactElement {
  const { t } = useTranslation();
  const api = useApiClient();
  const { session } = useAuthentication();
  const formId = useId();
  const submission = useSubmission({
    scope: `${session?.user.id}:skillProjects:${project?.id ?? 'new'}`,
  });
  // What is saved, as the form shows it: the record, or the blank values of a new project. A form that restores a
  // draft starts from it (`defaultValues: draft ?? saved`) and keeps this as `savedValues`, so leaving with the draft
  // still asks (mobile.md M7.4).
  // Optional text starts as '' rather than null, so its input stays controlled; it is sent as null when empty.
  // oxlint-disable-next-line react/hook-use-state -- Keep the initial value for this mount.
  const [saved] = useState(() => ({
    name: project?.name ?? '',
    status: project?.status ?? defaultStatus,
    dueDate: project?.dueDate ?? '',
    description: project?.description ?? '',
  }));
  const statusLabel = useProjectStatusLabel();
  const statusItems = PROJECT_STATUSES.map((value) => ({
    value,
    label: statusLabel(value),
  }));
  const form = useForm({
    defaultValues: saved,
    shouldFocusError: false,
  });
  const navigate = useNavigate();
  const location = useLocation();
  const toaster = useToaster();
  const [error, setError] = useState<unknown>();
  const [gone, setGone] = useState(false);
  const busyRef = useRef(false);
  const [attempted, setAttempted] = useState(false);
  const restoringInput = submission.pending && !attempted;
  const [confirmedMissing, setConfirmedMissing] = useState<
    'committed' | 'not-committed'
  >();
  // Set once saved or once the record is gone, so the guard below lets the dialog close.
  const savedRef = useRef(false);
  // No way out only while a save is in flight. An unknown outcome (`submission.pending`, after a lost response or a
  // 5xx) is not a lock: the FeedbackForm's `values` still make every way out ask, and discarding leaves. The operation
  // key stays in session storage, so reopening the form offers the same retry (`restoringInput`).
  useNavigationGuard(
    () => savedRef.current || !(busyRef.current || submission.submitting),
  );
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (busyRef.current || submission.pending) event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [submission.pending]);
  const submit = async () => {
    if (!session || busyRef.current) return;
    busyRef.current = true;
    const recovering = submission.pending;
    const snapshot = { ...form.getValues(), id: project?.id };
    let saved: { data: SkillProject } | undefined;
    const changedScope = project ? projectScope(project.id) : projectsScope;
    try {
      saved = await submission.run(snapshot, async (key, signal, input) => {
        setError(undefined);
        let valid = false;
        await form.handleSubmit(() => {
          valid = true;
        })();
        if (!valid) return;
        setAttempted(true);
        return api.request<{ data: SkillProject }>({
          path: input.id
            ? `skillProjects/${encodeURIComponent(input.id)}`
            : 'skillProjects',
          method: input.id ? 'PATCH' : 'POST',
          headers: { 'Idempotency-Key': key },
          signal,
          json: {
            name: input.name.trim(),
            status: input.status,
            dueDate: input.dueDate || null,
            description: input.description.trim() || null,
          },
        });
      });
    } catch (failure) {
      setError(failure);
      if (failure instanceof ApiClientError && failure.status === 404) {
        // Only these application-specific responses attest to a committed
        // receipt. An ordinary 404 during recovery proves no prior outcome.
        const outcome =
          failure.reason === 'PROJECT_UPDATE_NOT_APPLIED'
            ? 'not-committed'
            : failure.reason === 'PROJECT_UPDATE_COMMITTED_RECORD_MISSING'
              ? 'committed'
              : undefined;
        if (outcome) {
          submission.acknowledgeOutcome(outcome);
          setConfirmedMissing(outcome);
        }
        if (outcome || !recovering) {
          setGone(true);
          savedRef.current = true;
          form.reset(form.getValues());
        }
        announceDataChange({ scopes: [changedScope] });
      } else if (
        recovering ||
        !(failure instanceof ApiClientError) ||
        failure.status >= 500
      ) {
        // The outcome is unknown: affected views read the server to show what
        // actually happened, while this form keeps the original operation.
        announceDataChange({ scopes: [changedScope] });
      }
    } finally {
      busyRef.current = false;
    }
    if (saved) {
      busyRef.current = false;
      savedRef.current = true;
      const scope = projectScope(saved.data.id);
      announceDataChange({ scopes: [scope], results: { [scope]: saved } });
      toaster.show({
        type: 'success',
        title: t(project ? 'skillProjects.saved' : 'skillProjects.created', {
          name: saved.data.name,
        }),
      });
      await navigate({ pathname: '..', search: location.search });
    }
  };
  return (
    <RouteDialog
      title={t(project ? 'skillProjects.edit' : 'skillProjects.create')}
      className='sm:max-w-md'
      // Every way out asks "Discard changes?" while the form's values differ from the saved ones (the FeedbackForm's
      // `values` and `savedValues` below): ×, Esc, the backdrop, Cancel and browser back. The save's own navigation,
      // from the FeedbackForm's onSubmit, leaves without asking.
      beforeClose={() => !busyRef.current && !submission.submitting}
      footer={
        <>
          <CancelButton disabled={submission.submitting} />
          {/* The dialog's one primary button; it shows its own busy state while the save runs. */}
          <PendingButton
            type='submit'
            form={formId}
            busy={submission.submitting}
            pendingLabel={t('skillProjects.saving')}
            disabled={!session || gone}
          >
            {t(project ? 'skillProjects.save' : 'skillProjects.createAction')}
          </PendingButton>
        </>
      }
    >
      {restoringInput && !error ? (
        <Alert>
          <AlertDescription>{t('skillProjects.restoreInput')}</AlertDescription>
        </Alert>
      ) : null}
      <FeedbackForm
        id={formId}
        values={form.getValues}
        savedValues={saved}
        error={error}
        errorContent={
          confirmedMissing
            ? t(
                confirmedMissing === 'committed'
                  ? 'skillProjects.committedGone'
                  : 'skillProjects.notAppliedGone',
              )
            : gone
              ? t('skillProjects.gone')
              : restoringInput
                ? t('skillProjects.restoreInput')
                : submission.pending
                  ? t('skillProjects.uncertain')
                  : undefined
        }
        validationErrors={form.formState.errors}
        submitting={submission.submitting}
        onSubmit={async (event) => {
          event.preventDefault();
          await submit();
        }}
      >
        <fieldset
          disabled={
            submission.submitting ||
            (submission.pending && !restoringInput) ||
            gone
          }
        >
          {/* Every field: Controller, Field, FieldLabel tied to the control's id, then FieldError (form.md). */}
          <FieldGroup>
            <Controller
              control={form.control}
              name='name'
              rules={{
                validate: (value) =>
                  !value.trim()
                    ? t('skillProjects.required')
                    : value.trim().length > 100
                      ? t('skillProjects.tooLong')
                      : true,
              }}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={`${formId}-name`}>
                    {t('skillProjects.name')}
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
                    {t('skillProjects.status')}
                  </FieldLabel>
                  <Select
                    items={statusItems}
                    value={field.value}
                    onValueChange={(value) => {
                      const next = parseProjectStatus(value);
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
              name='dueDate'
              render={({ field }) => (
                <Field>
                  <FieldLabel htmlFor={`${formId}-due-date`}>
                    {t('skillProjects.dueDate')}
                  </FieldLabel>
                  {/* The application's own DatePicker; the form keeps 'yyyy-MM-dd' and converts at this boundary. */}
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
              name='description'
              rules={{
                validate: (value) =>
                  value.trim().length > 2000
                    ? t('skillProjects.descriptionTooLong')
                    : true,
              }}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={`${formId}-description`}>
                    {t('skillProjects.descriptionField')}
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
