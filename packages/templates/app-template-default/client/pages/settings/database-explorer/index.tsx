import { useApiClient, usePageBreadcrumb } from '@nocobase/app-client';
import {
  DatabaseExplorerClient,
  type ConnectionListResult,
} from '@nocobase/app-plugin-database-explorer/client';
import { useTranslation } from '@nocobase/i18n/client';
import { cn } from 'cn';
import { RefreshCw, TableProperties } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import { useLocation, useSearchParams } from 'react-router';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { Button } from '#components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '#components/ui/tooltip';
import { LoadingLine, Recovery, StatusLine } from './feedback.js';
import { FieldsPanel, type StructureView } from './fields.js';
import { PARAM, readTables, type TableListing } from './model.js';
import {
  describeFailure,
  useMediaQuery,
  useRead,
  useReportReading,
  type ReportReading,
} from './read.js';
import { TablesPanel } from './tables.js';

/** Dialects whose database has no schema level of its own, so the page does not repeat the database as a schema. */
const WITHOUT_SCHEMAS: ReadonlySet<string> = new Set([
  'sqlite',
  'mysql',
  'mariadb',
  'oceanbase',
]);

/** Below this width the page shows one level at a time: tables, then a table's fields. */
const DESKTOP_QUERY = '(min-width: 64rem)';

function isDesktop(): boolean {
  return typeof window.matchMedia === 'function'
    ? window.matchMedia(DESKTOP_QUERY).matches
    : true;
}

export default function DatabaseExplorerPage(): ReactElement {
  const { t } = useTranslation();
  const api = useApiClient();
  const client = useMemo(() => new DatabaseExplorerClient(api), [api]);
  const connections = useRead('connections', () => client.connections());
  const failure =
    connections.status === 'error'
      ? describeFailure(connections.error)
      : undefined;
  const [params] = useSearchParams();
  const desktop = useMediaQuery(DESKTOP_QUERY);
  // A narrow screen showing one table's fields gives the room to them rather than to the page's introduction.
  const brief = !desktop && params.has(PARAM.table);
  const explorer =
    connections.status === 'ready' && connections.data.items.length > 0;
  // Pressing Refresh rereads the table list and the open table, dropping what the server cached about them.
  const [refreshCount, setRefreshCount] = useState(0);
  // The parts a refresh rereads (the table list, the open table, its physical structure) that are still reading;
  // while any is, Refresh spins and ignores presses, so a second press never repeats a read still under way.
  const [readingParts, setReadingParts] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const reportReading = useCallback<ReportReading>(
    (part, reading) =>
      setReadingParts((current) => {
        if (current.has(part) === reading) return current;
        const next = new Set(current);
        if (reading) next.add(part);
        else next.delete(part);
        return next;
      }),
    [],
  );
  return (
    <PageContainer
      className={cn(
        // The gap spaces the header and the browser; the container's own section spacing would add to it.
        'flex flex-col gap-4 space-y-0 sm:gap-6 sm:space-y-0 [&>header]:shrink-0',
        // On a wide screen the browser fills the view and its panels scroll on their own,
        // falling back to page scrolling when the view is too short for that.
        explorer && 'lg:h-full lg:min-h-[36rem]',
      )}
    >
      <PageHeader
        title={t('databaseExplorer.title')}
        description={brief ? undefined : t('databaseExplorer.description')}
        actions={
          failure ? (
            <Recovery failure={failure} onRetry={connections.reload} />
          ) : explorer ? (
            <RefreshButton
              label={t('databaseExplorer.refresh')}
              refreshing={readingParts.size > 0}
              onRefresh={() => setRefreshCount((value) => value + 1)}
            />
          ) : undefined
        }
      />
      {explorer && connections.status === 'ready' ? (
        <Explorer
          client={client}
          connections={connections.data}
          refreshCount={refreshCount}
          onReadingChange={reportReading}
        />
      ) : (
        <section className='rounded-lg border bg-card'>
          {connections.status === 'loading' ? (
            <LoadingLine />
          ) : (
            <StatusLine notice={failure ?? 'noConnections'} />
          )}
        </section>
      )}
    </PageContainer>
  );
}

/**
 * The page's Refresh: an outline icon button named and tooltipped "Refresh" that ends the header's actions. While
 * `refreshing` the icon spins, the button keeps its size and further presses are ignored.
 */
function RefreshButton({
  label,
  refreshing,
  onRefresh,
}: {
  label: string;
  refreshing: boolean;
  onRefresh: () => void;
}): ReactElement {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type='button'
            variant='outline'
            size='icon'
            aria-label={label}
            aria-busy={refreshing}
            disabled={refreshing}
            focusableWhenDisabled
            onClick={() => {
              if (!refreshing) onRefresh();
            }}
          />
        }
      >
        <RefreshCw
          aria-hidden='true'
          className={cn(
            refreshing && 'animate-spin motion-reduce:animate-none',
          )}
        />
      </TooltipTrigger>
      <TooltipContent side='bottom'>{label}</TooltipContent>
    </Tooltip>
  );
}

