// Overview (dashboard) pattern: when people need to see where things stand at a glance before they act.
// Uses PageContainer + PageHeader, metric Cards (label above a large value, two per row on a phone), charts in titled
// Cards through #components/ui/chart (ChartContainer, a recharts BarChart, theme chart tokens, translated labels), a
// short DataTable in a Card with "View all" whose names open the record in a RouteDrawer over this page, StatusBadge,
// Skeleton shaped like the cards while loading, an error with Retry, and Empty inside a card that has no data yet.
import { useTranslation } from '@nocobase/i18n/client';
import type { ColumnDef } from '@tanstack/react-table';
import { FolderKanbanIcon } from 'lucide-react';
import { useMemo, useState, type ReactElement } from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { Link, Outlet } from 'react-router';
import { DataTable } from '#components/data-table';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { RecordLink } from '#components/record-link';
import { StatusBadge } from '#components/status-badge';
import { Alert, AlertDescription } from '#components/ui/alert';
import { Button } from '#components/ui/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '#components/ui/card';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '#components/ui/chart';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '#components/ui/empty';
import { Skeleton } from '#components/ui/skeleton';
import { useListData } from '#hooks/use-list-data';
import { formatDateOnly } from '#lib/date-only';
import {
  PROJECT_STATUSES,
  TASK_STATUSES,
  overviewScope,
  projectsScope,
  tasksScope,
  useProjectFormat,
  type Project,
  type ProjectOverview,
} from './model.js';
import { ProjectStatusBadge } from './status-badge.js';

export default function UiReferenceDashboardPage(): ReactElement {
  const { t } = useTranslation();
  // Any project or task write changes the numbers, so the overview reads again after either.
  const request = useListData<{ data: ProjectOverview }>(overviewScope, {
    scopes: [projectsScope, tasksScope],
  });
  const overview = request.error ? undefined : request.data?.data;
  return (
    <PageContainer>
      <PageHeader
        title={t('uiReference.overviewTitle')}
        description={t('uiReference.overviewDescription')}
      />
      {request.error ? (
        <Alert variant='destructive'>
          <AlertDescription className='flex flex-col items-start gap-2'>
            <p>{t('uiReference.overviewFailed')}</p>
            <Button variant='outline' onClick={request.reload}>
              {t('uiReference.retry')}
            </Button>
          </AlertDescription>
        </Alert>
      ) : overview ? (
        <OverviewBody overview={overview} />
      ) : (
        <OverviewSkeleton />
      )}
      {/* The project drawer opens here, over the overview. */}
      <Outlet />
    </PageContainer>
  );
}

function OverviewBody({
  overview,
}: {
  readonly overview: ProjectOverview;
}): ReactElement {
  const { t } = useTranslation();
  const format = useProjectFormat();
  const count = (status: string) =>
    overview.projects.find((group) => group.status === status)?.count ?? 0;
  const metrics = [
    {
      key: 'projects',
      label: t('uiReference.metricProjects'),
      value: overview.projects.reduce((sum, group) => sum + group.count, 0),
    },
    {
      key: 'active',
      label: t('uiReference.metricActive'),
      value: count('active'),
    },
    {
      key: 'blocked',
      label: t('uiReference.metricBlockedTasks'),
      value:
        overview.tasks.find((group) => group.status === 'blocked')?.count ?? 0,
    },
  ];
  const budget = overview.projects.reduce(
    (sum, group) => sum + group.amount,
    0,
  );
  return (
    <>
      {/* Two per row on a phone with a smaller value, four in a row from xl (T5.5). */}
      <div className='grid grid-cols-2 gap-4 xl:grid-cols-4'>
        {metrics.map((metric) => (
          <MetricCard
            key={metric.key}
            label={metric.label}
            value={format.count(metric.value)}
          />
        ))}
        <MetricCard
          label={t('uiReference.metricBudget')}
          value={format.amount(budget)}
        />
      </div>
      <div className='grid gap-4 lg:grid-cols-2'>
        <StatusChart
          title={t('uiReference.projectsByStatus')}
          description={t('uiReference.projectsByStatusHint')}
          color='var(--chart-1)'
          data={PROJECT_STATUSES.map((status) => ({
            label: format.status(status),
            count: count(status),
          }))}
        />
        <StatusChart
          title={t('uiReference.tasksByStatus')}
          description={t('uiReference.tasksByStatusHint')}
          color='var(--chart-2)'
          data={TASK_STATUSES.map((status) => ({
            label: format.taskStatus(status),
            count:
              overview.tasks.find((group) => group.status === status)?.count ??
              0,
          }))}
        />
      </div>
      <DueNextCard projects={overview.dueNext} />
    </>
  );
}

function MetricCard({
  label,
  value,
}: {
  readonly label: string;
  readonly value: string;
}): ReactElement {
  return (
    <Card>
      <CardHeader>
        {/* The label above the value; the value large, formatted for the reader's language (T5.1). */}
        <CardDescription>{label}</CardDescription>
        <CardTitle className='text-2xl break-words tabular-nums sm:text-3xl'>
          {value}
        </CardTitle>
      </CardHeader>
    </Card>
  );
}

