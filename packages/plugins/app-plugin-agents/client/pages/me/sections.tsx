/**
 * Personal settings › Preferences › Agent (`/me/agent`, route `agentPreferences`): what one signed-in person sets for
 * themselves, in one compact card — the agent their new conversations go to (among those they may chat with), the
 * reasoning effort they start with and which runtimes their runs go to first — then the runtimes they added and what
 * their own runs used. The sections other plugins register (`agents.preferenceSections.add`), such as a computer the
 * person connected, are placed among these by `order`: the preferences are at 0, the runtimes at 200 and the usage at
 * 300 (100 was the reasoning effort, now a row of the preferences card). It needs only a signed-in person.
 */
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from '../../components/ui/dialog.js';
import { RunnerSetup } from '../runtimes/connect-steps.js';
import {
  ListEmpty,
  useFirstLoadFailure,
  useGuardedClose,
  useUnsavedChangesGuard,
} from '@nocobase/app-client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { useLocale, useTranslation } from '@nocobase/i18n/client';
import { useQuery } from '@tanstack/react-query';
import { ChartColumnIcon, MonitorIcon, PlusIcon } from 'lucide-react';
import { useState, Fragment, type ReactElement, type ReactNode } from 'react';

import { ACCESS_NAMESPACE } from '../../../shared/access.js';
import type { UsageRow } from '../../../shared/reports.js';
import {
  runnerActivity,
  type RunnerActivity,
} from '../../../shared/runners.js';
import { agentsKeys } from '../../api/keys.js';
import { AgListError } from '../../components/ag-states.js';
import { AgTag, type Tone } from '../../components/ag-tag.js';
import { UnsavedChangesBoundary } from '../../components/unsaved-changes.js';
import { Button } from '../../components/ui/button.js';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/card.js';
import { FieldGroup, FieldSeparator } from '../../components/ui/field.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';

import { DefaultAgentPreference } from '../../profile/default-agent.js';
import { EffortPreference } from '../../profile/effort-preference.js';
import { LoadingSkeleton, RefreshFailed } from '../../profile/preferences.js';
import { RunnerPreference } from '../../profile/runner-preference.js';
import { usePreferenceSections } from '../../ui-registry.js';
import { formatCost, formatTokens } from '../usage/model.js';

