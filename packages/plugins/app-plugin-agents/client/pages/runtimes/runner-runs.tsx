/**
 * A runtime's recent runs: what each worked on, its agent, its state, how long it took and when it started, a page at a
 * time; a failed run says why on its own line.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useState, type ReactElement } from 'react';
import { Link } from 'react-router';
import { useChatPanel } from '../../chat/provider.js';
import { agentsKeys } from '../../api/keys.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import {
  useFormatters,
  durationText,
  compactDateTime,
} from '../../lib/format.js';
import { RUN_STATUS_TONE } from '../../lib/runs.js';
import { failureDetailText } from '../../../shared/runs.js';
import { Spinner } from '../../components/ui/spinner.js';
import { TONE_CLASS } from '../../components/ag-tag-tones.js';
import { cn } from 'cn';
import { QuotaLabel } from '../../components/quota-status.js';
import { RunnerPagination } from './runner-pagination.js';
export function RunnerRuns({
  runnerId,
  onNavigate,
}: {
  readonly runnerId: string;
  readonly onNavigate: () => void;
}): ReactElement {
  const { t, i18n } = useTranslation();
  const api = useAgentsApi();
  const { conversationPath } = useChatPanel();
  const format = useFormatters();
  const [selectedPage, setSelectedPage] = useState(0);
  const runs = useInfiniteQuery({
    queryKey: agentsKeys.runnerRuns(runnerId),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => api.runnerRuns(runnerId, pageParam),
    getNextPageParam: (page) => page.meta.nextCursor ?? undefined,
  });
  if (runs.isPending)
    return (
      <div className='flex justify-center py-4'>
        <Spinner />
      </div>
    );
  if (runs.isError && !runs.data)
    return (
      <p className='text-sm text-destructive'>
        {t('runtimes.detail.runsFailed')}
      </p>
    );
  const pageIndex = Math.min(selectedPage, runs.data.pages.length - 1);
  const page = runs.data.pages[pageIndex];
  const pageCount = Math.max(1, Math.ceil(page.meta.total / 20));
  const next = async () => {
    if (runs.data.pages[pageIndex + 1]) {
      setSelectedPage(pageIndex + 1);
      return;
    }
    const result = await runs.fetchNextPage();
    if (!result.isFetchNextPageError && result.data?.pages[pageIndex + 1])
      setSelectedPage(pageIndex + 1);
  };
  return (
    <div className='min-w-0' data-testid='runner-runs'>
      {page.data.length === 0 ? (
        <p className='rounded-lg border px-4 py-6 text-center text-sm text-muted-foreground'>
          {t('runtimes.detail.runsEmpty')}
        </p>
      ) : (
        <ul className='divide-y rounded-lg border'>
          {page.data.map((run) => {
            const message = failureDetailText(run.failureDetail);
            // One line: the classification, then what the tool said ("Not signed in · Reconnect … to continue.").
            const detail = message
              ? [
                  run.failureReason
                    ? t(`failures.${run.failureReason}`, {
                        defaultValue: '',
                      }).replace(/[.。]$/u, '')
                    : '',
                  message,
                ]
                  .filter(Boolean)
                  .join(' · ')
              : null;
            const duration = durationText(run.startedAt, run.finishedAt);
            return (
              <li
                key={run.id}
                data-testid='runner-run'
                className='flex items-start gap-3 px-4 py-3'
              >
                <span
                  aria-hidden='true'
                  className={cn(
                    TONE_CLASS[RUN_STATUS_TONE[run.status]],
                    'mt-1.5 shrink-0 bg-transparent dark:bg-transparent',
                  )}
                >
                  <span className='block size-2 rounded-full bg-current' />
                </span>
                <div className='min-w-0 flex-1'>
                  <p
                    className='truncate text-sm font-medium'
                    title={run.subjectLabel ?? undefined}
                  >
                    {run.path ? (
                      <Link
                        to={
                          run.path.startsWith('?chat=') && conversationPath
                            ? conversationPath(
                                new URLSearchParams(run.path).get('chat')!,
                              )
                            : run.path
                        }
                        onClick={onNavigate}
                        className='hover:underline'
                      >
                        {run.subjectLabel ?? run.title}
                      </Link>
                    ) : (
                      (run.subjectLabel ?? '—')
                    )}
                  </p>
                  <p className='truncate text-xs text-muted-foreground'>
                    {/* OpenCode and Pi agents show their name without the tool; the hover says the whole model id. */}
                    <span title={run.modelTitle ?? run.title}>
                      {run.shortName ?? run.title}
                    </span>
                  </p>
                  {detail ? (
                    // What the tool said, so a classification such as "not signed in" shows its real cause.
                    <p
                      className='mt-1 truncate text-xs text-destructive'
                      title={detail}
                      data-testid='runner-run-failure-detail'
                    >
                      {detail}
                    </p>
                  ) : null}
                </div>
                <div className='shrink-0 text-right text-xs text-muted-foreground'>
                  <p className='flex items-center justify-end gap-1.5'>
                    <span>{t(`runs.status.${run.status}`)}</span>
                    {run.failureReason === 'toolQuota' ? (
                      <QuotaLabel usage warning />
                    ) : null}
                    {duration ? (
                      <>
                        <span aria-hidden='true'>·</span>
                        <span className='tabular-nums'>{duration}</span>
                      </>
                    ) : null}
                  </p>
                  <p
                    className='whitespace-nowrap'
                    title={format.dateTime(run.startedAt ?? run.createdAt)}
                  >
                    {compactDateTime(
                      run.startedAt ?? run.createdAt,
                      i18n.language,
                    )}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <RunnerPagination
        ariaLabel={t('runtimes.detail.runsPagination')}
        pageLabel={t('runtimes.detail.runsPage', {
          page: pageIndex + 1,
          pageCount,
        })}
        previousLabel={t('runtimes.detail.runsPrevious')}
        nextLabel={t('runtimes.detail.runsNext')}
        canGoPrevious={pageIndex > 0 && !runs.isFetching}
        canGoNext={Boolean(page.meta.nextCursor) && !runs.isFetching}
        nextLoading={runs.isFetchingNextPage}
        summary={
          <p className='text-sm text-muted-foreground' aria-live='polite'>
            {t('runtimes.detail.runsTotal', { count: page.meta.total })}
          </p>
        }
        onPrevious={() => setSelectedPage(pageIndex - 1)}
        onNext={() => void next()}
      />
      {runs.isFetchNextPageError && pageIndex === runs.data.pages.length - 1 ? (
        <p role='alert' className='mt-2 text-sm text-destructive'>
          {t('runtimes.detail.runsFailed')}
        </p>
      ) : null}
    </div>
  );
}
