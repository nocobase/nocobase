// Relation picker pattern: when a form links its record to another one chosen by searching, such as a task's project.
// Uses Combobox (#components/ui/combobox) searching on the server as the user types (debounced, `filter={null}` so
// the server's matches show as they are), the chosen record kept as { id, name } so its name shows without another
// read, states inside the popup (searching, failed with Retry, no matches, more matches than shown), inside a
// RouteDialog + FeedbackForm with Controller + Field + FieldError, Select, DatePicker, Textarea and a PendingButton.
import {
  ApiClientError,
  useApiClient,
  useSubmission,
  useToaster,
} from '@nocobase/app-client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { useTranslation } from '@nocobase/i18n/client';
import { useEffect, useId, useState, type ReactElement } from 'react';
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
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from '#components/ui/combobox';
import {
  Field,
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
  TASKS_API,
  TASK_STATUSES,
  parseTaskStatus,
  taskScope,
  useProjectFormat,
  type ProjectList,
  type Task,
  type TaskStatus,
} from './model.js';

/** The chosen project as the form keeps it: the id it sends and the name it shows. */
export interface ProjectOption {
  readonly id: string;
  readonly name: string;
}

/** How many matches the popup lists; more matches ask for a narrower search. */
const SHOWN_MATCHES = 20;

/**
 * Chooses one project by searching its name on the server. Give it the form's `{ id, name }` value; it never reads
 * the chosen project again, so the name shows at once when an existing record is edited.
 */
export function ProjectPicker({
  id,
  value,
  onChange,
  onBlur,
  invalid,
  disabled,
}: {
  readonly id: string;
  readonly value: ProjectOption | null;
  readonly onChange: (value: ProjectOption | null) => void;
  readonly onBlur: () => void;
  readonly invalid: boolean;
  readonly disabled?: boolean;
}): ReactElement {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  // Search as typing pauses, not on every keystroke.
  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(text.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [text]);
  // The chosen name in the input is not a search: opening the popup lists every project again.
  const term = search === value?.name ? '' : search;
  const path = term ? `${API}?${new URLSearchParams({ q: term })}` : API;
  // Read only while the popup is open; the list's scope keeps it fresh after a project is created elsewhere.
  const request = useListData<ProjectList>(path, {
    active: open,
    keepPreviousData: true,
  });
  const current = request.path === path ? request.data : undefined;
  const options: ProjectOption[] = (current?.data ?? [])
    .slice(0, SHOWN_MATCHES)
    .map((project) => ({ id: project.id, name: project.name }));
  const searching = open && !current && !request.error;
  return (
    <Combobox<ProjectOption>
      items={options}
      // The server filters; the popup shows its matches as they are.
      filter={null}
      value={value}
      onValueChange={(next) => onChange(next)}
      onInputValueChange={(next) => setText(next)}
      onOpenChange={setOpen}
      itemToStringLabel={(item) => item.name}
      isItemEqualToValue={(item, selected) => item.id === selected.id}
      disabled={disabled}
    >
      <ComboboxInput
        id={id}
        placeholder={t('uiReference.projectSearch')}
        aria-invalid={invalid}
        aria-required='true'
        onBlur={onBlur}
        className='w-full'
        showClear={Boolean(value)}
      />
      <ComboboxContent>
        {request.error ? (
          // A failed search says so in the popup and offers Retry; the form keeps the chosen value.
          <div
            role='alert'
            className='flex flex-col items-start gap-2 p-3 text-sm'
          >
            <p className='text-destructive'>
              {t('uiReference.projectSearchFailed')}
            </p>
            <Button variant='outline' size='sm' onClick={request.reload}>
              {t('uiReference.retry')}
            </Button>
          </div>
        ) : searching ? (
          <Loading
            label={t('uiReference.projectSearching')}
            className='min-h-16'
          />
        ) : (
          <>
            <ComboboxEmpty>{t('uiReference.projectNoMatches')}</ComboboxEmpty>
            <ComboboxList>
              {(item: ProjectOption) => (
                <ComboboxItem key={item.id} value={item}>
                  <span className='min-w-0 break-words'>{item.name}</span>
                </ComboboxItem>
              )}
            </ComboboxList>
            {current && current.meta.total > options.length ? (
              <p className='border-t px-3 py-2 text-xs text-muted-foreground'>
                {t('uiReference.projectMoreMatches', {
                  shown: options.length,
                  total: current.meta.total,
                })}
              </p>
            ) : null}
          </>
        )}
      </ComboboxContent>
    </Combobox>
  );
}

/** The task dialog: create at `/ui-reference-tasks/new`, edit at `/ui-reference-tasks/:taskId/edit`. */
export default function UiReferenceTaskDialog(): ReactElement {
  const { t } = useTranslation();
  const { taskId } = useParams();
  const request = useListData<{ data: Task }>(
    `${TASKS_API}/${encodeURIComponent(taskId ?? '')}`,
    { active: Boolean(taskId), scopes: taskId ? [taskScope(taskId)] : [] },
  );
  const title = t(taskId ? 'uiReference.editTask' : 'uiReference.createTask');
  if (taskId && request.error)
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
                request.error instanceof ApiClientError &&
                  request.error.status === 404
                  ? 'uiReference.taskGone'
                  : 'uiReference.taskFailed',
              )}
            </p>
            <Button variant='outline' onClick={request.reload}>
              {t('uiReference.retry')}
            </Button>
          </AlertDescription>
        </Alert>
      </RouteDialog>
    );
  if (taskId && !request.data)
    return (
      <RouteDialog
        title={title}
        className='sm:max-w-lg'
        footer={<CancelButton />}
      >
        <Loading label={t('uiReference.loading')} className='min-h-24' />
      </RouteDialog>
    );
  return <TaskForm key={taskId ?? 'new'} task={request.data?.data} />;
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

