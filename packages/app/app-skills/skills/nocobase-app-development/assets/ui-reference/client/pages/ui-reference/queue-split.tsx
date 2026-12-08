// Queue + detail split pattern: when people work through records one after another, reading and acting on each
// without leaving the queue, such as tasks to start, unblock or complete.
// Uses PageContainer + PageHeader (one primary: Create task), a narrow DataTable as the queue (URL search and status
// filter, Clear filters, paging, phone cards) beside a Card with the selected record (StatusBadge, FieldList, LongText)
// and its actions (one primary next step, the others outline, each a PendingButton). The selection is `?task=` in the
// URL, so a reload or a shared link reopens it; below `lg` the queue and the detail take turns on the screen.
import {
  ApiClientError,
  listStateShowsData,
  resolveListState,
  useApiClient,
  useSubmission,
  useToaster,
} from '@nocobase/app-client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { useTranslation } from '@nocobase/i18n/client';
import type { ColumnDef } from '@tanstack/react-table';
import { ArrowLeftIcon, ListChecksIcon, SearchIcon } from 'lucide-react';
import { cn } from 'cn';
import { useMemo, useState, type ReactElement } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { DataTable, DataTableFilter } from '#components/data-table';
import { Loading } from '#components/loading';
import { LongText } from '#components/long-text';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { PendingButton } from '#components/pending-button';
import { RecordLink } from '#components/record-link';
import { Alert, AlertDescription } from '#components/ui/alert';
import { Button } from '#components/ui/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '#components/ui/card';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '#components/ui/empty';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '#components/ui/input-group';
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
import { useListLocation } from '#hooks/use-list-location';
import { useTableUrlState } from '#hooks/use-table-url-state';
import { useUrlSearch } from '#hooks/use-url-search';
import { FieldList } from './fields.js';
import {
  TASKS_API,
  TASK_STATUSES,
  parseTaskStatus,
  taskScope,
  tasksScope,
  useProjectFormat,
  type Task,
  type TaskList,
  type TaskStatus,
} from './model.js';
import { TaskStatusBadge } from './status-badge.js';

/** The next steps from each status: the first is the primary action, the rest are outline. */
const NEXT_STEPS: Record<
  TaskStatus,
  readonly { status: TaskStatus; label: string }[]
> = {
  open: [
    { status: 'inProgress', label: 'uiReference.startTask' },
    { status: 'blocked', label: 'uiReference.blockTask' },
  ],
  inProgress: [
    { status: 'done', label: 'uiReference.completeTask' },
    { status: 'blocked', label: 'uiReference.blockTask' },
  ],
  blocked: [{ status: 'inProgress', label: 'uiReference.resumeTask' }],
  // A finished task has no next step to push; reopening it is the exception, so it stays outline.
  done: [],
};