function Section({
  title,
  description,
  action,
  children,
  testId,
}: {
  readonly title: string;
  readonly description?: ReactNode;
  readonly action?: ReactNode;
  readonly children: ReactNode;
  readonly testId: string;
}): ReactElement {
  return (
    <Card data-testid={testId}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
        {action ? <CardAction>{action}</CardAction> : null}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

/** The person's default agent, reasoning effort and runner preference, as rows of one card. */
function MyPreferences(): ReactElement {
  const { t } = useTranslation(ACCESS_NAMESPACE);
  return (
    <Section testId='me-preferences' title={t('me.preferences.title')}>
      <FieldGroup className='gap-4'>
        <DefaultAgentPreference />
        <FieldSeparator />
        <EffortPreference />
        <FieldSeparator />
        <RunnerPreference />
      </FieldGroup>
    </Section>
  );
}

const ACTIVITY_TONE: Readonly<Record<RunnerActivity, Tone>> = {
  online: 'green',
  busy: 'blue',
  low_disk: 'amber',
  offline: 'grey',
  revoked: 'red',
  upgrade_required: 'amber',
  updatePending: 'amber',
  pruning: 'amber',
};

/** The runtimes the person added: the personal ones run only their own work, the ones they shared run the team's too. */
function MyRuntimes({
  userId,
}: {
  readonly userId: string | null;
}): ReactElement {
  const { t } = useTranslation(ACCESS_NAMESPACE);
  const api = useAgentsApi('me');
  const [open, setOpen] = useState(false);
  // Escape, the backdrop, the close button and Cancel ask before discarding changes, and wait while the command is
  // generated.
  const guard = useUnsavedChangesGuard();
  const ask = useGuardedClose(guard, () => setOpen(false));
  const [creating, setCreating] = useState(false);
  const closeSetup = (): void => {
    if (!creating) ask();
  };
  const runners = useQuery({
    queryKey: [...agentsKeys.runners, 'personal'],
    queryFn: () => api.runners(),
    enabled: userId !== null,
  });
  const failure = useFirstLoadFailure(runners);
  let content: ReactElement;
  if (!runners.data || userId === null)
    content =
      failure && userId !== null ? (
        <AgListError
          density='inline'
          title={t('me.runtimes.loadFailed')}
          failure={failure}
        />
      ) : (
        <LoadingSkeleton className='h-12' />
      );
  else {
    const mine = runners.data.filter((runner) => runner.ownerUserId === userId);
    content = (
      <div className='flex flex-col gap-2'>
        {mine.length ? (
          <ul className='divide-y rounded-md border'>
            {mine.map((runner) => {
              const activity = runnerActivity(runner);
              return (
                <li
                  key={runner.id}
                  className='flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-sm'
                  data-testid='me-runtime'
                >
                  <span className='min-w-32 flex-1 truncate font-medium'>
                    {runner.name}
                  </span>
                  {runner.trust === 'team' ? (
                    <AgTag tone='violet' data-testid='me-runtime-shared'>
                      {t('me.runtimes.shared')}
                    </AgTag>
                  ) : null}
                  <AgTag
                    tone={ACTIVITY_TONE[activity]}
                    dot
                    className='shrink-0 whitespace-nowrap'
                    data-testid='me-runtime-status'
                  >
                    {t(`me.runtimes.status.${activity}`, {
                      defaultValue: activity,
                    })}
                  </AgTag>
                  {runner.version ? (
                    <span className='shrink-0 whitespace-nowrap text-xs text-muted-foreground tabular-nums'>
                      {runner.version}
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : (
          <ListEmpty
            density='inline'
            icon={<MonitorIcon />}
            title={t('me.runtimes.none')}
            description={t('me.runtimes.noneHint')}
          />
        )}
        {runners.isError ? (
          <RefreshFailed onRetry={() => void runners.refetch()} />
        ) : null}
      </div>
    );
  }
  return (
    <Section
      testId='me-runtimes'
      title={t('me.runtimes.title')}
      description={t('me.runtimes.description')}
      action={
        // Offered once the list is known: not while it loads, nor after that load failed.
        runners.data ? (
          <>
            <Button
              variant='outline'
              size='sm'
              onClick={() => setOpen(true)}
              data-testid='me-runtimes-add'
            >
              <PlusIcon data-icon='inline-start' />
              {t('me.runtimes.add')}
            </Button>
            <Dialog
              open={open}
              onOpenChange={(next) => {
                if (!next) closeSetup();
              }}
            >
              <DialogContent className='max-h-[90dvh] overflow-y-auto sm:max-w-3xl'>
                <DialogTitle>{t('connect.title')}</DialogTitle>
                <DialogDescription>
                  {t('connect.description')}
                </DialogDescription>
                <UnsavedChangesBoundary guard={guard}>
                  {open ? (
                    <RunnerSetup
                      personal
                      close={closeSetup}
                      onCreating={setCreating}
                    />
                  ) : null}
                </UnsavedChangesBoundary>
              </DialogContent>
            </Dialog>
          </>
        ) : null
      }
    >
      {content}
    </Section>
  );
}

/** Every token a row counts, cache reads and writes included, as the Usage page adds them up. */
function tokensOf(row: UsageRow): number {
  return (
    row.inputTokens +
    row.outputTokens +
    row.cacheReadTokens +
    row.cacheWriteTokens
  );
}

/** What the person's own runs used over the last 30 days, in all and by agent. */
function MyUsage({ userId }: { readonly userId: string | null }): ReactElement {
  const { t } = useTranslation(ACCESS_NAMESPACE);
  const api = useAgentsApi('me');
  const { locale } = useLocale();
  const query = { groupBy: 'agent' as const, userId: userId ?? '' };
  const usage = useQuery({
    queryKey: [...agentsKeys.usage(query), 'personal'],
    queryFn: () => api.usage(query),
    enabled: userId !== null,
  });
  const failure = useFirstLoadFailure(usage);
  let content: ReactElement;
  if (!usage.data || userId === null)
    content =
      failure && userId !== null ? (
        <AgListError
          density='inline'
          title={t('me.usage.loadFailed')}
          failure={failure}
        />
      ) : (
        <LoadingSkeleton className='h-16' />
      );
  else if (usage.data.totals.runs === 0)
    content = (
      <ListEmpty
        density='inline'
        icon={<ChartColumnIcon />}
        title={t('me.usage.none')}
        description={t('me.usage.noneHint')}
      />
    );
  else {
    const { totals, rows } = usage.data;
    const number = new Intl.NumberFormat(locale);
    const figures: readonly (readonly [string, string])[] = [
      [t('me.usage.runs'), number.format(totals.runs)],
      [t('me.usage.tokens'), formatTokens(tokensOf(totals), locale)],
      [t('me.usage.cost'), formatCost(totals.cost, locale)],
    ];
    content = (
      <div className='@container flex flex-col gap-3'>
        <dl
          className='grid grid-cols-1 gap-2 @sm:grid-cols-3'
          data-testid='me-usage'
        >
          {figures.map(([label, value]) => (
            <div key={label} className='rounded-md border px-3 py-2'>
              <dt className='text-xs text-muted-foreground'>{label}</dt>
              <dd className='truncate text-lg font-semibold tabular-nums'>
                {value}
              </dd>
            </div>
          ))}
        </dl>
        {rows.length ? (
          <div className='overflow-hidden rounded-lg border'>
            <Table data-testid='me-usage-agents'>
              <TableHeader>
                <TableRow>
                  {/* The name takes the width the figures leave, and is cut short there. */}
                  <TableHead className='w-full max-w-0 min-w-20'>
                    {t('me.usage.agent')}
                  </TableHead>
                  <TableHead className='text-right'>
                    {t('me.usage.runs')}
                  </TableHead>
                  <TableHead className='text-right'>
                    {t('me.usage.tokens')}
                  </TableHead>
                  <TableHead className='text-right'>
                    {t('me.usage.cost')}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className='tabular-nums'>
                {rows.map((row) => (
                  <TableRow key={row.key} data-testid='me-usage-agent'>
                    <TableCell
                      className='w-full max-w-0 min-w-20 truncate'
                      title={row.name ?? undefined}
                    >
                      {row.name ?? t('me.usage.unknownAgent')}
                    </TableCell>
                    <TableCell className='text-right'>
                      {number.format(row.runs)}
                    </TableCell>
                    <TableCell className='text-right'>
                      {formatTokens(tokensOf(row), locale)}
                    </TableCell>
                    <TableCell className='text-right'>
                      {formatCost(row.cost, locale)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : null}
        {totals.pricedRuns < totals.runs ? (
          <p
            className='text-xs text-muted-foreground'
            data-testid='me-usage-unpriced'
          >
            {t('me.usage.unpriced', {
              priced: number.format(totals.pricedRuns),
              total: number.format(totals.runs),
            })}
          </p>
        ) : null}
        {usage.isError ? (
          <RefreshFailed onRetry={() => void usage.refetch()} />
        ) : null}
      </div>
    );
  }
  return (
    <Section
      testId='me-usage-section'
      title={t('me.usage.title')}
      description={t('me.usage.description')}
    >
      {content}
    </Section>
  );
}

interface PlacedSection {
  readonly key: string;
  readonly order: number;
  readonly element: ReactElement;
}

/** Preferences, personal runtimes and personal usage, with the registered sections placed among them by `order`. */
export function AgentPreferenceSections(): ReactElement {
  const { session, isPending } = useAuthentication();
  const userId = session?.user.id ?? null;
  const registered = usePreferenceSections();
  // While the session loads, the sections that need the person keep their place with a placeholder.
  const signedIn = userId !== null || isPending;
  const sections: PlacedSection[] = [
    { key: 'agents:preferences', order: 0, element: <MyPreferences /> },
    ...(signedIn
      ? [
          {
            key: 'agents:runtimes',
            order: 200,
            element: <MyRuntimes userId={userId} />,
          },
          {
            key: 'agents:usage',
            order: 300,
            element: <MyUsage userId={userId} />,
          },
        ]
      : []),
    ...registered.map(({ key, order, component: Registered }) => ({
      key,
      order: order ?? 1000,
      element: <Registered />,
    })),
  ];
  // A stable sort: at the same order the plugin's own come first, then the registered ones as they were registered.
  sections.sort((left, right) => left.order - right.order);
  return (
    <div className='flex flex-col gap-4'>
      {sections.map(({ key, element }) => (
        <Fragment key={key}>{element}</Fragment>
      ))}
    </div>
  );
}
