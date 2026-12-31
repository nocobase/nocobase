/**
 * The flow diagram (ui.md 5.5): top to bottom from the start node with branches side by side, each step a card with
 * who takes part and what it allows, and the end. It draws a version's `flow.json` with its environment's people and
 * changes nothing. The community version page shows it read-only; the Pro designer passes `decorations` to add its
 * badges, the insert buttons and adding a branch.
 */
import { useApprovalSlots } from '../../extensions/slots.js';
import { cn } from 'cn';
import {
  Maximize,
  Minus,
  Plus,
  ShieldCheck,
  TriangleAlert,
  Users,
} from 'lucide-react';
import {
  useEffect,
  useRef,
  useMemo,
  useState,
  type DragEvent,
  type ReactElement,
  type ReactNode,
} from 'react';

import { Badge } from '#components/ui/badge';
import { Button } from '#components/ui/button';
import { useIsMobile } from '../../hooks/use-mobile.js';
import {
  nodeName,
  nodeTags,
  nodeUsers,
  peopleNames,
  recipientSummary,
  scopeSummary,
  startUsers,
} from '../../lib/flow-describe.js';
import { useApprovalFlowsTranslation } from '../../lib/i18n.js';
import { useFlowDescribers } from '../../hooks/use-flow-describers.js';
import type { PackageText } from '../../lib/package-text.js';
import {
  containerBranches,
  type NodePath,
} from '../../../shared/definition/node-paths.js';
import type {
  Branch,
  BranchNode,
  Flow,
  FlowNode,
  PluginNode,
} from '../../../shared/definition/types.js';
import { applyEnv } from '../../../shared/definition/environment.js';
import { allowsDraft } from '../../../shared/definition/types.js';
import type { ApprovalEnvView } from '../../../shared/management-views.js';
import { scopeValues } from '../../../shared/user-scope.js';
import type { ApprovalUserRef } from '../../../shared/views.js';
import type { FlowDescriber } from '../../extensions/slots.js';
import { listenForCanvasPinch } from './canvas-pinch.js';
import { Avatars, TypeChip, type StepType } from './node-visuals.js';

/** A role's active members now, when the page knows them. */
export interface FlowRoleMembers {
  readonly total: number;
  readonly people: readonly ApprovalUserRef[];
}

/** Where a badge is shown: on a step's card, on a condition's gate, or on the end. */
export type FlowBadgePlace = 'card' | 'gate' | 'end';

/** What an editor adds to the diagram; the read-only diagram has none of it. */
export interface FlowDiagramDecorations {
  /** Badges beside a step: whether it changed, its events, its problems. */
  readonly badges?: (key: string, place: FlowBadgePlace) => ReactNode;
  /** Draws the step's card as having an error. */
  readonly invalid?: (key: string) => boolean;
  /** Replaces the wire between two steps of `list` before position `at`, such as with an insert button. */
  readonly insert?: (list: NodePath, at: number) => ReactNode;
  /** Beside a condition's name, such as adding a branch. */
  readonly branchAction?: (node: BranchNode) => ReactNode;
  /** Beside a container step's name, such as adding a child step. */
  readonly containerAction?: (node: PluginNode) => ReactNode;
  /**
   * Makes a step draggable, such as to move it onto another wire; start, end and a container's children never are.
   */
  readonly drag?: (key: string) => FlowNodeDrag | undefined;
}

/** How a draggable step is dragged, and whether it is the one being dragged. */
export interface FlowNodeDrag {
  readonly dragged: boolean;
  readonly onDragStart: (event: DragEvent) => void;
  readonly onDragEnd: () => void;
}

/** The attributes that make a step's element draggable, or none. */
function dragProps(drag: FlowNodeDrag | undefined) {
  return drag
    ? {
        draggable: true,
        onDragStart: drag.onDragStart,
        onDragEnd: drag.onDragEnd,
      }
    : {};
}

