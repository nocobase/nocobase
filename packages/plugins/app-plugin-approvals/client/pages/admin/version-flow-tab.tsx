/**
 * The flow tab of the community version page (ui.md 5.4–5.5): the designer's workspace with the diagram and the node
 * list, the chosen node's settings beside them, or in a sheet where there is no room for both, and the events of the
 * whole flow, read-only. Only people can be changed here: a step's in its panel, and one person at every step from the
 * node list. The node and the view are kept in the link (`?node=`, `?view=list`, `?view=events`) the way the designer
 * keeps them.
 */
import { useQuery } from '@tanstack/react-query';
import { cn } from 'cn';
import { Info, List, Repeat, Workflow, Zap } from 'lucide-react';
import {
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactElement,
} from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';

import { useToaster } from '@nocobase/app-client';
import { Button } from '#components/ui/button';
import { Sheet, SheetContent, SheetTitle } from '#components/ui/sheet';
import { useApprovalSlots } from '#extensions/slots';
import { errorMessage } from '#lib/errors';
import { FlowDiagram } from '#components/flow-diagram/flow-diagram';
import { useIsMobile } from '#hooks/use-mobile';
import { useManagementApi } from '#hooks/use-management-api';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import { versionPermissions } from '#lib/flow-describe';
import type { PackageText } from '#lib/package-text';
import {
  DETAIL_SHEET_STYLE,
  findNode,
  FlowListView,
  FlowWorkspace,
  HookCount,
  HookEvents,
  ModifiedBadge,
  namedPeople,
  PeopleEditingContext,
  peopleSteps,
  ReplacePeopleDialog,
  stepPeople,
  placedNodes,
  useDesignerWorkspace,
} from '../../designer/index.js';
import { ReadOnlyNodePanel } from '../../designer/read-only-node-panel.js';
import type { Flow, HookManifestItem } from '../../../shared/definition.js';
import type { ApprovalEnvView } from '../../../shared/management-views.js';
import { isSheetEntry, SHEET_ENTRY } from './paths.js';

type View = 'graph' | 'list' | 'events';

function StartInitiatorCount({
  flowKey,
  versionNo,
  versionRevision,
  flow,
  env,
}: {
  readonly flowKey: string;
  readonly versionNo: number;
  readonly versionRevision: number;
  readonly flow: Flow;
  readonly env: ApprovalEnvView | undefined;
}): ReactElement | null {
  const { t } = useApprovalFlowsTranslation();
  const api = useManagementApi();
  const step = stepPeople(flow, env, 'start');
  const all = Boolean(step?.everyone);
  const empty = !all && !(step?.current.length ?? 0);
  const count = useQuery({
    queryKey: [
      'approvalFlows',
      'initiators',
      flowKey,
      versionNo,
      versionRevision,
    ],
    queryFn: () => api.initiators(flowKey, versionNo),
    enabled: !all && !empty,
  });
  if (all || empty) return null;
  return (
    <p
      className='rounded-lg bg-muted px-2.5 py-2 text-sm'
      aria-live='polite'
      data-slot='start-initiator-count'
    >
      {count.data
        ? t('admin.start.canStart', { count: count.data.meta.total })
        : t('admin.start.canStartPending')}
    </p>
  );
}

