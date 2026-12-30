import { usePageBreadcrumb, useToaster } from '@nocobase/app-client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Ellipsis, History, Loader, Tag, Trash2 } from 'lucide-react';
import { useCallback, useMemo, useState, type ReactElement } from 'react';
import { useNavigate, useParams } from 'react-router';

import { Button } from '#components/ui/button';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '#components/ui/dropdown-menu';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '#components/ui/empty';
import { Skeleton } from '#components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '#components/ui/tabs';
import { DocumentsTable } from './documents-table.js';
import { useApprovalSlots } from '#extensions/slots';
import { useFunctionTitle } from '#hooks/use-function-title';
import { useFlowAccess } from '#hooks/use-flow-access';
import { useManagementApi } from '#hooks/use-management-api';
import { useRoleTitle } from '#hooks/use-role-title';
import { errorMessage, errorStatus } from '#lib/errors';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import { packageText } from '#lib/package-text';
import { ApprovalMark } from '#components/approval-mark';
import {
  DeleteApprovalDialog,
  DesignerHeaderLayout,
  documentFieldTitle,
  VersionSwitcher,
} from '../../designer/index.js';
import { FieldsTable } from '../../designer/fields-table.js';
import { DesignerTitle } from '../../designer/header.js';
import { NotificationsOverview } from './version-overviews.js';
import { readDocumentModel } from '../../../shared/definition.js';
import type { ApprovalInfo, Flow } from '../../../shared/definition/types.js';
import type { HookManifest } from '../../../shared/hook-manifest.js';
import type { ApprovalVersionView } from '../../../shared/management-views.js';
import { ADMIN_FLOWS_PATH, designerPath, type DesignerTab } from './paths.js';
import { useApprovalEnabled } from './use-approval-settings.js';
import { VersionBasicTab } from './version-basic-tab.js';
import { VersionEventsTab } from './version-events-tab.js';
import { VersionFlowTab } from './version-flow-tab.js';
import { VersionHistoryDrawer } from './version-history-drawer.js';

/** The tabs of the Approvals Pro designer, without anything that changes a definition. */
const TABS = [
  'basic',
  'fields',
  'flow',
  'notifications',
  'events',
  'items',
] as const satisfies readonly DesignerTab[];
type Tab = (typeof TABS)[number];

const NO_HOOKS: HookManifest = [];
const NO_FILES: Readonly<Record<string, string>> = {};

/** A version in the link: `3` or `v3`. Anything else names no version. */
function parseVersion(param: string | undefined): number | undefined {
  if (param === undefined) return undefined;
  return /^v?[1-9]\d*$/.test(param)
    ? Number(param.replace(/^v/, ''))
    : Number.NaN;
}

/** A missing approval or version stays missing: only a failure that may pass is tried again. */
const retryUnlessMissing = (count: number, error: unknown): boolean =>
  errorStatus(error) !== 404 && count < 3;

