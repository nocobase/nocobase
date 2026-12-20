/** Start an approval (ui.md 4.1): the approvals the viewer may start, by category, filtered by name in the page. */
import { usePageBreadcrumb, useRouteSidebarActive } from '@nocobase/app-client';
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
import { CENTER_ROUTE_ID, startPath, tasksPath } from '../../paths.js';
import { ADMIN_FLOWS_PATH } from '../admin/paths.js';
import { useStartableFlows } from './use-flow-options.js';

export default function ApprovalStartPage(): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  usePageBreadcrumb([
    { label: t('nav.center'), to: tasksPath('pending') },
    { label: t('center.start.title') },
  ]);
  // In the center's own sidebar, Back and the menu lead out; only a shell without it needs the link to the lists.
  const inRouteSidebar = useRouteSidebarActive() === CENTER_ROUTE_ID;
  const { flows, loading, failed, retry } = useStartableFlows();
  const [q, setQ] = useState('');
  const groups = useMemo(() => {
    const needle = q.trim().toLocaleLowerCase();
    const map = new Map<string, ApprovalFlowCard[]>();
    for (const flow of flows ?? []) {
      if (needle && !flow.name.toLocaleLowerCase().includes(needle)) continue;
      const category = flow.category || '';
      map.set(category, [...(map.get(category) ?? []), flow]);
    }
    return [...map.entries()];
  }, [flows, q]);
  return (
    <div className='mx-auto flex w-full max-w-5xl flex-col gap-4 p-4 md:p-6'>
      {inRouteSidebar ? null : (
        <Link
          to={tasksPath('pending')}
          className='text-sm text-muted-foreground hover:underline md:hidden'
        >
          ← {t('nav.center')}
        </Link>
      )}
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <h1 className='text-xl font-semibold'>{t('center.start.title')}</h1>
        <div className='relative w-full sm:w-64'>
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
      </div>
      {loading ? (
        <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-3'>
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
        <StartEmpty filtered={Boolean(q.trim()) && Boolean(flows?.length)} />
      ) : (
        groups.map(([category, cards]) => (
          <section key={category} className='space-y-2'>
            <h2 className='text-sm font-medium text-muted-foreground'>
              {category || t('center.start.uncategorized')}
            </h2>
            <ul className='grid gap-3 sm:grid-cols-2 lg:grid-cols-3'>
              {cards.map((flow) => (
                <li key={flow.key}>
                  <Link
                    to={startPath(flow.key)}
                    className='flex h-full items-center gap-3 rounded-lg border bg-card p-3 transition-colors hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none'
                  >
                    <ApprovalMark name={flow.name} icon={flow.icon} />
                    <span className='min-w-0'>
                      <span className='block truncate text-sm font-medium'>
                        {flow.name}
                      </span>
                      {flow.description ? (
                        <span className='block truncate text-xs text-muted-foreground'>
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