export interface FlowDiagramProps {
  readonly flow: Flow;
  /** The people the version's environment chose. */
  readonly env?: ApprovalEnvView | undefined;
  /** The package's own texts, for step and branch names. */
  readonly text: PackageText;
  readonly selected?: string | undefined;
  readonly selectedBranch?: string | undefined;
  readonly onSelect: (key: string) => void;
  readonly onSelectBranch?: (nodeKey: string, branchKey: string) => void;
  /** Whether the end can be selected, for an editor that has settings there. */
  readonly endSelectable?: boolean;
  readonly roleTitle?: (key: string) => string;
  readonly roleMembers?: (key: string) => FlowRoleMembers | undefined;
  /** The titles of the form's fields, for people read from the form. */
  readonly fieldTitle?: ((name: string) => string) | undefined;
  readonly decorations?: FlowDiagramDecorations;
  readonly className?: string;
}

const MIN_ZOOM = 0.1;
const MAX_ZOOM = 1.5;
const ZOOMS = [
  MIN_ZOOM,
  0.2,
  0.3,
  0.4,
  0.5,
  0.67,
  0.7,
  0.75,
  0.9,
  1,
  1.1,
  1.25,
  MAX_ZOOM,
] as const;

function clampZoom(value: number): number {
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, value));
}

const asIs = (key: string): string => key;

interface DiagramContext {
  readonly flow: Flow;
  readonly env: ApprovalEnvView | undefined;
  readonly text: PackageText;
  readonly selected: string | undefined;
  readonly selectedBranch: string | undefined;
  readonly onSelect: (key: string) => void;
  readonly onSelectBranch:
    ((nodeKey: string, branchKey: string) => void) | undefined;
  readonly roleTitle: (key: string) => string;
  readonly roleMembers: (key: string) => FlowRoleMembers | undefined;
  readonly describers: readonly FlowDescriber[];
  readonly decorations: FlowDiagramDecorations;
  readonly mobile: boolean;
}

export function FlowDiagram({
  flow: definition,
  env,
  text,
  selected,
  selectedBranch,
  onSelect,
  onSelectBranch,
  endSelectable = false,
  roleTitle = asIs,
  roleMembers = () => undefined,
  fieldTitle,
  decorations = {},
  className,
}: FlowDiagramProps): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const mobile = useIsMobile();
  const [zoom, setZoom] = useState(1);
  const canvasRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || mobile) return;
    return listenForCanvasPinch(canvas, (factor) =>
      setZoom((current) => clampZoom(current * factor)),
    );
  }, [mobile]);
  const fit = () => {
    const canvas = canvasRef.current;
    const needed = contentRef.current?.scrollWidth;
    if (!canvas || !needed) return;
    const style = getComputedStyle(canvas);
    const width =
      canvas.clientWidth -
      parseFloat(style.paddingLeft) -
      parseFloat(style.paddingRight);
    if (width > 0) setZoom(clampZoom(width / needed));
  };
  const step = (by: 1 | -1) =>
    setZoom(
      (current) =>
        (by === 1
          ? ZOOMS.find((value) => value > current)
          : [...ZOOMS].reverse().find((value) => value < current)) ?? current,
    );
  const flow = useMemo(() => applyEnv(definition, env), [definition, env]);
  const context: DiagramContext = {
    flow,
    env,
    text,
    selected,
    selectedBranch,
    onSelect,
    onSelectBranch,
    roleTitle,
    roleMembers,
    describers: useFlowDescribers(fieldTitle),
    decorations,
    mobile,
  };
  return (
    <section
      aria-label={t('admin.flowView.diagram.label')}
      className={cn('relative', className)}
    >
      {!mobile ? (
        <div
          role='group'
          aria-label={t('admin.flowView.diagram.zoom')}
          className='absolute top-3 left-3 z-10 inline-flex overflow-hidden rounded-md border bg-card shadow-xs [&>button]:rounded-none [&>button+button]:border-l [&>button+button]:border-l-border'
        >
          <Button
            variant='ghost'
            size='icon-sm'
            aria-label={t('admin.flowView.diagram.zoomOut')}
            disabled={zoom <= MIN_ZOOM}
            onClick={() => step(-1)}
          >
            <Minus aria-hidden className='size-3.5' />
          </Button>
          <Button
            variant='ghost'
            size='sm'
            className='min-w-12 px-1 text-xs tabular-nums'
            aria-label={t('admin.flowView.diagram.zoomReset')}
            onClick={() => setZoom(1)}
          >
            {Math.round(zoom * 100)}%
          </Button>
          <Button
            variant='ghost'
            size='icon-sm'
            aria-label={t('admin.flowView.diagram.zoomIn')}
            disabled={zoom >= MAX_ZOOM}
            onClick={() => step(1)}
          >
            <Plus aria-hidden className='size-3.5' />
          </Button>
          <Button
            variant='ghost'
            size='icon-sm'
            aria-label={t('admin.flowView.diagram.fit')}
            onClick={fit}
          >
            <Maximize aria-hidden className='size-3.5' />
          </Button>
        </div>
      ) : null}
      <div
        ref={canvasRef}
        className='min-h-[40rem] overflow-auto bg-background bg-[radial-gradient(var(--border)_1px,transparent_1px)] [background-size:16px_16px] px-6 pt-14 pb-6 max-md:min-h-0 max-md:px-3 max-md:pt-5'
      >
        <div
          ref={contentRef}
          style={zoom === 1 ? undefined : { zoom }}
          className={cn(
            'mx-auto flex flex-col items-center',
            mobile ? 'w-full' : 'w-max',
          )}
        >
          <StartCard context={context} />
          <NodeList context={context} nodes={flow.nodes} list={[]} />
          <EndPill context={context} selectable={endSelectable} />
        </div>
      </div>
    </section>
  );
}

