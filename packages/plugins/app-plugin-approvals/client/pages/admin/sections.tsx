import {
  useApprovalSlots,
  type AdminSectionExtension,
} from '../../extensions/slots.js';
/**
 * Approval management's top tabs (ui.md 2), each its own route: approvals, those started from every flow, flows,
 * the definitions, plus commercial extension tabs (such as task handover). A tab shows only to whoever may view it;
 * the approvals tab shows the count of an extension's queue (`adminQueues`) to whoever may work through it.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useQuery } from '@tanstack/react-query';
import type { ReactElement } from 'react';
import { useNavigate } from 'react-router';

import { Badge } from '#components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '#components/ui/tabs';
import { useFlowAccess } from '#hooks/use-flow-access';
import { useManagementApi } from '#hooks/use-management-api';
import { useTaskCounts } from '#hooks/use-task-counts';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import { ADMIN_DOCUMENTS_PATH, ADMIN_FLOWS_PATH } from './paths.js';

const useAlwaysVisible = (): boolean => true;

function ExtensionTab({
  item,
}: {
  readonly item: AdminSectionExtension;
}): ReactElement {
  const { t } = useTranslation(item.namespace);
  return <TabsTrigger value={item.key}>{t(item.labelKey)}</TabsTrigger>;
}

function ExtensionVisibilityItem({
  item,
  items,
  index,
  visible,
  children,
}: {
  readonly item: AdminSectionExtension;
  readonly items: readonly AdminSectionExtension[];
  readonly index: number;
  readonly visible: readonly AdminSectionExtension[];
  readonly children: (
    visible: readonly AdminSectionExtension[],
  ) => ReactElement | null;
}): ReactElement | null {
  const useVisible = item.useVisible ?? useAlwaysVisible;
  const shown = useVisible();
  const nextVisible = shown ? [...visible, item] : visible;
  return (
    <ExtensionVisibility items={items} index={index + 1} visible={nextVisible}>
      {children}
    </ExtensionVisibility>
  );
}

function ExtensionVisibility({
  items,
  index,
  visible,
  children,
}: {
  readonly items: readonly AdminSectionExtension[];
  readonly index: number;
  readonly visible: readonly AdminSectionExtension[];
  readonly children: (
    visible: readonly AdminSectionExtension[],
  ) => ReactElement | null;
}): ReactElement | null {
  const item = items[index];
  if (!item) return children(visible);
  return (
    <ExtensionVisibilityItem
      item={item}
      items={items}
      index={index}
      visible={visible}
    >
      {children}
    </ExtensionVisibilityItem>
  );
}

/** Renders with the extension tabs the signed-in person may see, in order. */
export function VisibleAdminSections({
  children,
}: {
  readonly children: (
    visible: readonly AdminSectionExtension[],
  ) => ReactElement | null;
}): ReactElement | null {
  const { adminSections } = useApprovalSlots();
  return (
    <ExtensionVisibility items={adminSections} index={0} visible={[]}>
      {children}
    </ExtensionVisibility>
  );
}

function AdminSectionsBar({
  value,
  count,
  visibleExtensions,
}: {
  value: string;
  count?: number | null;
  visibleExtensions: readonly AdminSectionExtension[];
}): ReactElement | null {
  const { t } = useApprovalFlowsTranslation();
  const navigate = useNavigate();
  const access = useFlowAccess();
  const management = useManagementApi();
  const counts = useTaskCounts();
  const { adminQueues } = useApprovalSlots();
  const visibleCount =
    (access.view ? 1 : 0) +
    (access.documents ? 1 : 0) +
    visibleExtensions.length;
  const flows = useQuery({
    queryKey: ['approvalFlows', 'list'],
    queryFn: () => management.list(),
    enabled: count === undefined && access.view && visibleCount > 1,
  });
  if (visibleCount <= 1) return null;
  const shownCount =
    count !== undefined ? count : (flows.data?.flows.length ?? null);
  // Each queue's waiting tasks, in one badge on the documents tab.
  const waiting = adminQueues
    .filter(
      (queue) => access.manage || (access.documents && queue.visibleToViewers),
    )
    .map((queue) => ({ queue, count: counts?.[queue.box] ?? 0 }))
    .filter((entry) => entry.count > 0);
  const queueCount = waiting.reduce((sum, entry) => sum + entry.count, 0);
  const queueCountLabel = waiting.length
    ? waiting
        .map((entry) => entry.queue.badge(entry.count))
        .join(t('center.people.separator'))
    : undefined;
  return (
    <Tabs
      value={value}
      onValueChange={(next) => {
        if (next === 'documents') {
          void navigate(ADMIN_DOCUMENTS_PATH);
          return;
        }
        if (next === 'flows') {
          void navigate(ADMIN_FLOWS_PATH);
          return;
        }
        const extension = visibleExtensions.find((item) => item.key === next);
        if (extension) void navigate(extension.path);
      }}
    >
      <div className='-mx-1 max-w-full overflow-x-auto px-1'>
        <TabsList variant='line' aria-label={t('nav.admin')}>
          {access.view ? (
            <TabsTrigger value='flows'>
              {t('admin.sections.flows')}
              {shownCount !== null ? (
                <Badge
                  variant='secondary'
                  className='ml-1 h-5 min-w-5 px-1.5 tabular-nums'
                >
                  {shownCount}
                </Badge>
              ) : null}
            </TabsTrigger>
          ) : null}
          {access.documents ? (
            <TabsTrigger value='documents'>
              {t('admin.sections.documents')}
              {queueCount ? (
                <Badge
                  variant='destructive'
                  title={queueCountLabel}
                  aria-label={queueCountLabel}
                  className='ml-1 h-5 min-w-5 px-1.5 tabular-nums'
                >
                  {queueCount > 99 ? '99+' : queueCount}
                </Badge>
              ) : null}
            </TabsTrigger>
          ) : null}
          {visibleExtensions.map((item) => (
            <ExtensionTab key={item.key} item={item} />
          ))}
        </TabsList>
      </div>
    </Tabs>
  );
}

export function AdminSections({
  value,
  count,
}: {
  value: string;
  /** How many approvals there are, once the list has loaded. */
  count?: number | null;
}): ReactElement | null {
  return (
    <VisibleAdminSections>
      {(visibleExtensions) => (
        <AdminSectionsBar
          value={value}
          count={count}
          visibleExtensions={visibleExtensions}
        />
      )}
    </VisibleAdminSections>
  );
}