function TaskForm({ task }: { readonly task?: Task }): ReactElement {
  const { t } = useTranslation();
  const format = useProjectFormat();
  const api = useApiClient();
  const toaster = useToaster();
  const navigate = useNavigate();
  const location = useLocation();
  const { session } = useAuthentication();
  const formId = useId();
  const submission = useSubmission({
    scope: `${session?.user.id}:uiReference:task:${task?.id ?? 'new'}`,
  });
  // oxlint-disable-next-line react/hook-use-state -- Keep the initial value for this mount.
  const [saved] = useState<{
    title: string;
    project: ProjectOption | null;
    status: TaskStatus;
    assignee: string;
    dueDate: string;
    notes: string;
  }>(() => ({
    title: task?.title ?? '',
    project:
      task && task.projectName
        ? { id: task.projectId, name: task.projectName }
        : null,
    status: task?.status ?? 'open',
    assignee: task?.assignee ?? '',
    dueDate: task?.dueDate ?? '',
    notes: task?.notes ?? '',
  }));
  const form = useForm({ defaultValues: saved, shouldFocusError: false });
  const [error, setError] = useState<unknown>();
  const statusItems = TASK_STATUSES.map((value) => ({
    value,
    label: format.taskStatus(value),
  }));
  const submit = async () => {
    setError(undefined);
    try {
      const result = await submission.run(
        { ...form.getValues(), id: task?.id },
        async (key, signal, input) => {
          let valid = false;
          await form.handleSubmit(() => {
            valid = true;
          })();
          if (!valid) return;
          return api.request<{ data: Task }>({
            path: input.id
              ? `${TASKS_API}/${encodeURIComponent(input.id)}`
              : TASKS_API,
            method: input.id ? 'PATCH' : 'POST',
            headers: { 'Idempotency-Key': key },
            signal,
            json: {
              title: input.title.trim(),
              projectId: input.project!.id,
              status: input.status,
              assignee: input.assignee.trim() || null,
              dueDate: input.dueDate || null,
              notes: input.notes.trim() || null,
            },
          });
        },
      );
      if (!result) return;
      const scope = taskScope(result.data.id);
      announceDataChange({ scopes: [scope], results: { [scope]: result } });
      toaster.show({
        type: 'success',
        title: t(task ? 'uiReference.saved' : 'uiReference.created', {
          name: result.data.title,
        }),
      });
      // Back to the queue with the saved task selected.
      const search = new URLSearchParams(location.search);
      search.set('task', result.data.id);
      await navigate({ pathname: '..', search: `?${search}` });
    } catch (failure) {
      setError(failure);
    }
  };
  return (
    <RouteDialog
      title={t(task ? 'uiReference.editTask' : 'uiReference.createTask')}
      className='sm:max-w-lg'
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
            {t(task ? 'uiReference.save' : 'uiReference.createAction')}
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
              ? t('uiReference.taskSaveFailed')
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
              name='title'
              rules={{
                validate: (value) =>
                  !value.trim()
                    ? t('uiReference.titleRequired')
                    : value.trim().length > 200
                      ? t('uiReference.tooLong', { max: 200 })
                      : true,
              }}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={`${formId}-title`}>
                    {t('uiReference.taskTitle')}
                    <span aria-hidden='true' className='text-destructive'>
                      *
                    </span>
                  </FieldLabel>
                  <Input
                    {...field}
                    id={`${formId}-title`}
                    aria-required='true'
                    aria-invalid={fieldState.invalid}
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name='project'
              rules={{
                validate: (value) =>
                  value ? true : t('uiReference.projectRequired'),
              }}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={`${formId}-project`}>
                    {t('uiReference.project')}
                    <span aria-hidden='true' className='text-destructive'>
                      *
                    </span>
                  </FieldLabel>
                  <ProjectPicker
                    id={`${formId}-project`}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    invalid={fieldState.invalid}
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
                      const next = parseTaskStatus(value);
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
              name='assignee'
              rules={{
                validate: (value) =>
                  value.trim().length > 100
                    ? t('uiReference.tooLong', { max: 100 })
                    : true,
              }}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={`${formId}-assignee`}>
                    {t('uiReference.assignee')}
                  </FieldLabel>
                  <Input
                    {...field}
                    id={`${formId}-assignee`}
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
              name='notes'
              rules={{
                validate: (value) =>
                  value.trim().length > 2000
                    ? t('uiReference.tooLong', { max: 2000 })
                    : true,
              }}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={`${formId}-notes`}>
                    {t('uiReference.notes')}
                  </FieldLabel>
                  <Textarea
                    {...field}
                    id={`${formId}-notes`}
                    rows={3}
                    aria-invalid={fieldState.invalid}
                  />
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