function Card({
  context,
  type,
  nodeKey,
  title,
  who,
  people,
  tags = [],
  child = false,
}: {
  context: DiagramContext;
  type: StepType;
  nodeKey: string;
  title: string;
  who?: ReactNode;
  people?: ReactNode;
  tags?: readonly string[];
  /** A container's child, which stays where it is. */
  child?: boolean;
}): ReactElement {
  const { selected, onSelect, decorations, mobile } = context;
  const isSelected = selected === nodeKey;
  const invalid = decorations.invalid?.(nodeKey) ?? false;
  const drag =
    type === 'start' || child ? undefined : decorations.drag?.(nodeKey);
  return (
    <div
      data-node={nodeKey}
      {...dragProps(drag)}
      className={cn(
        'relative shrink-0 rounded-xl border border-input bg-card text-left shadow-xs transition hover:shadow-sm',
        mobile ? 'w-full' : 'w-68',
        drag && 'cursor-grab active:cursor-grabbing',
        drag?.dragged && 'opacity-50',
        isSelected && 'border-primary ring-3 ring-primary/20',
        invalid && !isSelected && 'border-destructive/60',
      )}
    >
      <button
        type='button'
        aria-pressed={isSelected}
        onClick={() => onSelect(nodeKey)}
        className='grid w-full gap-1.5 rounded-xl px-3 py-2.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50'
      >
        {decorations.badges ? (
          <span className='absolute -top-3 right-2.5 z-10 flex items-center gap-1'>
            {decorations.badges(nodeKey, 'card')}
          </span>
        ) : null}
        <span className='flex min-w-0 items-center gap-2'>
          <TypeChip type={type} />
          <span className='min-w-0 flex-1 truncate text-sm font-semibold'>
            {title}
          </span>
        </span>
        {who ? (
          <span className='flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground'>
            {who}
          </span>
        ) : null}
        {people ? (
          <span className='flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground'>
            {people}
          </span>
        ) : null}
        {tags.length ? (
          <span className='flex flex-wrap gap-1'>
            {tags.map((tag) => (
              <Badge
                key={tag}
                variant='secondary'
                className='h-5 px-1.5 font-normal'
              >
                {tag}
              </Badge>
            ))}
          </span>
        ) : null}
      </button>
    </div>
  );
}