function StatusChart({
  title,
  description,
  color,
  data,
}: {
  readonly title: string;
  readonly description: string;
  /** A theme chart token; the library does not pick theme colors on its own. */
  readonly color: string;
  readonly data: readonly { label: string; count: number }[];
}): ReactElement {
  const { t } = useTranslation();
  // The key matches the bar's dataKey; ChartContainer writes its color to --color-count.
  const config = {
    count: { label: t('uiReference.count'), color },
  } satisfies ChartConfig;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {data.every((entry) => entry.count === 0) ? (
          // Nothing to draw yet: say so inside the card instead of an empty chart (T5.4).
          <NoData />
        ) : (
          <ChartContainer config={config} className='aspect-auto h-64 w-full'>
            <BarChart accessibilityLayer data={[...data]}>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey='label'
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                interval={0}
              />
              <YAxis
                allowDecimals={false}
                tickLine={false}
                axisLine={false}
                width={32}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              {/* Recharts splits the width evenly between categories, so a few categories in a wide card make
                  very wide bars. maxBarSize caps them at 48 px, centered in their slots with room between them;
                  with many categories the bars stay narrower than the cap. Set it on every Bar, vertical or horizontal. */}
              <Bar
                dataKey='count'
                fill='var(--color-count)'
                radius={4}
                maxBarSize={48}
              />
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}

function DueNextCard({
  projects,
}: {
  readonly projects: readonly Project[];
}): ReactElement {
  const { t } = useTranslation();
  const format = useProjectFormat();
  // Today in the reader's time zone, read once for this view; due dates are calendar dates.
  // oxlint-disable-next-line react/hook-use-state -- Keep the initial value for this mount.
  const [today] = useState(() => formatDateOnly(new Date()));
  // A short list in a card: plain headers, no search, sorting or pagination (T5.3).
  const columns = useMemo<ColumnDef<Project>[]>(
    () => [
      {
        accessorKey: 'name',
        header: t('uiReference.name'),
        // Relative, so the drawer opens over this page rather than over the list.
        cell: ({ row }) => (
          <RecordLink
            to={row.original.id}
            className='block max-w-64 truncate'
            title={row.original.name}
          >
            {row.original.name}
          </RecordLink>
        ),
      },
      {
        accessorKey: 'status',
        header: t('uiReference.status'),
        cell: ({ row }) => <ProjectStatusBadge status={row.original.status} />,
      },
      {
        accessorKey: 'dueDate',
        header: t('uiReference.dueDate'),
        cell: ({ row }) => (
          <span className='flex flex-wrap items-center gap-2 tabular-nums'>
            {format.date(row.original.dueDate!)}
            {/* A derived state that needs attention is a warning tone, stated in words. */}
            {row.original.dueDate! < today ? (
              <StatusBadge tone='warning'>
                {t('uiReference.overdue')}
              </StatusBadge>
            ) : null}
          </span>
        ),
      },
    ],
    [t, format, today],
  );
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('uiReference.dueNext')}</CardTitle>
        <CardDescription>{t('uiReference.dueNextHint')}</CardDescription>
        <CardAction>
          {/* Going to the full list is navigation: a link with a button's look. */}
          <Button
            variant='outline'
            size='sm'
            render={<Link to='/ui-reference?sort=dueDate&order=asc' />}
            nativeButton={false}
          >
            {t('uiReference.viewAll')}
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        {projects.length === 0 ? (
          <NoData />
        ) : (
          <DataTable
            columns={columns}
            data={projects}
            getRowId={(project) => project.id}
            pagination={false}
            showSelectedCount={false}
            // Opt-in phone cards (lists keep the table by default): this short glance list in a narrow card reads
            // better as cards. The name opens the drawer, then its status and date.
            renderCard={(row) => (
              <div className='flex flex-col items-start gap-1.5 rounded-lg border p-3'>
                <RecordLink
                  to={row.original.id}
                  className='max-w-full break-words'
                >
                  {row.original.name}
                </RecordLink>
                <div className='flex flex-wrap items-center gap-2 text-sm tabular-nums'>
                  <ProjectStatusBadge status={row.original.status} />
                  {format.date(row.original.dueDate!)}
                  {row.original.dueDate! < today ? (
                    <StatusBadge tone='warning'>
                      {t('uiReference.overdue')}
                    </StatusBadge>
                  ) : null}
                </div>
              </div>
            )}
            // A list without row actions: its cards only open the record.
            actionsColumnId={null}
          />
        )}
      </CardContent>
    </Card>
  );
}

function NoData(): ReactElement {
  const { t } = useTranslation();
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant='icon'>
          <FolderKanbanIcon />
        </EmptyMedia>
        <EmptyTitle>{t('uiReference.noData')}</EmptyTitle>
        <EmptyDescription>{t('uiReference.noDataHint')}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

/** Loading: skeletons shaped like the cards they stand for (T5.4). */
function OverviewSkeleton(): ReactElement {
  const { t } = useTranslation();
  return (
    <div
      role='status'
      aria-label={t('uiReference.loading')}
      className='flex flex-col gap-4'
    >
      <div className='grid grid-cols-2 gap-4 xl:grid-cols-4'>
        {Array.from({ length: 4 }, (_, index) => (
          <Card key={index}>
            <CardHeader>
              <Skeleton className='h-4 w-24' />
              <Skeleton className='h-8 w-16' />
            </CardHeader>
          </Card>
        ))}
      </div>
      <div className='grid gap-4 lg:grid-cols-2'>
        {Array.from({ length: 2 }, (_, index) => (
          <Card key={index}>
            <CardHeader>
              <Skeleton className='h-4 w-32' />
              <Skeleton className='h-4 w-48' />
            </CardHeader>
            <CardContent>
              <Skeleton className='h-64 w-full' />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
