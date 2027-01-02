import { usePageBreadcrumb, useToaster } from '@nocobase/app-client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, Ellipsis, History, Loader, Tag, Trash2 } from 'lucide-react';
import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import {
  Navigate,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router';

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
import {
  DeleteApprovalDialog,
  DesignerHeaderLayout,
  documentFieldTitle,
  type PeopleEditing,
  PeopleEditingContext,
  type PeopleLinkState,
  otherDraftVersions,
  PeopleNotices,
  placedNodes,
  SaveStateIndicator,
  unresolvedSteps,
  VersionSwitcher,
} from '../../designer/index.js';
import { FieldsTable } from '../../designer/fields-table.js';
import { DesignerTitle } from '../../designer/header.js';
import { useVersionConfirmation } from './use-version-confirmation.js';
import { useLeaveGuard } from '#components/leave-guard';
import { nodeName } from '#lib/flow-describe';
import {
  readDocumentModel,
  type EnvPatch,
} from '../../../shared/definition.js';
import type { ApprovalInfo, Flow } from '../../../shared/definition/types.js';
import type { HookManifest } from '../../../shared/hook-manifest.js';
import type {
  ApprovalVersionDetail,
  ApprovalVersionView,
} from '../../../shared/management-views.js';
import {
  ADMIN_FLOWS_PATH,
  designerPath,
  isSheetEntry,
  SHEET_ENTRY,
  type DesignerTab,
} from './paths.js';
import { useApprovalEnabled } from './use-approval-settings.js';
import { VersionBasicTab } from './version-basic-tab.js';
import { VersionFlowTab } from './version-flow-tab.js';
import { VersionHistoryDrawer } from './version-history-drawer.js';
import { VersionSettingsTab } from './version-settings-tab.js';

/** The tabs of the Approvals Pro designer, without anything that changes a definition; people can be changed. */
const TABS = [
  'basic',
  'fields',
  'flow',
  'settings',
  'items',
] as const satisfies readonly DesignerTab[];
type Tab = (typeof TABS)[number];

const NO_HOOKS: HookManifest = [];
const NO_FILES: Readonly<Record<string, string>> = {};
/** The text of each save state beside the title, under `admin.environmentPeople`. */
const SAVE_LABELS = {
  saved: 'autoSaved',
  saving: 'saving',
  unsaved: 'unsaved',
  failed: 'saveFailed',
} as const;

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
  const [sheetOpen, setSheetOpen] = useState(false);
  const [search] = useSearchParams();
  const location = useLocation();
  const [copying, setCopying] = useState(false);
  // A change of people is unfinished or could not be saved.
  const [dirty, setDirty] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const reportDirty = useCallback((next: boolean, failed = false): void => {
    setDirty(next);
    setSaveFailed(next && failed);
  }, []);
  const [saving, setSaving] = useState(0);
  // Every way of leaving asks first; a save on its way may still fail, and only its step can try it again.
  const unsaved = dirty || saving > 0;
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
  const confirmation = useVersionConfirmation((target) =>
    handleActivate(target),
  );
  const editedPath = location.pathname;
  const editedStep = search.get('node');
  const guard = useLeaveGuard(
    unsaved,
    // The other view of the flow keeps the same step beside it; the events have no step beside them.
    useCallback(
      (destination: { pathname?: string; search?: string }) => {
        const params = new URLSearchParams(destination.search);
        return (
          destination.pathname === editedPath &&
          params.get('view') !== 'events' &&
          params.get('node') === editedStep
        );
      },
      [editedPath, editedStep],
    ),
  );
  const live = Boolean(version?.current && overview?.enabled);
  const editable = Boolean(
    version && access.configure && !version.frozen && (!live || access.publish),
  );
  const lastSave = useRef<Promise<void>>(Promise.resolve());
  const save = useCallback(
    (patch: EnvPatch): Promise<void> => {
      const send = async (): Promise<void> => {
        if (targetNo === undefined) return;
        try {
          const queryKey = ['approvalFlows', 'version', flowKey, targetNo];
          const revision =
            queryClient.getQueryData<ApprovalVersionDetail>(queryKey)
              ?.revision ?? 0;
          const saved = await api.patchEnv(
            flowKey,
            { revision, ...patch },
            targetNo,
          );
          // The next change needs it even when the page shows another version by then and does not read this one again.
          queryClient.setQueryData<ApprovalVersionDetail>(
            queryKey,
            (current) => current && { ...current, revision: saved.revision },
          );
        } finally {
          // A refusal may mean that someone else changed or used the version meanwhile.
          await queryClient.invalidateQueries({ queryKey: ['approvalFlows'] });
        }
      };
      setSaving((count) => count + 1);
      // One change after another, each on the revision the one before left.
      const result = lastSave.current
        .then(send)
        .finally(() => setSaving((count) => count - 1));
      lastSave.current = result.catch(() => undefined);
      return result;
    },
    [api, flowKey, targetNo, queryClient],
  );
  const currentTab: Tab = TABS.includes(tabParam as Tab)
    ? (tabParam as Tab)
    : 'flow';
  const onEvents = currentTab === 'flow' && search.get('view') === 'events';
  const settingsSection =
    currentTab === 'settings' ? search.get('section') : null;
  /** The page of another version, on what this one shows. */
  const versionPath = (no: number): string =>
    `${designerPath(flowKey, no, currentTab)}${
      onEvents
        ? '?view=events'
        : settingsSection
          ? `?section=${encodeURIComponent(settingsSection)}`
          : ''
    }`;

  // Legacy redirects for moved tabs and basic-tab anchors.
  if (validTarget) {
    if (tabParam === 'events') {
      const params = new URLSearchParams(search);
      params.set('view', 'events');
      return (
        <Navigate
          replace
          to={{
            pathname: designerPath(flowKey, targetNo, 'flow'),
            search: params.toString(),
          }}
        />
      );
    }
    if (tabParam === 'notifications') {
      const params = new URLSearchParams(search);
      params.set('section', 'notifications');
      return (
        <Navigate
          replace
          to={{
            pathname: designerPath(flowKey, targetNo, 'settings'),
            search: params.toString(),
          }}
        />
      );
    }
    if (tabParam === 'display') {
      const params = new URLSearchParams(search);
      params.set('section', 'display');
      return (
        <Navigate
          replace
          to={{
            pathname: designerPath(flowKey, targetNo, 'settings'),
            search: params.toString(),
          }}
        />
      );
    }
    if (tabParam === 'basic' && location.hash === '#approval-initiators') {
      const params = new URLSearchParams(search);
      params.set('node', 'start');
      return (
        <Navigate
          replace
          to={{
            pathname: designerPath(flowKey, targetNo, 'flow'),
            search: params.toString(),
          }}
        />
      );
    }
    if (
      tabParam === 'basic' &&
      (location.hash === '#approval-display' ||
        location.hash === '#approval-prints')
    ) {
      const params = new URLSearchParams(search);
      params.set('section', 'display');
      return (
        <Navigate
          replace
          to={{
            pathname: designerPath(flowKey, targetNo, 'settings'),
            search: params.toString(),
          }}
        />
      );
    }
  }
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

  async function handleActivate(target: ApprovalVersionView): Promise<void> {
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
  }

  /** Asks to finish a change of people before a version takes new requests; false while there are any. */
  const peopleFinished = (): boolean => {
    if (unsaved)
      toaster.show({
        type: 'warning',
        title: t('admin.environmentPeople.finishEditing'),
      });
    return !unsaved;
  };

  /** Copies the version and shows the copy where the person was. */
  const copyVersion = async (): Promise<void> => {
    setCopying(true);
    try {
      const copy = await api.copyVersion(flowKey, version.no);
      await queryClient.invalidateQueries({ queryKey: ['approvalFlows'] });
      toaster.show({
        type: 'success',
        title: t('admin.environmentPeople.copied', { no: copy.no }),
      });
      const step =
        currentTab === 'basic'
          ? 'start'
          : currentTab === 'flow' && !onEvents
            ? (search.get('node') ?? 'start')
            : undefined;
      await navigate(
        {
          pathname: designerPath(flowKey, copy.no, currentTab),
          search: search.toString(),
        },
        step ? { state: { people: step } satisfies PeopleLinkState } : {},
      );
    } catch (error) {
      toaster.show({ type: 'error', title: errorMessage(t, error) });
    } finally {
      setCopying(false);
    }
  };
  // Whoever may publish changes the version in use directly, until a request has used it.
  const copyFirst =
    access.view &&
    (version.frozen
      ? access.configure || access.manageFlows
      : live && !access.publish && access.configure);
  const editing: PeopleEditing = {
    version,
    editable,
    save,
    dirty: unsaved,
    setDirty: reportDirty,
  };
  const steps = [...placedNodes(parsedFlow?.nodes ?? [])];
  const stepOrder = ['start', ...steps.map((entry) => entry.node.key)];
  const stepName = (key: string): string => {
    if (key === 'start') return t('admin.start.who');
    const node = steps.find((entry) => entry.node.key === key)?.node;
    return node ? nodeName(t, node, text) : key;
  };
  /** Opens a step from a notice, leaving the history as choosing the step on the flow does. */
  const openStep = (key: string): void => {
    const params = new URLSearchParams({ node: key });
    if (currentTab === 'flow' && search.get('view') === 'list')
      params.set('view', 'list');
    // An open sheet shows the step in its place; otherwise the step opens over the view it was chosen on.
    const entry = sheetOpen
      ? isSheetEntry(location.state)
      : currentTab === 'flow' && !onEvents && !search.get('node');
    void navigate(
      `${designerPath(flowKey, version.no, 'flow')}?${params.toString()}`,
      {
        replace: sheetOpen,
        state: {
          people: key,
          ...(entry ? SHEET_ENTRY : {}),
        } satisfies PeopleLinkState,
      },
    );
  };
  // What keeps the version from being used is said right below, with links to it.
  const unresolved = unresolvedSteps(version).length > 0;

  const tabs = TABS.filter((item) => item !== 'items' || access.documents);
  const name = info?.name ? text(info.name) : overview.name;
  const category = info?.category?.trim() ? text(info.category.trim()) : '';
  const allVersions = versionsQuery.data?.data ?? [];
  const hasDocuments =
    overview.inFlight > 0 ||
    Boolean(overview.currentVersion?.referenced) ||
    overview.otherVersions.some((item) => item.referenced);
  const saveState = saving
    ? 'saving'
    : saveFailed
      ? 'failed'
      : dirty
        ? 'unsaved'
        : 'saved';
  const enablingCurrent = Boolean(version.current && !overview.enabled);
  const showPrimaryAction =
    access.publish && (!version.current || !overview.enabled);

  return (
    <div className='flex min-h-full flex-col gap-3 p-4 md:p-6'>
      <div className='flex flex-col gap-2'>
        <DesignerHeaderLayout
          title={<DesignerTitle>{name}</DesignerTitle>}
          badges={
            editable ? (
              <SaveStateIndicator
                state={saveState}
                label={t(`admin.environmentPeople.${SAVE_LABELS[saveState]}`)}
              />
            ) : null
          }
          meta={
            <>
              <VersionSwitcher
                versions={allVersions}
                selected={allVersions.find((item) => item.no === version.no)}
                versionNo={version.no}
                frozen={Boolean(version.frozen || version.firstUsedAt)}
                approvalEnabled={overview.enabled}
                onSelect={(no) => void navigate(versionPath(no))}
              />
              {category ? (
                <span className='inline-flex h-6 items-center gap-1 text-xs text-muted-foreground'>
                  <Tag aria-hidden className='size-3' />
                  {category}
                </span>
              ) : null}
            </>
          }
          actions={
            <>
              {showPrimaryAction ? (
                <Button
                  size='sm'
                  disabled={
                    activating || flowSwitch.busy || unsaved || unresolved
                  }
                  title={
                    dirty
                      ? t('admin.environmentPeople.finishEditing')
                      : undefined
                  }
                  className='gap-1.5'
                  onClick={() => {
                    if (enablingCurrent) {
                      void flowSwitch.change(true);
                      return;
                    }
                    confirmation.ask(version);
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
                    disabled={!access.publish || flowSwitch.busy || saving > 0}
                    onCheckedChange={(checked) => {
                      if (!checked || peopleFinished())
                        void flowSwitch.change(checked);
                    }}
                    closeOnClick={
                      !overview.enabled &&
                      (dirty ||
                        overview.currentVersion?.state === 'pendingActivation')
                    }
                  >
                    {t('admin.versionPage.flowSwitch')}
                  </DropdownMenuCheckboxItem>
                  <DropdownMenuSeparator />
                  {copyFirst ? (
                    <DropdownMenuItem
                      disabled={copying}
                      onClick={() => void copyVersion()}
                    >
                      <Copy aria-hidden />
                      {t('admin.environmentPeople.copy')}
                    </DropdownMenuItem>
                  ) : null}
                  <DropdownMenuItem onClick={() => setDrawerOpen(true)}>
                    <History aria-hidden />
                    {t('admin.versionPage.versions.history')}
                  </DropdownMenuItem>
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
        <PeopleNotices
          version={version}
          order={stepOrder}
          stepName={stepName}
          // Until the versions are known, a copy could repeat a draft that exists.
          copying={copying || versionsQuery.isPending}
          onCopy={copyFirst ? () => void copyVersion() : undefined}
          onStep={openStep}
          drafts={otherDraftVersions(allVersions, version.no)}
          onOpenVersion={(no) => void navigate(versionPath(no))}
          onOpenHistory={() => setDrawerOpen(true)}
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
      <PeopleEditingContext.Provider value={editing}>
        <div className='flex flex-1 flex-col'>
          {currentTab === 'basic' ? (
            <VersionBasicTab
              flowKey={flowKey}
              version={version}
              info={info}
              flow={parsedFlow}
              fallbackName={overview.name}
              text={text}
              roleTitle={roleTitle}
              canEditPeople={editable}
              onOpenInitiators={() => openStep('start')}
            />
          ) : currentTab === 'fields' ? (
            <FieldsTable
              files={version.files}
              text={text}
              language={i18n.language}
            />
          ) : currentTab === 'flow' ? (
            <VersionFlowTab
              flowKey={flowKey}
              versionNo={version.no}
              versionRevision={version.revision}
              flow={parsedFlow}
              files={version.files}
              env={version.env}
              text={text}
              roleTitle={roleTitle}
              fieldTitle={fieldTitle}
              functionTitle={functionTitle}
              hooks={hooks}
              onSheet={setSheetOpen}
            />
          ) : currentTab === 'settings' ? (
            <VersionSettingsTab
              flowKey={flowKey}
              approvalName={name}
              version={version}
              info={info}
              flow={parsedFlow}
              text={text}
              language={i18n.language}
              timeZone={overview.timeZone}
            />
          ) : access.documents ? (
            <DocumentsTable approvalKey={flowKey} />
          ) : null}
        </div>
      </PeopleEditingContext.Provider>
      {guard.dialog}
      {confirmation.dialog}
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
        onView={(no) => void navigate(versionPath(no))}
        onActivate={(target) => {
          if (target.no !== version.no || peopleFinished())
            confirmation.ask(target);
        }}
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
 * installed, or the community version page with the designer's tabs otherwise, where only people can be changed.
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
