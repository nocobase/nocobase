/**
 * The approval center's sources (ui.md 4.3): waiting, started, handled and copied, each its own path
 * (`/approvals/pending`) with its list beside the document selected in it. The center's sidebar links the sources and
 * the approvals in each; in a shell without that sidebar the page links the sources itself, filters by approval and
 * offers "Start an approval". Tasks nobody was found for are listed in approval management, not here.
 */
import { usePageBreadcrumb, useRouteSidebarActive } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { cn } from 'cn';
import type { ReactElement } from 'react';
import { Link, Navigate, useLocation, useSearchParams } from 'react-router';

import { BoxCount } from '#components/box-count';
import { ButtonLink } from '#components/button-link';
import { useApprovalSlots } from '#extensions/slots';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import {
  CENTER_BOXES,
  CENTER_ROUTE_ID,
  startPath,
  tasksPath,
} from '../../paths.js';
import { groupsOf, totalsOf } from './boxes.js';
import { ApprovalFlowFilter } from './flow-filter.js';
import { ApprovalTaskBoxView } from './task-box-view.js';
import { useTaskGroups } from './task-list-data.js';

export default function ApprovalTasksPage(): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const location = useLocation();
  const inRouteSidebar = useRouteSidebarActive() === CENTER_ROUTE_ID;
  // Each source is its own route, so the box is the path's last segment (`/approvals/done/` included).
  const segment = location.pathname.replace(/\/+$/, '').split('/').at(-1);
  const box = CENTER_BOXES.find((value) => value === segment);
  usePageBreadcrumb(
    box
      ? [
          // The lists stand side by side, so none of them leads back to another.
          { label: t('nav.center') },
          { label: t(`center.tabs.${box}`) },
        ]
      : undefined,
  );
  if (!box) return <Navigate replace to={tasksPath('pending')} />;
  return (
    <div className='flex h-full min-h-0 w-full flex-col'>
      {inRouteSidebar ? null : <SourceBar box={box} />}
      <ApprovalTaskBoxView box={box} />
    </div>
  );
}

/** What the center's sidebar offers, in one row over the list. */
function SourceBar({ box }: { box: string }): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const { t: tGlobal } = useTranslation();
  const { centerNavItems } = useApprovalSlots();
  const groups = useTaskGroups();
  const [search, setSearch] = useSearchParams();
  const sources = [
    ...CENTER_BOXES.map((key) => ({
      key: key as string,
      path: tasksPath(key),
      label: t(`center.tabs.${key}`),
    })),
    ...centerNavItems.map(({ key, path, labelKey, namespace }) => ({
      key,
      path,
      label: namespace ? tGlobal(labelKey, { ns: namespace }) : t(labelKey),
    })),
  ];
  return (
    <div className='flex shrink-0 flex-wrap items-center gap-2 border-b bg-card px-3 py-2'>
      <nav
        aria-label={t('nav.center')}
        className='flex min-w-0 flex-1 gap-1 overflow-x-auto'
      >
        {sources.map((source) => (
          <Link
            key={source.key}
            to={source.path}
            aria-current={source.key === box ? 'page' : undefined}
            className={cn(
              'inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1 text-sm whitespace-nowrap text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground',
              source.key === box &&
                'bg-accent font-medium text-accent-foreground',
            )}
          >
            {source.label}
            <BoxCount {...totalsOf(groups, source.key)} />
          </Link>
        ))}
      </nav>
      <ApprovalFlowFilter
        loading={groups === undefined}
        options={groupsOf(groups, box).map((group) => ({
          key: group.approvalKey,
          label: group.name,
          count: group.count,
        }))}
        value={search.get('approval') ?? ''}
        onValueChange={(value) =>
          setSearch(value ? { approval: value } : {}, { replace: false })
        }
      />
      <ButtonLink to={startPath()}>{t('center.start.action')}</ButtonLink>
    </div>
  );
}
