// Relation picker pattern: when a form links its record to other records chosen by searching. One field is one
// control: a labelled Combobox (#components/ui/combobox) that searches the server as the user types (debounced,
// `filter={null}` so the server's matches show as they are) and shows the choice in place; for several records the
// chosen ones are chips inside the same control. What may be chosen is the server's filter (no cancelled project; only
// people holding the assignee role), never an extra control, and an empty popup says why it is empty. When nobody can
// be chosen because a role has no members, RequiredRoleSetup above the field links to where roles are assigned. Used
// in the task dialog below: RouteDialog + FeedbackForm, Controller + Field + FieldError, Select, DatePicker, Textarea.
import {
  ApiClientError,
  useApiClient,
  useSubmission,
  useToaster,
} from '@nocobase/app-client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  useEffect,
  useId,
  useMemo,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useLocation, useNavigate, useParams } from 'react-router';
import { DatePicker } from '#components/date-picker';
import { FeedbackForm } from '#components/feedback-form';
import { Loading } from '#components/loading';
import { PendingButton } from '#components/pending-button';
import { RequiredRoleSetup } from '#components/required-role-setup';
import { RouteDialog } from '#components/route-dialog';
import { useRouteOverlay } from '#components/use-route-overlay';
import { Alert, AlertDescription } from '#components/ui/alert';
import { Button } from '#components/ui/button';
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from '#components/ui/combobox';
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
  ASSIGNEE_ROLE,
  TASKS_API,
  TASK_STATUSES,
  parseTaskStatus,
  taskScope,
  useProjectFormat,
  type Task,
  type TaskStatus,
} from './model.js';

/** A chosen record as the form keeps it: the id it sends and the name it shows. */
export interface RecordOption {
  readonly id: string;
  readonly name: string;
}

/** How many matches the popup lists; more matches ask for a narrower search. */
const SHOWN_MATCHES = 20;

/**
 * The options of one picker: the server's matches for the typed text, read only while the popup is open and once
 * typing pauses. `path` answers `{ data: { id, name }[], meta?: { total } }` and takes `q`.
 */
function useRemoteOptions(path: string, query: Record<string, string>) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(text.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [text]);
  const params = new URLSearchParams(query);
  if (search) params.set('q', search);
  const requestPath = params.size ? `${path}?${params}` : path;
  const request = useListData<{
    data: RecordOption[];
    meta?: { total: number };
  }>(requestPath, { active: open, keepPreviousData: true });
  const current = request.path === requestPath ? request.data : undefined;
  const options = (current?.data ?? [])
    .slice(0, SHOWN_MATCHES)
    .map(({ id, name }) => ({ id, name }));
  return {
    options,
    total: current?.meta?.total ?? options.length,
    searching: open && !current && !request.error,
    error: request.error,
    reload: request.reload,
    /** The typed text, so a picker can tell a search from the chosen name shown in its input. */
    text,
    setText,
    setOpen,
  };
}

/** The popup's body: searching, failed with Retry, the matches, or why there are none. */
function PickerPopup({
  remote,
  empty,
}: {
  readonly remote: ReturnType<typeof useRemoteOptions>;
  /** Why nothing can be chosen: say what the server leaves out, or what to do first. */
  readonly empty: ReactNode;
}): ReactElement {
  const { t } = useTranslation();
  if (remote.error)
    return (
      <div role='alert' className='flex flex-col items-start gap-2 p-3 text-sm'>
        <p className='text-destructive'>{t('uiReference.pickerFailed')}</p>
        <Button variant='outline' size='sm' onClick={remote.reload}>
          {t('uiReference.retry')}
        </Button>
      </div>
    );
  if (remote.searching)
    return (
      <Loading label={t('uiReference.pickerSearching')} className='min-h-16' />
    );
  return (
    <>
      <ComboboxEmpty className='px-3 py-2 text-left text-sm'>
        {empty}
      </ComboboxEmpty>
      <ComboboxList>
        {(item: RecordOption) => (
          <ComboboxItem key={item.id} value={item}>
            <span className='min-w-0 break-words'>{item.name}</span>
          </ComboboxItem>
        )}
      </ComboboxList>
      {remote.total > remote.options.length ? (
        <p className='border-t px-3 py-2 text-xs text-muted-foreground'>
          {t('uiReference.pickerMoreMatches', {
            shown: remote.options.length,
            total: remote.total,
          })}
        </p>
      ) : null}
    </>
  );
}

interface SinglePickerProps {
  readonly id: string;
  readonly value: RecordOption | null;
  readonly onChange: (value: RecordOption | null) => void;
  readonly onBlur: () => void;
  readonly invalid: boolean;
  readonly required?: boolean;
}

/** One record, searched on the server; the chosen name stays in the input. */
function SinglePicker({
  id,
  value,
  onChange,
  onBlur,
  invalid,
  required,
  path,
  query = {},
  placeholder,
  empty,
}: SinglePickerProps & {
  readonly path: string;
  readonly query?: Record<string, string>;
  readonly placeholder: string;
  readonly empty: ReactNode;
}): ReactElement {
  const remote = useRemoteOptions(
    path,
    // The chosen name in the input is not a search: the popup lists everything again.
    query,
  );
  return (
    <Combobox<RecordOption>
      items={remote.options}
      filter={null}
      value={value}
      onValueChange={(next) => onChange(next)}
      onInputValueChange={(next) =>
        remote.setText(next === value?.name ? '' : next)
      }
      onOpenChange={remote.setOpen}
      itemToStringLabel={(item) => item.name}
      isItemEqualToValue={(item, selected) => item.id === selected.id}
    >
      <ComboboxInput
        id={id}
        placeholder={placeholder}
        aria-invalid={invalid}
        aria-required={required ? 'true' : undefined}
        onBlur={onBlur}
        className='w-full'
        showClear={Boolean(value)}
      />
      <ComboboxContent>
        <PickerPopup remote={remote} empty={empty} />
      </ComboboxContent>
    </Combobox>
  );
}

