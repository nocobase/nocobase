/**
 * The notifications of a version on the community version page: the designer's table, shown as it is. The community
 * engine sends every event through its default channels, so a version that sets its own says they wait for Approvals Pro.
 */
import { useQuery } from '@tanstack/react-query';
import type { ReactElement } from 'react';

import { Card, CardContent } from '#components/ui/card';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import { useManagementApi } from '#hooks/use-management-api';
import { NOTICE_TEMPLATES_KEY } from '#lib/management-api';
import type { PackageText } from '#lib/package-text';
import {
  NoticeTable,
  parseFile,
  PERMISSIONS_FILE,
} from '../../designer/index.js';
import type {
  FieldPermissions,
  Flow,
  FlowNode,
} from '../../../shared/definition/types.js';
import {
  noticeEvents,
  NOTIFICATIONS_FILE,
  ownsNoticeDefaults,
} from '../../../shared/notifications/templates.js';

/** The steps a field permission is set for, in the order the flow reaches them: approving, handling and copying. */
function permissionSteps(nodes: readonly FlowNode[]): FlowNode[] {
  return nodes.flatMap((node) =>
    node.type === 'branch'
      ? (node.branches ?? []).flatMap((branch) => permissionSteps(branch.nodes))
      : ['approve', 'handle', 'cc'].includes(node.type)
        ? [node]
        : [],
  );
}

/**
 * The events the community engine notifies of, in the order an approval meets them: those it has built-in texts for,
 * as it registers them for sending. The others, such as reminders, come with Approvals Pro.
 */
const EVENTS = noticeEvents.filter(ownsNoticeDefaults);

/** Whether the version sets channels of its own, in `notifications.json` or on a step. */
function customizesNotifications(
  files: Readonly<Record<string, string>>,
  flow: Flow | undefined,
): boolean {
  const steps = flow ? permissionSteps(flow.nodes) : [];
  if (
    steps.some(
      (node) => node.notifications && Object.keys(node.notifications).length,
    )
  )
    return true;
  const raw = files[NOTIFICATIONS_FILE];
  if (!raw) return false;
  try {
    const value = JSON.parse(raw) as Record<string, unknown> | null;
    return Boolean(
      value && Object.keys(value).some((key) => key !== '$schema'),
    );
  } catch {
    return true;
  }
}

export function NotificationsOverview({
  approvalKey,
  approvalName,
  versionNo,
  files,
  flow,
  text,
}: {
  readonly approvalKey: string;
  readonly approvalName: string;
  readonly versionNo: number;
  readonly files: Readonly<Record<string, string>>;
  readonly flow: Flow | undefined;
  readonly text: PackageText;
}): ReactElement {
  const { t, i18n } = useApprovalFlowsTranslation();
  const api = useManagementApi();
  // The application's own templates, which notifications use when the version sets none, so the text shown is sent.
  const templates = useQuery({
    queryKey: NOTICE_TEMPLATES_KEY,
    queryFn: () => api.noticeTemplates(),
    select: (noticeTemplates) => ({ roles: [], noticeTemplates }),
  });
  return (
    <section
      aria-labelledby='approval-notifications-heading'
      className='grid min-w-0 gap-3'
    >
      <h2
        id='approval-notifications-heading'
        className='text-lg font-semibold tracking-tight'
      >
        {t('admin.notice.heading')}
      </h2>
      {customizesNotifications(files, flow) ? (
        <p className='rounded-md border border-dashed px-3 py-2 text-sm text-muted-foreground'>
          {t('admin.flowView.notifications.customized')}
        </p>
      ) : null}
      <Card>
        <CardContent>
          <NoticeTable
            approvalKey={approvalKey}
            approvalName={approvalName}
            versionNo={versionNo}
            files={files}
            flow={flow}
            language={i18n.language}
            text={text}
            permissions={parseFile<FieldPermissions>(files[PERMISSIONS_FILE])}
            events={EVENTS}
            options={templates}
          />
        </CardContent>
      </Card>
    </section>
  );
}