function Explorer({
  client,
  connections,
  refreshCount,
  onReadingChange,
}: {
  client: DatabaseExplorerClient;
  connections: ConnectionListResult;
  refreshCount: number;
  /** Told which of its parts are reading, so the page's Refresh can show it. */
  onReadingChange: ReportReading;
}): ReactElement {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const connection =
    params.get(PARAM.connection) ??
    connections.default ??
    connections.items[0].name;
  const summary = connections.items.find((item) => item.name === connection);
  const table = params.get(PARAM.table);
  const showsFields = Boolean(table && summary);
  const { pathname } = useLocation();

  const [progress, setProgress] = useState<{ key: string; count: number }>();
  const tables = useRead<TableListing>(summary ? connection : null, (context) =>
    readTables(client, connection, context, (count) =>
      setProgress({ key: connection, count }),
    ),
  );
  const { reload } = tables;
  // A new walk counts from zero rather than showing the previous walk's count.
  const reloadTables = useCallback(() => {
    setProgress(undefined);
    reload();
  }, [reload]);
  const seenRefresh = useRef(refreshCount);
  useEffect(() => {
    if (seenRefresh.current === refreshCount) return;
    seenRefresh.current = refreshCount;
    reloadTables();
  }, [refreshCount, reloadTables]);
  useReportReading(
    onReadingChange,
    'tables',
    Boolean(summary) && tables.status === 'loading',
  );
  const knownTables = useMemo(
    () =>
      tables.status === 'ready'
        ? new Set(tables.data.items.map((item) => item.name))
        : undefined,
    [tables],
  );
  const view: StructureView =
    params.get(PARAM.view) === 'physical' ? 'physical' : 'logical';

  /** Search parameters for a location in this connection, keeping what still applies. */
  const link = (changes: Record<string, string | null>): string => {
    const next = new URLSearchParams(params);
    next.set(PARAM.connection, connection);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    return `?${next.toString()}`;
  };

  // With a table open the trail names it, so the header's way back (the phone's
  // back arrow) returns to this connection's tables rather than leaving the page.
  const entry =
    tables.status === 'ready' && table
      ? tables.data.items.find((item) => item.name === table)
      : undefined;
  usePageBreadcrumb(
    table && showsFields
      ? [
          {
            label: t('settings.title', { defaultValue: 'System settings' }),
            to: pathname.replace(/\/[^/]+\/?$/u, '') || '/',
          },
          {
            label: t('databaseExplorer.title'),
            to: {
              pathname,
              search: link({ [PARAM.table]: null, [PARAM.fieldSearch]: null }),
            },
          },
          { label: entry?.title ?? table },
        ]
      : null,
  );

  // On a narrow screen the list and the fields replace each other, so focus
  // follows the level that is now shown instead of falling to the page.
  const previousTableRef = useRef(table);
  useEffect(() => {
    const previous = previousTableRef.current;
    previousTableRef.current = table;
    if (previous === table || isDesktop()) return;
    if (table) {
      document.getElementById('database-explorer-fields-heading')?.focus();
      return;
    }
    const origin = previous
      ? document.querySelector<HTMLElement>(
          `[data-table="${CSS.escape(previous)}"]`,
        )
      : null;
    (
      origin ?? document.getElementById('database-explorer-table-search')
    )?.focus();
  }, [table]);

  return (
    // Clipped so a narrow page's sticky back bar keeps the card's rounded corners at rest; `clip` rather than
    // `hidden` because it does not make a scroll container, which would stop the bar from sticking to the page.
    <div className='grid min-w-0 overflow-clip rounded-lg border bg-card lg:overflow-hidden lg:min-h-0 lg:flex-1 lg:grid-rows-[minmax(0,1fr)] lg:grid-cols-[minmax(15rem,19rem)_minmax(0,1fr)]'>
      <TablesPanel
        className={showsFields ? 'hidden lg:flex' : 'flex'}
        connections={connections.items}
        connection={connection}
        summary={summary}
        tables={{ ...tables, reload: reloadTables }}
        progress={progress?.key === connection ? progress.count : 0}
        selected={table}
        query={params.get(PARAM.tableSearch) ?? ''}
        onQuery={(value) =>
          setParams(link({ [PARAM.tableSearch]: value }), { replace: true })
        }
        onConnection={(name) =>
          setParams(new URLSearchParams({ [PARAM.connection]: name }))
        }
        tableLink={(name) =>
          link({ [PARAM.table]: name, [PARAM.fieldSearch]: null })
        }
      />
      {table && summary ? (
        <FieldsPanel
          key={`${connection}\n${table}`}
          client={client}
          onReadingChange={onReadingChange}
          connection={connection}
          hasSchemas={!WITHOUT_SCHEMAS.has(summary.dialect)}
          table={table}
          entry={entry}
          knownTables={knownTables}
          query={params.get(PARAM.fieldSearch) ?? ''}
          onQuery={(value) =>
            setParams(link({ [PARAM.fieldSearch]: value }), { replace: true })
          }
          view={view}
          onView={(next) =>
            setParams(
              link({ [PARAM.view]: next === 'physical' ? next : null }),
              { replace: true },
            )
          }
          refreshCount={refreshCount}
          backLink={link({
            [PARAM.table]: null,
            [PARAM.fieldSearch]: null,
            [PARAM.view]: null,
          })}
          tableLink={(name) =>
            link({ [PARAM.table]: name, [PARAM.fieldSearch]: null })
          }
        />
      ) : (
        <section
          aria-label={t('databaseExplorer.fields')}
          className='hidden min-h-48 items-center justify-center gap-2 p-6 text-sm text-muted-foreground lg:flex'
        >
          <TableProperties aria-hidden='true' className='size-4 shrink-0' />
          <p>{t('databaseExplorer.selectTable')}</p>
        </section>
      )}
    </div>
  );
}
