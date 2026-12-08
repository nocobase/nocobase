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
import { useForm, useWatch } from 'react-hook-form';
import { FeedbackForm } from '#components/feedback-form';
import { RouteDialog } from '#components/route-dialog';
import { useRouteOverlay } from '#components/use-route-overlay';
import { Alert, AlertDescription } from '#components/ui/alert';
import { Button } from '#components/ui/button';
import { Skeleton } from '#components/ui/skeleton';
import { Input } from '#components/ui/input';
import { Label } from '#components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#components/ui/select';
import { announceDataChange } from '#hooks/use-data-changes';
import { useListData } from '#hooks/use-list-data';
import type { SkillProject } from './index.js';
import { projectScope, projectsScope } from './scopes.js';
import {
  PROJECT_STATUSES,
  parseProjectStatus,
  useProjectStatusLabel,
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
  if (!projectId) return <ProjectEditor key='new' />;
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
          <div
            role='status'
            aria-label={t('skillProjects.loading')}
            className='flex flex-col gap-2'
          >
            <Skeleton className='h-4 w-16' />
            <Skeleton className='h-8 w-full' />
          </div>
        )}
      </RouteDialog>
    );
  return (
    <ProjectEditor key={request.data.data.id} project={request.data.data} />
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
}: {
  readonly project?: SkillProject;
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
  // oxlint-disable-next-line react/hook-use-state -- Keep the initial value for this mount.
  const [saved] = useState(() => ({
    name: project?.name ?? '',
    status: project?.status ?? 'planning',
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
  const status = useWatch({ control: form.control, name: 'status' });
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
    const snapshot = {
      name: form.getValues('name'),
      status: form.getValues('status'),
      id: project?.id,
    };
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
          json: { name: input.name.trim(), status: input.status },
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
          <Button
            type='submit'
            form={formId}
            disabled={!session || submission.submitting || gone}
          >
            {t(
              submission.submitting
                ? 'skillProjects.saving'
                : project
                  ? 'skillProjects.save'
                  : 'skillProjects.createAction',
            )}
          </Button>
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
          className='flex flex-col gap-2'
        >
          <Label htmlFor={`${formId}-name`}>
            {t('skillProjects.name')} <span aria-hidden='true'>*</span>
          </Label>
          <Input
            id={`${formId}-name`}
            aria-required='true'
            aria-invalid={Boolean(form.formState.errors.name)}
            aria-describedby={
              form.formState.errors.name ? `${formId}-error` : undefined
            }
            {...form.register('name', {
              validate: (value) =>
                !value.trim()
                  ? t('skillProjects.required')
                  : value.trim().length > 100
                    ? t('skillProjects.tooLong')
                    : true,
            })}
          />
          {form.formState.errors.name ? (
            <p
              id={`${formId}-error`}
              data-feedback-field-error
              className='text-sm text-destructive'
            >
              {form.formState.errors.name.message}
            </p>
          ) : null}
          <Label htmlFor={`${formId}-status`} className='mt-2'>
            {t('skillProjects.status')}
          </Label>
          <Select
            items={statusItems}
            value={status}
            onValueChange={(value) => {
              const next = parseProjectStatus(value);
              if (next) form.setValue('status', next, { shouldDirty: true });
            }}
          >
            <SelectTrigger id={`${formId}-status`} className='w-full'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {statusItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </fieldset>
      </FeedbackForm>
    </RouteDialog>
  );
}
