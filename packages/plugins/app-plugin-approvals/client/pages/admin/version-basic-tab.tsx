/**
 * Basic info tab of the community version page: read-only approval identity and start entry instructions
 * alongside the Approval Center entry preview and a compact read-only initiator summary linking to the Flow tab.
 */
import { useQuery } from '@tanstack/react-query';
import type { ReactElement } from 'react';

import { Badge } from '#components/ui/badge';
import { ApprovalMark } from '../../components/approval-mark.js';
import {
  BasicInformationLayout,
  InitiatorSummaryFooter,
  StartEntryPreview,
  stepPeople,
} from '../../designer/index.js';
import { useFlowDescribers } from '../../hooks/use-flow-describers.js';
import { useManagementApi } from '../../hooks/use-management-api.js';
import { scopeSummary } from '../../lib/flow-describe.js';
import { useApprovalFlowsTranslation } from '../../lib/i18n.js';
import type { PackageText } from '../../lib/package-text.js';
import type { ApprovalInfo, Flow } from '../../../shared/definition.js';
import type { ApprovalVersionDetail } from '../../../shared/management-views.js';

export function VersionBasicTab({
  flowKey,
  version,
  info,
  flow,
  fallbackName,
  text,
  roleTitle,
  canEditPeople,
  onOpenInitiators,
}: {
  readonly flowKey: string;
  readonly version: ApprovalVersionDetail;
  /** `approval.json`, undefined when it cannot be read. */
  readonly info: ApprovalInfo | undefined;
  readonly flow: Flow | undefined;
  /** The name the list shows when `approval.json` names none. */
  readonly fallbackName: string;
  readonly text: PackageText;
  readonly roleTitle: (key: string) => string;
  /** Whether initiators can currently be edited for this environment in the Flow tab. */
  readonly canEditPeople: boolean;
  /** Opens the Flow tab directly on the Applicant (`start`) node. */
  readonly onOpenInitiators: () => void;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const api = useManagementApi();
  const flowDescribers = useFlowDescribers();
  const start = flow && stepPeople(flow, version.env, 'start');
  const all = Boolean(start?.everyone);
  const empty = Boolean(flow && !all && !start?.current.length);
  const count = useQuery({
    queryKey: [
      'approvalFlows',
      'initiators',
      flowKey,
      version.no,
      version.revision,
    ],
    queryFn: () => api.initiators(flowKey, version.no),
    enabled: Boolean(flow) && !all && !empty,
  });

  if (!info) {
    return (
      <BasicInformationLayout
        description={t('admin.basic.entryDescriptionReadOnly')}
      >
        <p className='text-sm text-destructive'>
          {t('admin.basic.unreadable')}
        </p>
      </BasicInformationLayout>
    );
  }

  const name = info.name ? text(info.name) : fallbackName;
  const rawCategory = info.category?.trim() ?? '';
  const category = rawCategory ? text(rawCategory) : '';
  const description = info.description ? text(info.description) : '';

  const initiatorFooter = flow ? (
    <InitiatorSummaryFooter
      empty={empty}
      summary={
        all
          ? t('admin.basic.initiatorsSummaryAll')
          : empty
            ? t('admin.basic.initiatorsSummaryEmpty')
            : (() => {
                const scopeText = scopeSummary(
                  t,
                  version.env,
                  'start',
                  roleTitle,
                  start?.current ?? [],
                  flowDescribers,
                );
                return count.data
                  ? t('admin.basic.initiatorsSummaryWithCount', {
                      scope: scopeText,
                      count: count.data.meta.total,
                    })
                  : t('admin.basic.initiatorsSummary', { scope: scopeText });
              })()
      }
      actionLabel={
        !canEditPeople
          ? t('admin.basic.initiatorsViewInFlow')
          : empty
            ? t('admin.basic.initiatorsSetInFlow')
            : t('admin.basic.initiatorsEditInFlow')
      }
      onAction={onOpenInitiators}
    />
  ) : undefined;

  return (
    <BasicInformationLayout
      description={t('admin.basic.entryDescriptionReadOnly')}
      headerAction={
        <Badge variant='secondary'>{t('admin.basic.readOnly')}</Badge>
      }
      preview={
        <StartEntryPreview
          name={name}
          icon={info.icon}
          description={description.trim()}
          category={category}
          footer={initiatorFooter}
        />
      }
    >
      <div className='grid gap-4'>
        <div className='flex items-center gap-3'>
          <ApprovalMark name={name} icon={info.icon} />
          <div className='min-w-0'>
            <div className='truncate text-sm font-semibold'>{name}</div>
            <div className='text-xs text-muted-foreground'>
              {category
                ? t('admin.basic.categoryValue', { category })
                : t('admin.basic.previewUncategorized')}
            </div>
          </div>
        </div>
        <div className='grid gap-1.5'>
          <h3
            id='approval-guide-heading'
            className='text-xs font-medium text-muted-foreground'
          >
            {t('admin.basic.applicantGuide')}
          </h3>
          <div
            role='group'
            aria-labelledby='approval-guide-heading'
            className={
              description.trim()
                ? 'text-sm break-words whitespace-pre-wrap'
                : 'text-sm text-muted-foreground'
            }
          >
            {description.trim() || t('admin.basic.noDescription')}
          </div>
        </div>
      </div>
    </BasicInformationLayout>
  );
}