export function VersionFlowTab({
  flowKey,
  versionNo,
  versionRevision,
  flow,
  files,
  env,
  text,
  roleTitle,
  fieldTitle,
  functionTitle,
  hooks,
  onSheet,
}: {
  readonly flowKey?: string;
  readonly versionNo?: number;
  readonly versionRevision?: number;
  readonly flow: Flow | undefined;
  readonly files: Readonly<Record<string, string>>;
  readonly env: ApprovalEnvView | undefined;
  readonly text: PackageText;
  readonly roleTitle: (key: string) => string;
  readonly fieldTitle: (name: string) => string;
  readonly functionTitle: (name: string) => string;
  /** The version's events. */
  readonly hooks: readonly HookManifestItem[];
  /** Tells the page whether a node is open in the sheet, for its own links to a node. */
  readonly onSheet: (open: boolean) => void;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const mobile = useIsMobile();
  const { workspace, narrow } = useDesignerWorkspace(mobile);
  const editing = useContext(PeopleEditingContext);
  // Moving the panel between the card and the sheet starts it over, so it stays where it is while people are unsaved.
  const [inSheet, setInSheet] = useState(narrow);
  if (inSheet !== narrow && !editing?.dirty) setInSheet(narrow);
  const location = useLocation();
  const navigate = useNavigate();
  const [search, setSearch] = useSearchParams();
  const viewParam = search.get('view');
  const view: View =
    viewParam === 'list' || viewParam === 'events' ? viewParam : 'graph';
  const requested = search.get('node') ?? undefined;
  const placed = requested && flow ? findNode(flow, requested) : undefined;
  // A branch and the end have no row of their own in the list, so the list falls back to the start the way the designer
  // does. A sheet opens only for a chosen node.
  const selected: string | undefined =
    requested &&
    (requested === 'start' ||
      (requested === 'end' && view !== 'list') ||
      (placed && (view !== 'list' || placed.node.type !== 'branch')))
      ? requested
      : inSheet
        ? undefined
        : 'start';
  const update = (
    change: (next: URLSearchParams) => void,
    options: { replace: boolean; state?: unknown } = { replace: true },
  ): void =>
    setSearch((current) => {
      const next = new URLSearchParams(current);
      change(next);
      return next;
    }, options);
  const select = (key: string | undefined): void => {
    // Without a node in the link the start is already shown beside the flow.
    if (!key || key === (requested ?? (inSheet ? undefined : 'start'))) return;
    const opens = inSheet && !selected;
    update(
      (next) => next.set('node', key),
      // The sheet has an entry of its own, so Back closes it; another node takes over that entry.
      opens || (inSheet && isSheetEntry(location.state))
        ? { replace: !opens, state: SHEET_ENTRY }
        : { replace: true },
    );
  };
  // Every way of closing the sheet is a navigation, so the page asks about unsaved people first.
  const close = (): void => {
    if (!selected) return;
    // Replacing the entry instead would leave the one below to open the sheet again on Back.
    if (isSheetEntry(location.state)) void navigate(-1);
    else update((next) => next.delete('node'));
  };
  const showView = (next: View): void =>
    update((params) => {
      if (next === 'graph') params.delete('view');
      else params.set('view', next);
      // The events cover the whole flow, without a step beside them, and a sheet belongs to the view it opened on.
      if (next === 'events' || inSheet) params.delete('node');
    });

  const counts = useMemo(() => {
    let handling = 0;
    let branches = 0;
    for (const { node } of placedNodes(flow?.nodes ?? []))
      if (node.type === 'branch') branches += 1;
      else if (node.type === 'approve' || node.type === 'handle') handling += 1;
    return { handling, branches };
  }, [flow]);
  const permissions = useMemo(() => versionPermissions(files), [files]);

  const eventCount = (key: string): ReactElement => (
    <HookCount node={key} items={hooks} />
  );
  const modified = (key: string): ReactElement | null =>
    flow && stepPeople(flow, env, key)?.override ? <ModifiedBadge /> : null;

  const toaster = useToaster();
  const { nodeTypes } = useApprovalSlots();
  const [replacing, setReplacing] = useState(false);
  const steps = useMemo(
    () => (flow ? peopleSteps(t, flow, env, text, nodeTypes) : []),
    [t, flow, env, text, nodeTypes],
  );
  const replaceable = namedPeople(steps).length > 0;

  const nodePanel =
    flow && view !== 'events' && selected ? (
      <ReadOnlyNodePanel
        key={selected}
        flow={flow}
        nodeKey={selected}
        env={env}
        permissions={permissions}
        files={files}
        hooks={hooks}
        functionTitle={functionTitle}
        fieldTitle={fieldTitle}
        text={text}
        roleTitle={roleTitle}
        variant={inSheet && mobile ? 'sheet' : 'embedded'}
        showClose={inSheet}
        onClose={close}
        initiatorCount={
          selected === 'start' &&
          flowKey !== undefined &&
          versionNo !== undefined &&
          versionRevision !== undefined ? (
            <StartInitiatorCount
              flowKey={flowKey}
              versionNo={versionNo}
              versionRevision={versionRevision}
              flow={flow}
              env={env}
            />
          ) : undefined
        }
      />
    ) : undefined;

  const sheetOpen = inSheet && nodePanel !== undefined;
  useEffect(() => {
    onSheet(sheetOpen);
    return () => onSheet(false);
  }, [sheetOpen, onSheet]);

  return (
    <FlowWorkspace
      label={t('admin.versionPage.tabs.flow')}
      workspace={workspace}
      views={[
        {
          value: 'graph',
          icon: <Workflow aria-hidden />,
          label: t('admin.designerView.graph'),
        },
        {
          value: 'list',
          icon: <List aria-hidden />,
          label: t('admin.designerView.list'),
        },
        {
          value: 'events',
          icon: <Zap aria-hidden />,
          label: t('admin.tabs.events'),
        },
      ]}
      view={view}
      onView={showView}
      hint={
        view === 'graph'
          ? t('admin.designerView.counts', counts)
          : view === 'list'
            ? t('admin.designerView.listHint')
            : null
      }
      beside={!narrow}
      panel={inSheet ? undefined : nodePanel}
    >
      {view === 'events' ? (
        <HookEvents
          flow={flow}
          env={env}
          items={hooks}
          files={files}
          text={text}
          fieldTitle={fieldTitle}
          functionTitle={functionTitle}
        />
      ) : !flow ? (
        <p className='p-6 text-sm text-destructive'>
          {t('admin.designerView.unreadable')}
        </p>
      ) : view === 'list' ? (
        <FlowListView
          flow={flow}
          env={env}
          text={text}
          selected={selected}
          onSelect={select}
          roleTitle={roleTitle}
          fieldTitle={fieldTitle}
          {...(hooks.length ? { events: eventCount } : {})}
          peopleMark={modified}
          actions={
            editing?.editable && replaceable ? (
              <Button
                size='sm'
                variant='outline'
                disabled={editing.dirty}
                title={
                  editing.dirty
                    ? t('admin.environmentPeople.finishEditing')
                    : undefined
                }
                onClick={() => setReplacing(true)}
              >
                <Repeat aria-hidden />
                {t('admin.environmentPeople.replace')}
              </Button>
            ) : null
          }
        />
      ) : (
        <div className='relative flex flex-col'>
          <FlowDiagram
            flow={flow}
            env={env}
            text={text}
            selected={selected}
            onSelect={select}
            roleTitle={roleTitle}
            fieldTitle={fieldTitle}
            endSelectable
            decorations={{
              badges: (key) => (
                <>
                  {modified(key)}
                  {eventCount(key)}
                </>
              ),
            }}
          />
          <p className='flex items-start gap-2 border-t bg-card px-3.5 py-2.5 text-xs text-muted-foreground'>
            <Info aria-hidden className='mt-px size-3.5 shrink-0' />
            {t('admin.designerView.systemSteps')}
          </p>
        </div>
      )}
      {editing ? (
        <ReplacePeopleDialog
          steps={steps}
          open={replacing}
          onOpenChange={setReplacing}
          onReplace={async (patch, from, to) => {
            try {
              await editing.save(patch);
              toaster.show({
                type: 'success',
                title: t('admin.environmentPeople.replaced', {
                  from: from.nickname,
                  to: to.nickname,
                }),
              });
              return true;
            } catch (error) {
              toaster.show({ type: 'error', title: errorMessage(t, error) });
              return false;
            }
          }}
        />
      ) : null}
      <Sheet
        open={sheetOpen}
        modal={mobile}
        // Beside the sheet of a narrow desktop the flow stays in use: choosing another node shows that one instead.
        disablePointerDismissal={!mobile}
        // The sheet's own history entry already makes Back close it.
        backDismiss={false}
        onOpenChange={(open) => {
          if (!open) close();
        }}
      >
        <SheetContent
          side={mobile ? 'bottom' : 'right'}
          showOverlay={mobile}
          showCloseButton={false}
          style={mobile ? undefined : DETAIL_SHEET_STYLE}
          className={cn(
            'flex flex-col gap-0 p-0',
            mobile
              ? 'max-h-[88vh] rounded-t-xl'
              : 'max-h-dvh data-[side=right]:w-full',
          )}
        >
          <SheetTitle className='sr-only'>{t('admin.tabs.flow')}</SheetTitle>
          {inSheet ? nodePanel : null}
        </SheetContent>
      </Sheet>
    </FlowWorkspace>
  );
}