export default function UiReferenceQueuePage(): ReactElement {
  const { t } = useTranslation();
  const format = useProjectFormat();
  const { active, params } = useListLocation();
  const location = useLocation();
  const searchBox = useUrlSearch({ resetParams: ['page'] });
  const q = params.get('q')?.trim() ?? '';
  const statusFilter = parseTaskStatus(params.get('status'));
  const selectedId = params.get('task');
  const query = new URLSearchParams();
  if (q) query.set('q', q);
  if (statusFilter) query.set('status', statusFilter);
  const requestPath = query.size ? `${TASKS_API}?${query}` : TASKS_API;
  const request = useListData<TaskList>(requestPath, {
    active,
    keepPreviousData: true,
    scopes: [tasksScope],
  });
  const current = request.path === requestPath ? request.data : undefined;
  const tableState = useTableUrlState({
    active,
    revision: request.revision,
    sortColumns: [],
    rowCount:
      current && !request.loading && !request.error
        ? current.data.length
        : undefined,
  });
  const filtered = Boolean(q || statusFilter);
  const listState = resolveListState(
    {
      data: current,
      error: tableState.error ?? request.error,
      isPending: request.loading && !current,
    },
    current?.data.length ?? 0,
    filtered,
  );
  const rows = listStateShowsData(listState) ? current?.data : undefined;
  /** The current URL with another task selected; the queue's search, filter and page stay. */
  const selectLink = (id: string | null) => {
    const next = new URLSearchParams(location.search);
    if (id) next.set('task', id);
    else next.delete('task');
    return { search: next.size ? `?${next}` : '' };
  };
  const statusItems = [
    { value: 'all', label: t('uiReference.filterAllStatuses') },
    ...TASK_STATUSES.map((value) => ({
      value,
      label: format.taskStatus(value),
    })),
  ];
  const columns = useMemo<ColumnDef<Task>[]>(
    () => [
      {
        accessorKey: 'title',
        header: t('uiReference.taskTitle'),
        enableHiding: false,
        // The title selects the task; its project is the second line, both cut to the column's width.
        cell: ({ row }) => (
          <div className='flex max-w-60 min-w-0 flex-col gap-0.5'>
            <RecordLink
              to={selectLink(row.original.id)}
              aria-current={row.original.id === selectedId ? 'true' : undefined}
              className='truncate aria-[current=true]:text-primary'
              title={row.original.title}
            >
              {row.original.title}
            </RecordLink>
            <span
              className='truncate text-xs text-muted-foreground'
              title={row.original.projectName ?? undefined}
            >
              {row.original.projectName ?? '—'}
            </span>
          </div>
        ),
      },
      {
        accessorKey: 'status',
        header: t('uiReference.status'),
        cell: ({ row }) => <TaskStatusBadge status={row.original.status} />,
      },
    ],
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- selectLink reads location.search, listed here.
    [t, location.search, selectedId],
  );
  const queue = (
    <DataTable
      {...tableState}
      columns={columns}
      data={rows ?? []}
      getRowId={(row) => row.id}
      showSelectedCount={false}
      listState={listState}
      loading={active && request.loading}
      loadingIdentity={requestPath}
      onRetry={request.reload}
      emptyMessage={t('uiReference.tasksEmpty')}
      search={
        <InputGroup className='min-w-0 flex-1'>
          <InputGroupAddon>
            <SearchIcon aria-hidden='true' />
          </InputGroupAddon>
          <InputGroupInput
            type='search'
            aria-label={t('uiReference.taskSearch')}
            placeholder={t('uiReference.taskSearch')}
            {...searchBox.inputProps}
          />
        </InputGroup>
      }
      filters={
        <DataTableFilter label={t('uiReference.status')}>
          <Select
            items={statusItems}
            value={statusFilter ?? 'all'}
            onValueChange={(value) =>
              searchBox.updateParams((next) => {
                if (parseTaskStatus(value)) next.set('status', value!);
                else next.delete('status');
                next.delete('page');
              })
            }
          >
            <SelectTrigger
              className='w-36'
              aria-label={t('uiReference.status')}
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
        </DataTableFilter>
      }
      filterCount={statusFilter ? 1 : 0}
      getColumnLabel={(column) =>
        t(
          column.id === 'title'
            ? 'uiReference.taskTitle'
            : 'uiReference.status',
        )
      }
      filtered={filtered}
      onClearFilters={() => searchBox.clear((next) => next.delete('status'))}
      renderCard={(row) => (
        <div className='flex flex-col gap-2 rounded-lg border p-4'>
          <div className='flex flex-wrap items-center gap-2'>
            <RecordLink
              to={selectLink(row.original.id)}
              className='min-w-0 break-words'
            >
              {row.original.title}
            </RecordLink>
            <TaskStatusBadge status={row.original.status} size='sm' />
          </div>
          <p className='text-sm break-words text-muted-foreground'>
            {row.original.projectName ?? '—'}
          </p>
        </div>
      )}
    />
  );
  return (
    <PageContainer>
      <PageHeader
        title={t('uiReference.tasksTitle')}
        description={t('uiReference.tasksDescription')}
        actions={
          <Button
            render={<Link to={{ pathname: 'new', search: location.search }} />}
            nativeButton={false}
          >
            {t('uiReference.createTask')}
          </Button>
        }
      />
      {/* Side by side from lg. Narrower, the two take turns: the queue, or the selected task with a way back. */}
      <div className='grid items-start gap-6 lg:grid-cols-[minmax(20rem,26rem)_minmax(0,1fr)]'>
        <div className={cn('min-w-0', selectedId && 'max-lg:hidden')}>
          {queue}
        </div>
        <div
          className={cn(
            'flex min-w-0 flex-col gap-4',
            !selectedId && 'max-lg:hidden',
          )}
        >
          {selectedId ? (
            <>
              <Button
                variant='ghost'
                className='self-start lg:hidden'
                render={<Link to={selectLink(null)} />}
                nativeButton={false}
              >
                <ArrowLeftIcon aria-hidden='true' />
                {t('uiReference.backToQueue')}
              </Button>
              <TaskDetail id={selectedId} />
            </>
          ) : (
            <NoTaskSelected />
          )}
        </div>
      </div>
      <Outlet />
    </PageContainer>
  );
}

function NoTaskSelected(): ReactElement {
  const { t } = useTranslation();
  return (
    <Card>
      <CardContent>
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant='icon'>
              <ListChecksIcon />
            </EmptyMedia>
            <EmptyTitle>{t('uiReference.noTaskSelected')}</EmptyTitle>
            <EmptyDescription>
              {t('uiReference.noTaskSelectedHint')}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      </CardContent>
    </Card>
  );
}