/** The task's project: one project that is not cancelled. */
export function ProjectPicker(props: SinglePickerProps): ReactElement {
  const { t } = useTranslation();
  return (
    <SinglePicker
      {...props}
      path={API}
      query={{ selectable: 'true' }}
      placeholder={t('uiReference.projectSearch')}
      empty={t('uiReference.projectNoMatches')}
    />
  );
}

/** The person a task is assigned to: someone holding the assignee role. */
export function AssigneePicker(props: SinglePickerProps): ReactElement {
  const { t } = useTranslation();
  return (
    <SinglePicker
      {...props}
      path={`${TASKS_API}/assignees`}
      placeholder={t('uiReference.assigneeSearch')}
      empty={t('uiReference.assigneeNoMatches')}
    />
  );
}

/** Several projects in one control: the chosen ones are chips before the search text. */
export function ProjectsPicker({
  id,
  value,
  onChange,
  onBlur,
  exclude,
}: {
  readonly id: string;
  readonly value: readonly RecordOption[];
  readonly onChange: (value: RecordOption[]) => void;
  readonly onBlur: () => void;
  /** A project chosen elsewhere in the form, such as the task's own project. */
  readonly exclude?: string;
}): ReactElement {
  const { t } = useTranslation();
  const anchor = useComboboxAnchor();
  const remote = useRemoteOptions(API, { selectable: 'true' });
  const items = useMemo(
    () => remote.options.filter((option) => option.id !== exclude),
    [remote.options, exclude],
  );
  return (
    <Combobox<RecordOption, true>
      multiple
      items={items}
      filter={null}
      value={[...value]}
      onValueChange={(next) => onChange(next)}
      onInputValueChange={(next) => remote.setText(next)}
      onOpenChange={remote.setOpen}
      itemToStringLabel={(item) => item.name}
      isItemEqualToValue={(item, selected) => item.id === selected.id}
    >
      <ComboboxChips ref={anchor} className='w-full'>
        <ComboboxValue>
          {(chosen: RecordOption[]) => (
            <>
              {chosen.map((item) => (
                <ComboboxChip key={item.id} aria-label={item.name}>
                  <span className='max-w-40 truncate' title={item.name}>
                    {item.name}
                  </span>
                </ComboboxChip>
              ))}
              <ComboboxChipsInput
                id={id}
                onBlur={onBlur}
                placeholder={
                  chosen.length ? '' : t('uiReference.projectSearch')
                }
                className='min-w-24 flex-1 bg-transparent outline-none'
              />
            </>
          )}
        </ComboboxValue>
      </ComboboxChips>
      <ComboboxContent anchor={anchor}>
        <PickerPopup
          remote={remote}
          empty={t('uiReference.projectNoMatches')}
        />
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
    project: RecordOption | null;
    relatedProjects: RecordOption[];
    status: TaskStatus;
    assignee: RecordOption | null;
    dueDate: string;
    notes: string;
  }>(() => ({
    title: task?.title ?? '',
    project:
      task && task.projectName
        ? { id: task.projectId, name: task.projectName }
        : null,
    relatedProjects: task?.relatedProjects ?? [],
    status: task?.status ?? 'open',
    assignee:
      task?.assigneeId && task.assignee
        ? { id: task.assigneeId, name: task.assignee }
        : null,
    dueDate: task?.dueDate ?? '',
    notes: task?.notes ?? '',
  }));
  const form = useForm({ defaultValues: saved, shouldFocusError: false });
  const projectId = useWatch({ control: form.control, name: 'project' })?.id;
  // The role the assignee picker offers people from, checked by the setup hint.
  const assigneeRoles = useMemo(
    () => [
      {
        scope: ASSIGNEE_ROLE.scope,
        role: ASSIGNEE_ROLE.key,
        title: t('uiReference.assigneeRole'),
        description: t('uiReference.assigneeRoleHint'),
      },
    ],
    [t],
  );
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
              relatedProjectIds: input.relatedProjects.map(
                (project) => project.id,
              ),
              status: input.status,
              assigneeId: input.assignee?.id ?? null,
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
                    required
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name='relatedProjects'
              render={({ field }) => (
                <Field>
                  <FieldLabel htmlFor={`${formId}-related`}>
                    {t('uiReference.relatedProjects')}
                  </FieldLabel>
                  <ProjectsPicker
                    id={`${formId}-related`}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    exclude={projectId}
                  />
                  <FieldDescription>
                    {t('uiReference.relatedProjectsHint')}
                  </FieldDescription>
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
            {/* Nobody holds the assignee role yet: the hint says so to whoever can assign roles, with the link. */}
            <RequiredRoleSetup roles={assigneeRoles} />
            <Controller
              control={form.control}
              name='assignee'
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={`${formId}-assignee`}>
                    {t('uiReference.assignee')}
                  </FieldLabel>
                  <AssigneePicker
                    id={`${formId}-assignee`}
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
