/**
 * The flow tab of the community version page (ui.md 5.4–5.5): the designer's workspace with the diagram and the node
 * list, the chosen node's settings beside them, and the events of the whole flow, read-only. Only people can be changed
 * here: a step's in its panel, and one person at every step from the node list. The node and the view are kept in the
 * link (`?node=`, `?view=list`, `?view=events`) the way the designer keeps them.
 */
import { Info, List, Repeat, Workflow, Zap } from 'lucide-react';
import { useContext, useMemo, useState, type ReactElement } from 'react';
import { useSearchParams } from 'react-router';

import { useToaster } from '@nocobase/app-client';
import { Button } from '#components/ui/button';
import { useApprovalSlots } from '#extensions/slots';
import { errorMessage } from '#lib/errors';
import { FlowDiagram } from '#components/flow-diagram/flow-diagram';
import { useIsMobile } from '#hooks/use-mobile';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import { versionPermissions } from '#lib/flow-describe';
import type { PackageText } from '#lib/package-text';
import {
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

type View = 'graph' | 'list' | 'events';

export function VersionFlowTab({
  flow,
  files,
  env,
  text,
  roleTitle,
  fieldTitle,
  functionTitle,
  hooks,
}: {
  readonly flow: Flow | undefined;
  readonly files: Readonly<Record<string, string>>;
  readonly env: ApprovalEnvView | undefined;
  readonly text: PackageText;
  readonly roleTitle: (key: string) => string;
  readonly fieldTitle: (name: string) => string;
  readonly functionTitle: (name: string) => string;
  /** The version's events. */
  readonly hooks: readonly HookManifestItem[];
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const mobile = useIsMobile();
  const { workspace, narrow } = useDesignerWorkspace(mobile);
  const [search, setSearch] = useSearchParams();
  const viewParam = search.get('view');
  const view: View =
    viewParam === 'list' || viewParam === 'events' ? viewParam : 'graph';
  const requested = search.get('node') ?? undefined;
  const placed = requested && flow ? findNode(flow, requested) : undefined;
  // A branch and the end have no row of their own in the list, so the list falls back to the start the way the designer does.
  const selected: string =
    requested &&
    (requested === 'start' ||
      (requested === 'end' && view !== 'list') ||
      (placed && (view !== 'list' || placed.node.type !== 'branch')))
      ? requested
      : 'start';
  const update = (change: (next: URLSearchParams) => void): void =>
    setSearch(
      (current) => {
        const next = new URLSearchParams(current);
        change(next);
        return next;
      },
      { replace: true },
    );
  const select = (key: string | undefined): void =>
    update((next) => {
      if (key && key !== 'start') next.set('node', key);
      else next.delete('node');
    });
  const showView = (next: View): void =>
    update((params) => {
      if (next === 'graph') params.delete('view');
      else params.set('view', next);
      // The events cover the whole flow, without a step beside them.
      if (next === 'events') params.delete('node');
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
  const editing = useContext(PeopleEditingContext);
  const { nodeTypes } = useApprovalSlots();
  const [replacing, setReplacing] = useState(false);
  const steps = useMemo(
    () => (flow ? peopleSteps(t, flow, env, text, nodeTypes) : []),
    [t, flow, env, text, nodeTypes],
  );
  const replaceable = namedPeople(steps).length > 0;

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
      panel={
        flow && view !== 'events' ? (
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
          />
        ) : undefined
      }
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
    </FlowWorkspace>
  );
}
