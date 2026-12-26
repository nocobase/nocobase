/** Start an approval (ui.md 4.1): the approvals the viewer may start, by category, searched and filtered in the page. */
import { usePageBreadcrumb } from '@nocobase/app-client';
import { Search } from 'lucide-react';
import { useMemo, useState, type ReactElement } from 'react';
import { Link } from 'react-router';

import { ButtonLink } from '#components/button-link';
import { ApprovalMark } from '#components/approval-mark';
import { Button } from '#components/ui/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '#components/ui/empty';
import { Input } from '#components/ui/input';
import { Skeleton } from '#components/ui/skeleton';
import { useFlowAccess } from '#hooks/use-flow-access';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import type { ApprovalFlowCard } from '../../../shared/views.js';
import { startPath, tasksPath } from '../../paths.js';
import { ADMIN_FLOWS_PATH } from '../admin/paths.js';
import { useStartableFlows } from './use-flow-options.js';

export default function ApprovalStartPage(): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  usePageBreadcrumb([
    { label: t('nav.center'), to: tasksPath('pending') },
    { label: t('center.start.title') },
  ]);
  const { flows, loading, failed, retry } = useStartableFlows();
  const [q, setQ] = useState('');
  // `undefined` shows every category; `''` is the approvals without one.
  const [category, setCategory] = useState<string>();
  const categories = useMemo(
    () => [...new Set((flows ?? []).map((flow) => flow.category || ''))],
    [flows],
  );
  const groups = useMemo(() => {
    const needle = q.trim().toLocaleLowerCase();
    const map = new Map<string, ApprovalFlowCard[]>();
    for (const flow of flows ?? []) {
      const of = flow.category || '';
      if (category !== undefined && category !== of) continue;
      if (
        needle &&
        !`${flow.name}\n${flow.description ?? ''}`
          .toLocaleLowerCase()
          .includes(needle)
      )
        continue;
      map.set(of, [...(map.get(of) ?? []), flow]);
    }
    return [...map.entries()];
  }, [flows, q, category]);
  const chip = (value: string | undefined, label: string): ReactElement => (
    <Button
      key={value ?? 'all'}
      variant={category === value ? 'default' : 'secondary'}
      size='sm'
      aria-pressed={category === value}
      onClick={() => setCategory(value)}
    >
      {label}
    </Button>
  );
  return (
    <div className='mx-auto flex w-full max-w-6xl flex-col gap-5 p-5 md:p-6'>
      <div className='flex flex-wrap items-end justify-between gap-3'>
        <div className='min-w-0'>
          <h1 className='text-xl font-semibold'>{t('center.start.title')}</h1>
          {flows?.length ? (
            <p className='mt-1 text-sm text-muted-foreground'>
              {t('center.start.hint', { count: flows.length })}
            </p>
          ) : null}
        </div>
        <div className='flex w-full items-center gap-2 sm:w-auto'>
          <div className='relative min-w-0 flex-1 sm:w-64'>
            <Search
              aria-hidden
              className='pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground'
            />
            <Input
              type='search'
              className='pl-8'
              value={q}
              placeholder={t('center.start.search')}
              aria-label={t('center.start.search')}
              onChange={(event) => setQ(event.target.value)}
            />
          </div>
          <ButtonLink variant='outline' to={tasksPath('pending')}>
            {t('center.detail.backToList')}
          </ButtonLink>
        </div>
      </div>
      {categories.length > 1 ? (
        <div
          role='group'
          aria-label={t('center.start.categories')}
          className='flex flex-wrap gap-1.5'
        >
          {chip(undefined, t('center.statusTabs.all'))}
          {categories.map((value) =>
            chip(value, value || t('center.start.uncategorized')),
          )}
        </div>
      ) : null}
      {loading ? (
        <div className='grid grid-cols-[repeat(auto-fill,minmax(min(100%,16rem),1fr))] gap-3'>
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} className='h-20 rounded-lg' />
          ))}
        </div>
      ) : failed ? (
        <Empty className='border'>
          <EmptyHeader>
            <EmptyTitle>{t('center.list.failed')}</EmptyTitle>
          </EmptyHeader>
          <EmptyContent>
            <Button variant='outline' onClick={retry}>
              {t('center.list.retry')}
            </Button>
          </EmptyContent>
        </Empty>
      ) : groups.length === 0 ? (
        <StartEmpty filtered={Boolean(flows?.length)} />
      ) : (
        groups.map(([category, cards]) => (
          <section key={category} className='space-y-2'>
            <h2 className='text-sm font-medium text-muted-foreground'>
              {category || t('center.start.uncategorized')}
              <span className='ml-2 text-xs font-normal tabular-nums'>
                {cards.length}
              </span>
            </h2>
            <ul className='grid grid-cols-[repeat(auto-fill,minmax(min(100%,16rem),1fr))] gap-3'>
              {cards.map((flow) => (
                <li key={flow.key}>
                  <Link
                    to={startPath(flow.key)}
                    className='flex h-full items-start gap-3 rounded-lg border bg-card p-3.5 transition-colors hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none'
                  >
                    <ApprovalMark name={flow.name} icon={flow.icon} />
                    <span className='min-w-0'>
                      <span className='block truncate text-sm font-medium'>
                        {flow.name}
                      </span>
                      {flow.description ? (
                        <span
                          className='mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground'
                          title={flow.description}
                        >
                          {flow.description}
                        </span>
                      ) : null}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}

function StartEmpty({ filtered }: { filtered: boolean }): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  // Creating an approval needs approval management's View as well (api.md 2.1).
  const { manageFlows: admin } = useFlowAccess();
  return (
    <Empty className='border'>
      <EmptyHeader>
        <EmptyTitle>
          {filtered ? t('center.list.noMatches') : t('center.start.empty')}
        </EmptyTitle>
        {!filtered && admin ? (
          <EmptyDescription>{t('center.start.emptyAdmin')}</EmptyDescription>
        ) : null}
      </EmptyHeader>
      {!filtered && admin ? (
        <EmptyContent>
          <ButtonLink variant='outline' to={ADMIN_FLOWS_PATH}>
            {t('center.start.toAdmin')}
          </ButtonLink>
        </EmptyContent>
      ) : null}
    </Empty>
  );
}