/** The end of the approval; an editor can select it for its moments. */
function EndPill({
  context,
  selectable,
}: {
  context: DiagramContext;
  selectable: boolean;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const { selected, onSelect, decorations } = context;
  const label = (
    <>
      {t('admin.flowView.diagram.end')}
      {decorations.badges?.('end', 'end')}
    </>
  );
  if (!selectable)
    return (
      <span
        data-node='end'
        className='relative flex h-7 items-center gap-1.5 rounded-full bg-muted px-3 text-xs text-muted-foreground'
      >
        {label}
      </span>
    );
  const isSelected = selected === 'end';
  return (
    <button
      type='button'
      data-node='end'
      aria-pressed={isSelected}
      onClick={() => onSelect('end')}
      className={cn(
        'relative flex h-7 items-center gap-1.5 rounded-full bg-muted px-3 text-xs text-muted-foreground outline-none transition hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50',
        isSelected && 'bg-card text-foreground ring-2 ring-primary',
      )}
    >
      {label}
    </button>
  );
}

/** The people on a card: initials and names, or a warning when there are none. */
export function PeopleLine({
  people,
  total,
  empty,
}: {
  people: readonly ApprovalUserRef[];
  total?: number;
  empty: string;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  if (people.length === 0)
    return (
      <span className='flex items-center gap-1.5 text-(--status-warning)'>
        <TriangleAlert aria-hidden className='size-3.5 shrink-0' />
        {empty}
      </span>
    );
  return (
    <>
      <Avatars people={people} />
      <span className='truncate text-foreground'>
        {peopleNames(t, people, total ?? people.length)}
      </span>
    </>
  );
}

function StartCard({ context }: { context: DiagramContext }): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const { flow, env, text, roleTitle, describers: flowDescribers } = context;
  const initiators = flow.start?.allUsers ? [] : (flow.start?.initiators ?? []);
  const people = startUsers(env);
  const roleKeys = scopeValues(initiators, 'role');
  const hasUsers = initiators.some((entry) => entry.type === 'env');
  const described = initiators.some(
    (entry) => !['role', 'env'].includes(entry.type),
  )
    ? scopeSummary(t, env, 'start', roleTitle, initiators, flowDescribers)
    : undefined;
  return (
    <Card
      context={context}
      type='start'
      nodeKey='start'
      title={text(flow.start?.name) || t('admin.flowView.diagram.applicant')}
      who={
        <>
          <Users aria-hidden className='mt-0.5 size-3.5 shrink-0 self-start' />
          <span className='line-clamp-3 min-w-0 break-words'>
            {t('admin.flowView.diagram.initiators')}{' '}
            <b
              className='font-normal text-foreground'
              title={
                described ??
                roleKeys
                  .map(roleTitle)
                  .join(t('admin.flowView.people.separator'))
              }
            >
              {flow.start?.allUsers
                ? t('admin.flowView.people.allUsers')
                : (described ??
                  recipientSummary(t, roleKeys, hasUsers ? people : []))}
            </b>
          </span>
        </>
      }
      people={
        hasUsers ? (
          <PeopleLine
            people={people}
            empty={t('admin.flowView.people.missing')}
          />
        ) : undefined
      }
      tags={allowsDraft(flow.start) ? [t('admin.flowView.tags.draft')] : []}
    />
  );
}

function NodeCard({
  context,
  node,
  child = false,
}: {
  context: DiagramContext;
  node: Exclude<FlowNode, { type: 'branch' }>;
  child?: boolean;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const {
    flow,
    env,
    text,
    roleTitle,
    roleMembers,
    describers: flowDescribers,
  } = context;
  const plugin = useApprovalSlots().nodeTypes.find(
    (item) => item.type === node.type,
  );
  if (!['approve', 'handle', 'cc'].includes(node.type)) {
    const config: unknown = Reflect.get(node, 'config');
    return (
      <Card
        context={context}
        type={node.type}
        nodeKey={node.key}
        title={text(node.name) || plugin?.name || node.type}
        who={
          plugin
            ? plugin.summary(config, { people: nodeUsers(env, node.key) })
            : node.type
        }
        tags={plugin?.tags?.(config) ?? []}
        child={child}
      />
    );
  }
  const chosen = nodeUsers(env, node.key);
  const separator = t('admin.flowView.people.separator');
  let who: ReactNode;
  let people: ReactNode;
  if (node.type === 'cc') {
    const roleKeys = scopeValues(node.to, 'role');
    const hasUsers = node.to.some((entry) => entry.type === 'env');
    const hasApplicant = node.to.some((to) => to.type === 'applicant');
    const described = node.to.some(
      (entry) => !['role', 'env', 'applicant'].includes(entry.type),
    )
      ? scopeSummary(t, env, node.key, roleTitle, node.to, flowDescribers)
      : undefined;
    who = (
      <>
        <Users aria-hidden className='mt-0.5 size-3.5 shrink-0 self-start' />
        <span className='line-clamp-3 min-w-0 break-words'>
          {t('admin.flowView.diagram.ccTo')}{' '}
          <b
            className='font-normal text-foreground'
            title={described ?? roleKeys.map(roleTitle).join(separator)}
          >
            {described ??
              recipientSummary(
                t,
                roleKeys,
                hasUsers ? chosen : [],
                hasApplicant ? 'applicant' : undefined,
              )}
          </b>
        </span>
      </>
    );
    if (hasUsers)
      people = (
        <PeopleLine
          people={chosen}
          empty={t('admin.flowView.people.missing')}
        />
      );
  } else {
    const entries = [node.assignee].flat();
    const assignee = entries.length === 1 ? entries[0] : { type: 'mixed' };
    const roles = scopeValues(entries, 'role');
    const described = !['role', 'env'].includes(assignee.type)
      ? scopeSummary(t, env, node.key, roleTitle, entries, flowDescribers)
      : undefined;
    who = (
      <>
        <ShieldCheck
          aria-hidden
          className='mt-0.5 size-3.5 shrink-0 self-start'
        />
        <span className='line-clamp-3 min-w-0 break-words'>
          {node.type === 'approve'
            ? t('admin.flowView.diagram.approvers')
            : t('admin.flowView.diagram.handlers')}{' '}
          <b
            className='font-normal text-foreground'
            title={described ?? roles.map(roleTitle).join(separator)}
          >
            {described ??
              recipientSummary(t, roles, assignee.type === 'env' ? chosen : [])}
          </b>
        </span>
      </>
    );
    if (roles.length === 1) {
      const found = roleMembers(roles[0]);
      if (found)
        people = (
          <PeopleLine
            people={found.people}
            total={found.total}
            empty={t('admin.flowView.people.roleEmpty')}
          />
        );
    } else if (assignee.type === 'env')
      people = (
        <PeopleLine
          people={chosen}
          empty={t('admin.flowView.people.missing')}
        />
      );
  }
  return (
    <Card
      context={context}
      type={node.type}
      nodeKey={node.key}
      title={nodeName(t, node, text)}
      who={who}
      people={people}
      tags={nodeTags(t, node, flow, flowDescribers)}
      child={child}
    />
  );
}

/** The line between two steps; `grow` stretches it to the bottom of a branch column. */
export function FlowWire({ grow = false }: { grow?: boolean }): ReactElement {
  return (
    <div
      aria-hidden
      className={cn('min-h-4 w-px shrink-0 bg-border', grow && 'flex-1')}
    />
  );
}

/** Between two steps: the editor's insert button, or just the wire running on. */
function Between({
  context,
  list,
  at,
}: {
  context: DiagramContext;
  list: NodePath;
  at: number;
}): ReactElement {
  const insert = context.decorations.insert?.(list, at);
  if (insert) return <>{insert}</>;
  return (
    <div className='flex flex-col items-center self-center'>
      <FlowWire />
      <FlowWire />
    </div>
  );
}

function BranchHead({
  context,
  branch,
  index,
  selected,
  nodeKey,
}: {
  context: DiagramContext;
  branch: Branch;
  index: number;
  selected: boolean;
  nodeKey: string;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const { text, mobile, selectedBranch, onSelect, onSelectBranch } = context;
  const branchSelected = selected && selectedBranch === branch.key;
  return (
    <button
      type='button'
      onClick={() =>
        onSelectBranch ? onSelectBranch(nodeKey, branch.key) : onSelect(nodeKey)
      }
      aria-pressed={branchSelected || (selected && !selectedBranch)}
      className={cn(
        'grid gap-1 rounded-lg border border-input bg-card px-2.5 py-2 text-left text-sm shadow-xs',
        mobile ? 'w-full' : 'w-55',
        branch.else && 'border-dashed shadow-none',
        branchSelected
          ? 'border-chart-3 ring-2 ring-chart-3/20'
          : selected && 'border-chart-3',
      )}
    >
      <span className='flex min-w-0 items-center gap-1.5'>
        <Badge
          variant='secondary'
          className={cn(
            'h-5 px-1.5 font-normal',
            !branch.else && 'bg-chart-3/10 text-chart-3',
          )}
        >
          {branch.else
            ? t('admin.flowView.diagram.fallback')
            : t('admin.flowView.diagram.priority', { n: index + 1 })}
        </Badge>
        <span className='truncate font-medium'>{text(branch.name)}</span>
      </span>
      <span className='truncate font-mono text-xs text-muted-foreground'>
        {branch.else
          ? t('admin.flowView.diagram.fallbackSummary')
          : branch.when}
      </span>
    </button>
  );
}

function BranchBlock({
  context,
  node,
  list,
  index,
}: {
  context: DiagramContext;
  node: BranchNode;
  list: NodePath;
  index: number;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const { text, selected, onSelect, decorations, mobile } = context;
  const isSelected = selected === node.key;
  // Dragging the condition moves it with all its branches.
  const drag = decorations.drag?.(node.key);
  const gate = (
    <div
      data-node={node.key}
      {...dragProps(drag)}
      className={cn(
        'relative inline-flex h-8 shrink-0 items-center gap-2 rounded-full border border-chart-3/35 bg-card pr-1.5 pl-2.5 text-sm font-medium shadow-xs',
        drag && 'cursor-grab active:cursor-grabbing',
        isSelected && 'border-chart-3 ring-3 ring-chart-3/20',
      )}
    >
      <button
        type='button'
        aria-pressed={isSelected}
        className='inline-flex items-center gap-2 outline-none'
        onClick={() => onSelect(node.key)}
      >
        <TypeChip type='branch' size='sm' />
        {nodeName(t, node, text)}
      </button>
      {decorations.badges?.(node.key, 'gate')}
      {decorations.branchAction?.(node)}
    </div>
  );
  const branches = node.branches ?? [];
  return (
    <Fork
      mobile={mobile}
      gate={gate}
      dragged={drag?.dragged}
      className='border-chart-3/40'
      columns={branches.map((branch, branchIndex) => ({
        key: branch.key,
        body: (
          <>
            <BranchHead
              context={context}
              branch={branch}
              index={
                branches.slice(0, branchIndex).filter((other) => !other.else)
                  .length
              }
              selected={isSelected}
              nodeKey={node.key}
            />
            <NodeList
              context={context}
              nodes={branch.nodes}
              list={[...list, index, branchIndex]}
            />
            {branch.nodes.length === 0 ? (
              <p className='py-0.5 text-xs text-muted-foreground'>
                {t('admin.flowView.diagram.emptyBranch')}
              </p>
            ) : null}
          </>
        ),
      }))}
    />
  );
}

/** Columns side by side under one gate, joined by lines; on a phone one below the other in a box. */
function Fork({
  mobile,
  gate,
  columns,
  dragged = false,
  className,
  children,
}: {
  mobile: boolean;
  gate: ReactNode;
  columns: readonly { readonly key: string; readonly body: ReactNode }[];
  dragged?: boolean | undefined;
  /** Of the box on a phone. */
  className?: string;
  /** Where the columns meet again. */
  children?: ReactNode;
}): ReactElement {
  return (
    <div
      className={cn(
        'flex flex-col items-center',
        mobile && 'w-full',
        dragged && 'opacity-50',
      )}
    >
      {gate}
      <FlowWire />
      {mobile ? (
        <div
          className={cn(
            'flex w-full flex-col gap-4 rounded-xl border border-dashed p-3',
            className,
          )}
        >
          {columns.map(({ key, body }) => (
            <div key={key} className='flex flex-col items-center'>
              {body}
            </div>
          ))}
        </div>
      ) : (
        <div className='flex items-stretch'>
          {columns.map(({ key, body }) => (
            <div
              key={key}
              className='relative flex flex-col items-center px-3.5 before:absolute before:inset-x-0 before:top-0 before:border-t before:border-border after:absolute after:inset-x-0 after:bottom-0 after:border-t after:border-border first:before:left-1/2 first:after:left-1/2 last:before:right-1/2 last:after:right-1/2'
            >
              <FlowWire />
              {body}
              <FlowWire grow />
            </div>
          ))}
        </div>
      )}
      {children}
    </div>
  );
}

/** A plugin's container step: its name, its child steps side by side, and the bar where they meet again. */
function ContainerBlock({
  context,
  node,
}: {
  context: DiagramContext;
  node: PluginNode;
}): ReactElement {
  const { text, selected, onSelect, decorations, mobile } = context;
  const plugin = useApprovalSlots().nodeTypes.find(
    (item) => item.type === node.type,
  );
  const isSelected = selected === node.key;
  const invalid = decorations.invalid?.(node.key) ?? false;
  const drag = decorations.drag?.(node.key);
  const name = text(node.name) || plugin?.name || node.type;
  const join = plugin?.container?.join(node.config);
  const frame = cn(
    'border border-input bg-card shadow-xs',
    isSelected && 'border-primary ring-3 ring-primary/20',
    invalid && !isSelected && 'border-destructive/60',
  );
  return (
    <Fork
      mobile={mobile}
      dragged={drag?.dragged}
      className='border-input'
      gate={
        <div
          data-node={node.key}
          {...dragProps(drag)}
          className={cn(
            'relative inline-flex h-8 max-w-full shrink-0 items-center gap-2 rounded-full pr-1.5 pl-2.5 text-sm font-medium',
            frame,
            drag && 'cursor-grab active:cursor-grabbing',
          )}
        >
          <button
            type='button'
            aria-pressed={isSelected}
            className='inline-flex min-w-0 items-center gap-2 rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50'
            onClick={() => onSelect(node.key)}
          >
            <TypeChip type={node.type} size='sm' />
            <span className='truncate'>{name}</span>
          </button>
          {decorations.badges?.(node.key, 'gate')}
          {decorations.containerAction?.(node)}
        </div>
      }
      columns={containerBranches(node).map(({ node: child, index }) => {
        const label = plugin?.container?.branchLabel(node.config, index);
        return {
          key: child.key,
          body: (
            <>
              {label ? (
                <>
                  <div
                    className={cn(
                      'rounded-lg border border-dashed border-input bg-card px-2.5 py-1 text-center text-xs break-words text-muted-foreground',
                      mobile ? 'max-w-full' : 'max-w-68',
                    )}
                  >
                    {label}
                  </div>
                  <FlowWire />
                </>
              ) : null}
              <NodeCard
                context={context}
                node={child as Exclude<FlowNode, { type: 'branch' }>}
                child
              />
            </>
          ),
        };
      })}
    >
      {join ? (
        <>
          <FlowWire />
          <button
            type='button'
            aria-pressed={isSelected}
            onClick={() => onSelect(node.key)}
            className={cn(
              'max-w-full rounded-full px-3 py-1 text-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
              frame,
            )}
          >
            {join}
          </button>
        </>
      ) : null}
    </Fork>
  );
}

function NodeList({
  context,
  nodes,
  list,
}: {
  context: DiagramContext;
  nodes: readonly FlowNode[];
  list: NodePath;
}): ReactElement {
  const { mobile } = context;
  return (
    <div className={cn('flex flex-col items-center', mobile && 'w-full')}>
      {nodes.map((node, index) => (
        <div
          key={node.key}
          className={cn('flex flex-col items-center', mobile && 'w-full')}
        >
          <Between context={context} list={list} at={index} />
          {node.type === 'branch' ? (
            <BranchBlock
              context={context}
              node={node}
              list={list}
              index={index}
            />
          ) : containerBranches(node).length ? (
            <ContainerBlock
              context={context}
              node={node as unknown as PluginNode}
            />
          ) : (
            <NodeCard context={context} node={node} />
          )}
        </div>
      ))}
      <Between context={context} list={list} at={nodes.length} />
    </div>
  );
}