/** The selected task and what can be done with it next. */
function TaskDetail({ id }: { readonly id: string }): ReactElement {
  const { t } = useTranslation();
  const format = useProjectFormat();
  const location = useLocation();
  const request = useListData<{ data: Task }>(
    `${TASKS_API}/${encodeURIComponent(id)}`,
    { scopes: [taskScope(id)] },
  );
  const task = request.error ? undefined : request.data?.data;
  const status =
    request.error instanceof ApiClientError ? request.error.status : undefined;
  if (request.error)
    return (
      <Alert variant='destructive'>
        <AlertDescription className='flex flex-col items-start gap-2'>
          <p>
            {t(
              status === 404
                ? 'uiReference.taskGone'
                : 'uiReference.taskFailed',
            )}
          </p>
          {status === 404 ? null : (
            <Button variant='outline' onClick={request.reload}>
              {t('uiReference.retry')}
            </Button>
          )}
        </AlertDescription>
      </Alert>
    );
  if (!task)
    return (
      <Card>
        <CardContent>
          <Loading label={t('uiReference.loading')} className='min-h-24' />
        </CardContent>
      </Card>
    );
  return (
    <Card>
      <CardHeader>
        <CardTitle className='break-words'>{task.title}</CardTitle>
        <CardDescription className='flex flex-wrap items-center gap-2'>
          <TaskStatusBadge status={task.status} size='sm' />
          {task.projectName ? (
            <RecordLink
              to={`/ui-reference/${encodeURIComponent(task.projectId)}`}
              className='min-w-0 break-words'
            >
              {task.projectName}
            </RecordLink>
          ) : null}
        </CardDescription>
        <CardAction>
          <Button
            variant='outline'
            size='sm'
            render={
              <Link
                to={{
                  pathname: `${encodeURIComponent(task.id)}/edit`,
                  search: location.search,
                }}
              />
            }
            nativeButton={false}
          >
            {t('uiReference.editAction')}
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <FieldList
          items={[
            { label: t('uiReference.assignee'), value: task.assignee },
            {
              label: t('uiReference.relatedProjects'),
              value: task.relatedProjects.length ? (
                <ul className='flex flex-col gap-1'>
                  {task.relatedProjects.map((project) => (
                    <li key={project.id} className='min-w-0 break-words'>
                      <RecordLink
                        to={`/ui-reference/${encodeURIComponent(project.id)}`}
                      >
                        {project.name}
                      </RecordLink>
                    </li>
                  ))}
                </ul>
              ) : null,
            },
            {
              label: t('uiReference.dueDate'),
              value: task.dueDate ? format.date(task.dueDate) : null,
            },
            {
              label: t('uiReference.notes'),
              value: task.notes ? (
                <LongText lines={4}>{task.notes}</LongText>
              ) : null,
              wide: true,
            },
          ]}
        />
      </CardContent>
      <CardFooter className='flex flex-wrap justify-end gap-2'>
        <TaskActions task={task} />
      </CardFooter>
    </Card>
  );
}

function TaskActions({ task }: { readonly task: Task }): ReactElement {
  const { t } = useTranslation();
  const format = useProjectFormat();
  const api = useApiClient();
  const toaster = useToaster();
  const { session } = useAuthentication();
  const submission = useSubmission({
    scope: `${session?.user.id}:uiReference:task-status:${task.id}`,
  });
  // Which button was clicked, so only it shows the busy state.
  const [target, setTarget] = useState<TaskStatus>();
  const move = async (status: TaskStatus) => {
    setTarget(status);
    try {
      const result = await submission.run(
        { id: task.id, status },
        (key, signal, input) =>
          api.request<{ data: Task }>({
            path: `${TASKS_API}/${encodeURIComponent(input.id)}/status`,
            method: 'POST',
            headers: { 'Idempotency-Key': key },
            signal,
            json: { status: input.status },
          }),
      );
      const scope = taskScope(task.id);
      // The detail takes the response; the queue reads again.
      announceDataChange({ scopes: [scope], results: { [scope]: result } });
      toaster.show({
        type: 'success',
        title: t('uiReference.taskMoved', {
          name: task.title,
          status: format.taskStatus(status),
        }),
      });
    } catch {
      toaster.show({ type: 'error', title: t('uiReference.taskMoveFailed') });
    }
  };
  const steps =
    task.status === 'done'
      ? [{ status: 'open' as const, label: 'uiReference.reopenTask' }]
      : NEXT_STEPS[task.status];
  return (
    <>
      {/* Outline steps first, the one primary step last, at the right (at most one primary per view). */}
      {steps
        .map((step, index) => ({
          ...step,
          primary: index === 0 && task.status !== 'done',
        }))
        .reverse()
        .map((step) => (
          <PendingButton
            key={step.status}
            variant={step.primary ? 'default' : 'outline'}
            busy={submission.submitting && target === step.status}
            disabled={submission.submitting || !session}
            pendingLabel={t('uiReference.saving')}
            onClick={() => void move(step.status)}
          >
            {t(step.label)}
          </PendingButton>
        ))}
    </>
  );
}
