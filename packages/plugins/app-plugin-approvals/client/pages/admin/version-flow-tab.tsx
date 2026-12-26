/**
 * The flow tab of the community version page (ui.md 5.4–5.5): the designer's workspace with the diagram and the node
 * list, and the chosen node's settings beside them, all read-only. The node and the view are kept in the link
 * (`?node=`, `?view=list`) the way the designer keeps them.
 */
import { Info, List, Workflow } from 'lucide-react';
import { useCallback, useMemo, type ReactElement } from 'react';
import { useSearchParams } from 'react-router';

import { FlowDiagram } from '#components/flow-diagram/flow-diagram';
import { useIsMobile } from '#hooks/use-mobile';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import { versionPermissions } from '#lib/flow-describe';
import type { PackageText } from '#lib/package-text';
import {
  documentFieldTitle,
  findNode,
  FlowListView,
  FlowWorkspace,
  placedNodes,
  useDesignerWorkspace,
} from '../../designer/index.js';
import { ReadOnlyNodePanel } from '../../designer/read-only-node-panel.js';
import { readDocumentModel, type Flow } from '../../../shared/definition.js';
import type { ApprovalEnvView } from '../../../shared/management-views.js';

type View = 'graph' | 'list';

export function VersionFlowTab({
  flow,
  files,
  env,
  text,
  roleTitle,
}: {
  readonly flow: Flow | undefined;
  readonly files: Readonly<Record<string, string>>;
  readonly env: ApprovalEnvView | undefined;
  readonly text: PackageText;
  readonly roleTitle: (key: string) => string;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const mobile = useIsMobile();
  const { workspace, narrow } = useDesignerWorkspace(mobile);
  const [search, setSearch] = useSearchParams();
  const view: View = search.get('view') === 'list' ? 'list' : 'graph';
  const requested = search.get('node') ?? undefined;
  const placed = requested && flow ? findNode(flow, requested) : undefined;
  // A branch has no row of its own in the list, so the list falls back to the start the way the designer does.
  const selected: string =
    requested &&
    (requested === 'start' ||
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
      if (next === 'list') params.set('view', 'list');
      else params.delete('view');
    });

  const counts = useMemo(() => {
    let handling = 0;
    let branches = 0;
    for (const { node } of placedNodes(flow?.nodes ?? []))
      if (node.type === 'branch') branches += 1;
      else if (node.type === 'approve' || node.type === 'handle') handling += 1;
    return { handling, branches };
  }, [flow]);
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
  const permissions = useMemo(() => versionPermissions(files), [files]);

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
      ]}
      view={view}
      onView={showView}
      hint={
        view === 'graph'
          ? t('admin.designerView.counts', counts)
          : t('admin.designerView.listHint')
      }
      beside={!narrow}
      panel={
        flow ? (
          <ReadOnlyNodePanel
            key={selected}
            flow={flow}
            nodeKey={selected}
            env={env}
            permissions={permissions}
            fieldTitle={fieldTitle}
            text={text}
            roleTitle={roleTitle}
          />
        ) : undefined
      }
    >
      {!flow ? (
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
          />
          <p className='flex items-start gap-2 border-t bg-card px-3.5 py-2.5 text-xs text-muted-foreground'>
            <Info aria-hidden className='mt-px size-3.5 shrink-0' />
            {t('admin.designerView.systemSteps')}
          </p>
        </div>
      )}
    </FlowWorkspace>
  );
}