function PageMessage({
  title,
  description,
}: {
  readonly title: string;
  readonly description?: string;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const navigate = useNavigate();
  return (
    <div className='mx-auto w-full max-w-5xl p-6'>
      <Empty className='border'>
        <EmptyHeader>
          <EmptyTitle>{title}</EmptyTitle>
          {description ? (
            <EmptyDescription>{description}</EmptyDescription>
          ) : null}
        </EmptyHeader>
        <EmptyContent>
          <Button
            onClick={() => void navigate(ADMIN_FLOWS_PATH)}
            variant='outline'
          >
            {t('admin.designer.back')}
          </Button>
        </EmptyContent>
      </Empty>
    </div>
  );
}

function CommunityVersionViewer({
  flowKey,
  versionParam,
  tabParam,
}: {
  readonly flowKey: string;
  readonly versionParam?: string;
  readonly tabParam?: string;
}): ReactElement {
  const { t, i18n } = useApprovalFlowsTranslation();
  const api = useManagementApi();
  const access = useFlowAccess();
  const toaster = useToaster();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const roleTitle = useRoleTitle();

  const overviewQuery = useQuery({
    queryKey: ['approvalFlows', 'overview', flowKey],
    queryFn: () => api.overview(flowKey),
    retry: retryUnlessMissing,
  });

  const versionsQuery = useQuery({
    queryKey: ['approvalFlows', 'versions', flowKey],
    queryFn: () => api.versions(flowKey),
  });

  usePageBreadcrumb(
    useMemo(
      () => [
        { label: t('nav.admin'), to: ADMIN_FLOWS_PATH },
        { label: overviewQuery.data?.name ?? flowKey },
      ],
      [t, overviewQuery.data?.name, flowKey],
    ),
  );

  const requestedNo = parseVersion(versionParam);
  const targetNo = requestedNo ?? overviewQuery.data?.currentVersion?.no;
  const validTarget =
    typeof targetNo === 'number' && Number.isInteger(targetNo);

  const versionQuery = useQuery({
    queryKey: ['approvalFlows', 'version', flowKey, targetNo],
    queryFn: () => api.version(flowKey, targetNo!),
    enabled: validTarget,
    retry: retryUnlessMissing,
  });

  const [activating, setActivating] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const DeleteDialog = useApprovalSlots().deleteDialog ?? DeleteApprovalDialog;
  const historyOpen = drawerOpen || tabParam === 'versions';

  const version = versionQuery.data;
  const overview = overviewQuery.data;
  const hooks = version?.hookManifest ?? NO_HOOKS;
  const functionTitle = useFunctionTitle(
    hooks.some((item) => item.detectedEffects.functions.length > 0),
  );
  const files = version?.files ?? NO_FILES;
  const text = useMemo(
    () => packageText(files, i18n.language),
    [files, i18n.language],
  );
  const fieldTitles = useMemo(() => {
    const titles = new Map<string, string>();
    for (const field of readDocumentModel(files['model.json'])?.fields ?? [])
      if (typeof field?.name === 'string')
        titles.set(field.name, documentFieldTitle(text, field, field.name));
    return titles;
  }, [files, text]);
  const fieldTitle = useCallback(
    (name: string) => fieldTitles.get(name) ?? name,
    [fieldTitles],
  );
  const flowSwitch = useApprovalEnabled(overview, async (target) => {
    await api.activate(flowKey, target.no, target.revision, true);
    await queryClient.invalidateQueries({ queryKey: ['approvalFlows'] });
  });
  const currentTab: Tab = TABS.includes(tabParam as Tab)
    ? (tabParam as Tab)
    : 'flow';

  if (overviewQuery.error)
    return (
      <PageMessage
        description={errorMessage(t, overviewQuery.error)}
        title={
          errorStatus(overviewQuery.error) === 404
            ? t('admin.designer.notFound')
            : t('admin.designer.failed')
        }
      />
    );
  if (requestedNo !== undefined && !validTarget)
    return (
      <PageMessage
        title={t('admin.versionPage.invalidVersion', {
          version: versionParam,
        })}
      />
    );
  if (overview && requestedNo === undefined && !overview.currentVersion)
    return (
      <PageMessage
        description={t('admin.versionPage.noVersionHint')}
        title={t('admin.versionPage.noVersion')}
      />
    );
  if (versionQuery.error)
    return (
      <PageMessage
        description={
          errorStatus(versionQuery.error) === 404
            ? undefined
            : errorMessage(t, versionQuery.error)
        }
        title={
          errorStatus(versionQuery.error) === 404
            ? t('admin.versionPage.invalidVersion', { version: targetNo })
            : t('admin.versionPage.versionFailed')
        }
      />
    );
  if (!overview || !version || access.loading)
    return (
      <div className='flex flex-col gap-4 p-6'>
        <Skeleton className='h-12 w-80' />
        <Skeleton className='h-96' />
      </div>
    );

  let parsedFlow: Flow | undefined;
  try {
    const value = JSON.parse(version.files['flow.json'] ?? '') as Flow | null;
    parsedFlow = Array.isArray(value?.nodes) ? value : undefined;
  } catch {
    parsedFlow = undefined;
  }
  let info: ApprovalInfo | undefined;
  try {
    const value = JSON.parse(
      version.files['approval.json'] ?? '',
    ) as ApprovalInfo | null;
    info =
      value && typeof value === 'object' && !Array.isArray(value)
        ? value
        : undefined;
  } catch {
    info = undefined;
  }

  const handleActivate = async (target: ApprovalVersionView): Promise<void> => {
    if (activating) return;
    setActivating(true);
    try {
      await api.activate(flowKey, target.no, target.revision);
      await queryClient.invalidateQueries({ queryKey: ['approvalFlows'] });
      toaster.show({
        type: 'success',
        title: t('admin.versionPage.versions.activated', { no: target.no }),
      });
    } catch (error) {
      toaster.show({ type: 'error', title: errorMessage(t, error) });
    } finally {
      setActivating(false);
    }
  };

  const tabs = TABS.filter((item) => item !== 'items' || access.documents);
  const name = info?.name ? text(info.name) : overview.name;
  const category = info?.category?.trim() ? text(info.category.trim()) : '';
  const allVersions = versionsQuery.data?.data ?? [];
  const hasDocuments =
    overview.inFlight > 0 ||
    Boolean(overview.currentVersion?.referenced) ||
    overview.otherVersions.some((item) => item.referenced);
  const enablingCurrent = Boolean(version.current && !overview.enabled);
  const showPrimaryAction =
    access.publish && (!version.current || !overview.enabled);

  return (
    <div className='flex min-h-full flex-col gap-3 p-4 md:p-6'>
      <div className='flex flex-col gap-2'>
        <DesignerHeaderLayout
          icon={<ApprovalMark name={name} icon={info?.icon} size='lg' />}
          title={<DesignerTitle>{name}</DesignerTitle>}
          badges={
            <>
              <VersionSwitcher
                versions={allVersions}
                selected={allVersions.find((item) => item.no === version.no)}
                versionNo={version.no}
                frozen={Boolean(version.frozen || version.firstUsedAt)}
                approvalEnabled={overview.enabled}
                onSelect={(no) =>
                  void navigate(designerPath(flowKey, no, currentTab))
                }
              />
              {showPrimaryAction ? (
                <Button
                  size='sm'
                  disabled={activating || flowSwitch.busy}
                  className='gap-1.5'
                  onClick={() => {
                    if (enablingCurrent) {
                      void flowSwitch.change(true);
                      return;
                    }
                    void handleActivate(version);
                  }}
                >
                  {activating || flowSwitch.busy ? (
                    <Loader aria-hidden className='size-3.5 animate-spin' />
                  ) : null}
                  <span>
                    {t(
                      enablingCurrent
                        ? 'admin.versionPage.enable'
                        : 'admin.versionPage.versions.activate',
                    )}
                  </span>
                </Button>
              ) : null}
            </>
          }
          meta={
            category ? (
              <span className='inline-flex h-6 items-center gap-1 text-xs text-muted-foreground'>
                <Tag aria-hidden className='size-3' />
                {category}
              </span>
            ) : null
          }
          actions={
            <>
              <Button
                variant='outline'
                size='sm'
                onClick={() => setDrawerOpen(true)}
              >
                <History aria-hidden />
                {t('admin.versionPage.versions.history')}
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      variant='outline'
                      size='icon-sm'
                      aria-label={t('admin.list.menu.label', { name })}
                    />
                  }
                >
                  <Ellipsis aria-hidden />
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end' className='w-56'>
                  <DropdownMenuCheckboxItem
                    switchIndicator
                    checked={overview.enabled}
                    disabled={!access.publish || flowSwitch.busy}
                    onCheckedChange={(checked) =>
                      void flowSwitch.change(checked)
                    }
                    closeOnClick={
                      !overview.enabled &&
                      overview.currentVersion?.state === 'pendingActivation'
                    }
                  >
                    {t('admin.versionPage.flowSwitch')}
                  </DropdownMenuCheckboxItem>
                  {access.remove ? (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        variant='destructive'
                        disabled={hasDocuments}
                        onClick={() => setDeleteOpen(true)}
                      >
                        <Trash2 aria-hidden />
                        {t('admin.basic.delete')}
                      </DropdownMenuItem>
                      {hasDocuments ? (
                        <p className='px-2 py-1 text-xs text-muted-foreground'>
                          {t('admin.basic.deleteReferenced')}
                        </p>
                      ) : null}
                    </>
                  ) : null}
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          }
        />
      </div>
      <Tabs
        value={currentTab}
        onValueChange={(value) =>
          void navigate(designerPath(flowKey, version.no, value as Tab))
        }
        className='overflow-x-auto shadow-[inset_0_-1px_0_0_var(--border)]'
      >
        <TabsList variant='line' className='w-max gap-4'>
          {tabs.map((item) => (
            <TabsTrigger key={item} value={item} className='px-0'>
              {t(`admin.tabs.${item}`)}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <div className='flex flex-1 flex-col'>
        {currentTab === 'basic' ? (
          <VersionBasicTab
            flowKey={flowKey}
            version={version}
            info={info}
            timeZone={overview.timeZone}
            flow={parsedFlow}
            fallbackName={overview.name}
            text={text}
            language={i18n.language}
            roleTitle={roleTitle}
          />
        ) : currentTab === 'fields' ? (
          <FieldsTable
            files={version.files}
            text={text}
            language={i18n.language}
          />
        ) : currentTab === 'flow' ? (
          <VersionFlowTab
            flow={parsedFlow}
            files={version.files}
            env={version.env}
            text={text}
            roleTitle={roleTitle}
            fieldTitle={fieldTitle}
            functionTitle={functionTitle}
            hooks={hooks}
          />
        ) : currentTab === 'events' ? (
          <VersionEventsTab
            key={version.id}
            flow={parsedFlow}
            env={version.env}
            items={hooks}
            files={version.files}
            text={text}
            fieldTitle={fieldTitle}
            functionTitle={functionTitle}
          />
        ) : currentTab === 'notifications' ? (
          <NotificationsOverview
            approvalKey={flowKey}
            approvalName={name}
            versionNo={version.no}
            files={version.files}
            flow={parsedFlow}
            text={text}
          />
        ) : access.documents ? (
          <DocumentsTable approvalKey={flowKey} />
        ) : null}
      </div>
      <VersionHistoryDrawer
        flowKey={flowKey}
        versions={allVersions}
        versionNo={version.no}
        approvalEnabled={overview.enabled}
        open={historyOpen}
        onOpenChange={(next) => {
          setDrawerOpen(next);
          if (!next && tabParam === 'versions') {
            void navigate(designerPath(flowKey, version.no, 'flow'), {
              replace: true,
            });
          }
        }}
        onView={(no) => void navigate(designerPath(flowKey, no, currentTab))}
        onActivate={handleActivate}
      />
      {access.remove ? (
        <DeleteDialog
          flowKey={flowKey}
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
        />
      ) : null}
    </div>
  );
}

/**
 * Coarse-grained `VersionWorkbenchSlot`: renders the registered Pro designer workbench when the commercial extension is
 * installed, or the community version page with the designer's tabs, read-only, otherwise.
 */
export default function VersionPageContent(): ReactElement {
  const approvalClientSlots = useApprovalSlots();
  const { key = '', version, tab } = useParams();
  const CustomWorkbench = approvalClientSlots.versionWorkbench;
  if (CustomWorkbench) {
    return (
      <CustomWorkbench
        documents={<DocumentsTable approvalKey={key} />}
        flowKey={key}
        tabParam={tab}
        versionParam={version}
      />
    );
  }
  return (
    <CommunityVersionViewer
      flowKey={key}
      tabParam={tab}
      versionParam={version}
    />
  );
}
