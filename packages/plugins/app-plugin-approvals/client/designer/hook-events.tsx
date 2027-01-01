/**
 * The events of a version, in two layers: a moment is where the engine can run code (its name, what it means, its
 * technical key and whether it can block), an event is what this version runs there (its name, kind, description,
 * effects and code). Without a `node` it lists every moment of the flow; with one it shows a small timeline of the
 * node's moments, its defined events and the moments without one.
 *
 * It only reads. Approvals Pro renders the same component and adds its editor and Agent entries through `actions` and
 * `renderCode`.
 */
import { ListEmpty } from '@nocobase/app-client';
import { cn } from 'cn';
import {
  ChevronRight,
  Code,
  Flag,
  GitBranch,
  Repeat,
  Shield,
  Zap,
} from 'lucide-react';
import {
  createContext,
  use,
  useEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { useSearchParams } from 'react-router';

import { Badge } from '#components/ui/badge';
import { Button } from '#components/ui/button';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '#components/ui/collapsible';
import { Switch } from '#components/ui/switch';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '#components/ui/tooltip';
import {
  CC_HOOK_PHASES,
  END_HOOK_PHASES,
  NODE_HOOK_PHASES,
  START_HOOK_PHASES,
  type Flow,
  type HookManifestItem,
} from '../../shared/definition.js';
import type { ApprovalEnvView } from '../../shared/management-views.js';
import { PACKAGE_NAME } from '../../shared/names.js';
import {
  TypeChip,
  type StepType,
} from '../components/flow-diagram/node-visuals.js';
import { useApprovalFlowsTranslation } from '../lib/i18n.js';
import type { PackageText } from '../lib/package-text.js';
import { blockingPhase, stepHooks } from './hook-steps.js';
import { peopleSteps } from './people-steps.js';

/** A moment of the flow, with the event this version runs there. */
export interface HookMoment {
  readonly phase: string;
  /** The technical key, such as `beforeStart` or `node.manager.afterAct`. */
  readonly moment: string;
  readonly item: HookManifestItem | undefined;
}

export interface HookEventsProps {
  readonly flow: Flow | undefined;
  readonly env: ApprovalEnvView | undefined;
  /** The version's events, from its `hookManifest`. */
  readonly items: readonly HookManifestItem[];
  /** The version's files, for each event's code. */
  readonly files: Readonly<Record<string, string>>;
  readonly text: PackageText;
  /** Titles for what an event touches; a name without one is shown as it is. */
  readonly fieldTitle?: (name: string) => string;
  readonly tableTitle?: (name: string) => string;
  readonly functionTitle?: (name: string) => string;
  /** One step's events: `start`, `end` or a node's key. Without it, every moment of the flow. */
  readonly node?: string;
  /** What can be done at a moment, such as adding or changing its event. Without it the events are read-only. */
  readonly actions?: (moment: HookMoment, compact: boolean) => ReactNode;
  /** Shows an event's code in place of the plain text. */
  readonly renderCode?: (path: string, source: string) => ReactNode;
}

const EventsContext = createContext<HookEventsProps | null>(null);

function useEvents(): HookEventsProps {
  const value = use(EventsContext);
  if (!value) throw new Error('Render this inside HookEvents.');
  return value;
}

/** How many events a step defines, for the diagram and the node list; nothing for none. */
export function HookCount({
  node,
  items,
  warning = false,
}: {
  readonly node: string;
  readonly items: readonly HookManifestItem[];
  /** One of the step's events has a problem. */
  readonly warning?: boolean;
}): ReactElement | null {
  const { t } = useApprovalFlowsTranslation();
  const count = stepHooks(items, node).length;
  if (!count) return null;
  return (
    <Badge
      variant='secondary'
      title={t('admin.tabs.events')}
      className={warning ? 'text-(--status-warning)' : undefined}
    >
      <Zap aria-hidden />
      <span className='sr-only'>{t('admin.tabs.events')} </span>
      {count}
    </Badge>
  );
}

interface Group {
  readonly title: string;
  readonly type: StepType | 'end';
  readonly nodeKey?: string;
  readonly branch?: string;
  readonly slots: readonly HookMoment[];
}

/** What a moment means wherever it is: one sentence, and one more for the moments that run more than once. */
function useMomentText(): {
  name: (phase: string) => string;
  about: (phase: string) => string;
  detail: (phase: string) => string;
} {
  const { t, i18n } = useApprovalFlowsTranslation();
  const about = (phase: string) => t(`admin.events.about.${phase}`);
  return {
    name: (phase) => t(`admin.events.${phase}`),
    about,
    detail: (phase) =>
      i18n.exists(`admin.events.more.${phase}`, { ns: PACKAGE_NAME })
        ? t('admin.events.sentences', {
            first: about(phase),
            second: t(`admin.events.more.${phase}`),
          })
        : t('admin.events.sentence', { first: about(phase) }),
  };
}

/** Shows what a moment means on hover; the element passed in is the trigger. */
function MomentTip({
  phase,
  trigger,
  children,
}: {
  phase: string;
  trigger: ReactElement;
  children: ReactNode;
}): ReactElement {
  const { about } = useMomentText();
  return (
    <Tooltip>
      <TooltipTrigger render={trigger}>{children}</TooltipTrigger>
      <TooltipContent side='bottom' align='start'>
        {about(phase)}
      </TooltipContent>
    </Tooltip>
  );
}

function ShieldMark({ className }: { className?: string }): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  return (
    <Shield
      role='img'
      aria-label={t('admin.events.blockable')}
      className={cn('size-3.5 shrink-0 text-(--status-warning)', className)}
    />
  );
}

/** A moment's name as a tag, with a shield when it can block. */
function MomentTag({
  phase,
  plain,
}: {
  phase: string;
  plain?: boolean;
}): ReactElement {
  const { name } = useMomentText();
  return (
    <span
      data-slot='moment-tag'
      className={cn(
        'inline-flex h-6 items-center gap-1 rounded-md px-2 text-xs font-semibold',
        plain ? 'border bg-card text-foreground' : 'bg-primary/10 text-primary',
      )}
    >
      {name(phase)}
      {blockingPhase(phase) && (
        <>
          {' '}
          <ShieldMark />
        </>
      )}
    </span>
  );
}

const same = (name: string): string => name;

/** What an event is: its name, kind, description, when it blocks, what it touches and its code. */
function EventDetails({
  item,
  phase,
  compact,
  expanded,
  actions,
}: {
  item: HookManifestItem;
  phase: string;
  /** The node panel's version: effects on one line and the code behind a button. */
  compact?: boolean;
  expanded: boolean;
  actions?: ReactNode;
}): ReactElement {
  const {
    files,
    text,
    renderCode,
    fieldTitle = same,
    tableTitle = same,
    functionTitle = same,
  } = useEvents();
  const { t, i18n } = useApprovalFlowsTranslation();
  const [codeOpen, setCodeOpen] = useState(expanded);
  const title = item.title ? text(item.title) : item.moment;
  const source = item.file ? files[item.file] : undefined;
  const labels = [
    ...new Set([...(item.when?.outcome ?? []), ...(item.when?.action ?? [])]),
  ];
  const label = (key: string) =>
    i18n.exists('admin.events.' + key, { ns: PACKAGE_NAME })
      ? t('admin.events.' + key)
      : key;
  const conditions = [
    labels.length
      ? new Intl.ListFormat(i18n.language, { type: 'disjunction' }).format(
          labels.map(label),
        )
      : '',
    item.when?.summary ? text(item.when.summary) : '',
  ].filter(Boolean);
  const effects = item.detectedEffects;
  const impacts = [
    ...effects.reads.map((n) =>
      t('admin.events.read', { name: tableTitle(n) }),
    ),
    ...effects.writes.map((n) =>
      t('admin.events.write', { name: tableTitle(n) }),
    ),
    ...effects.functions.map((n) =>
      t('admin.events.call', { name: functionTitle(n) }),
    ),
    ...effects.setFields.map((n) =>
      t('admin.events.set', { name: fieldTitle(n) }),
    ),
    ...(effects.setsRefKey ? [t('admin.events.refKey')] : []),
  ];
  const effectText = impacts.length
    ? impacts.join(t('admin.events.separator'))
    : t('admin.events.noEffects');
  const blocks = item.blocking
    ? t(
        phase === 'beforeStart'
          ? 'admin.events.blockingSubmission'
          : 'admin.events.blockingAction',
      )
    : undefined;
  const code = item.file && source !== undefined && (
    <div className='mt-2 min-w-0'>
      {renderCode?.(item.file, source) ?? (
        <pre
          tabIndex={0}
          aria-label={item.file}
          className='max-h-96 overflow-auto rounded-lg border bg-muted/60 p-3 font-mono text-xs leading-relaxed focus-visible:outline-ring'
        >
          <code>{source}</code>
        </pre>
      )}
    </div>
  );
  const kind = item.kind ?? 'custom';
  return (
    <div className='grid min-w-0 gap-2'>
      <div className='flex flex-wrap items-center gap-2'>
        <h3
          className={cn(
            'font-semibold',
            compact ? 'text-base' : 'text-xl leading-tight',
          )}
        >
          {title}
        </h3>
        <Badge variant='secondary'>{t(`admin.events.kind.${kind}`)}</Badge>
      </div>
      <p className={cn(compact ? 'text-sm' : 'text-sm md:text-base')}>
        {item.description
          ? text(item.description)
          : t('admin.events.noDescription')}
      </p>
      {compact ? (
        <>
          {conditions.length > 0 && (
            <p className='text-xs text-muted-foreground'>
              {t('admin.events.condition', {
                conditions: conditions.join(t('admin.events.separator')),
              })}
            </p>
          )}
          {blocks && (
            <p className='text-xs text-muted-foreground'>
              <span className='me-1.5'>{t('admin.events.blocks')}</span>
              <span className='text-foreground'>{blocks}</span>
            </p>
          )}
          <p className='text-xs text-muted-foreground'>
            <span className='me-1.5'>{t('admin.events.effects')}</span>
            <span className='text-foreground'>{effectText}</span>
          </p>
          <div className='mt-1 flex flex-wrap items-center gap-1 border-t pt-2'>
            {code && (
              <Button
                size='sm'
                variant='ghost'
                aria-expanded={codeOpen}
                onClick={() => setCodeOpen(!codeOpen)}
              >
                <Code />
                {t(
                  codeOpen ? 'admin.events.hideCode' : 'admin.events.viewCode',
                )}
              </Button>
            )}
            {actions}
            <code className='ms-auto font-mono text-xs break-all text-muted-foreground'>
              {item.moment}
            </code>
          </div>
          {codeOpen && code}
        </>
      ) : (
        <>
          <dl className='grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm'>
            {conditions.length > 0 && (
              <>
                <dt className='text-muted-foreground'>
                  {t('admin.events.when')}
                </dt>
                <dd>{conditions.join(t('admin.events.separator'))}</dd>
              </>
            )}
            {blocks && (
              <>
                <dt className='text-muted-foreground'>
                  {t('admin.events.blocks')}
                </dt>
                <dd>{blocks}</dd>
              </>
            )}
            <dt className='text-muted-foreground'>
              {t('admin.events.effects')}
            </dt>
            <dd>{effectText}</dd>
          </dl>
          {code && (
            <Collapsible
              defaultOpen={expanded}
              className='min-w-0 border-t pt-3'
            >
              <CollapsibleTrigger className='group flex max-w-full cursor-pointer items-center gap-2 rounded-sm text-start text-sm focus-visible:outline-ring'>
                <ChevronRight
                  aria-hidden
                  className='size-4 shrink-0 group-aria-expanded:rotate-90'
                />
                {t('admin.events.code')}{' '}
                <span className='truncate font-mono text-xs text-muted-foreground'>
                  {item.file}
                </span>
              </CollapsibleTrigger>
              <CollapsibleContent>{code}</CollapsibleContent>
            </Collapsible>
          )}
          {actions && <div className='mt-1'>{actions}</div>}
        </>
      )}
    </div>
  );
}

function slotsOf(
  items: readonly HookManifestItem[],
  type: StepType | 'end',
  nodeKey: string | undefined,
): HookMoment[] {
  const phases =
    type === 'end'
      ? END_HOOK_PHASES
      : type === 'start'
        ? START_HOOK_PHASES
        : type === 'cc'
          ? CC_HOOK_PHASES
          : NODE_HOOK_PHASES;
  return phases.map((phase) => {
    const moment =
      nodeKey && type !== 'start' && type !== 'end'
        ? `node.${nodeKey}.${phase}`
        : phase;
    return { phase, moment, item: items.find((i) => i.moment === moment) };
  });
}

function useGroups(): readonly Group[] {
  const { flow, env, items, text, node } = useEvents();
  const { t } = useApprovalFlowsTranslation();
  if (!flow) return [];
  const groups: Group[] = peopleSteps(t, flow, env, text)
    .filter((step) => !node || step.key === node)
    .map((step) => {
      // Without node types, only the built-in steps are listed.
      const type = step.type as StepType;
      return {
        title: step.name,
        type,
        nodeKey: step.key,
        branch: step.branch,
        slots: slotsOf(items, type, step.key),
      };
    });
  if (!node || node === 'end')
    groups.push({
      title: t('admin.flowView.diagram.end'),
      type: 'end',
      slots: slotsOf(items, 'end', undefined),
    });
  return groups;
}

function useSelect(): (moment: string | undefined) => void {
  const [, setSearch] = useSearchParams();
  return (moment) =>
    setSearch(
      (current) => {
        const next = new URLSearchParams(current);
        if (moment) next.set('moment', moment);
        else next.delete('moment');
        next.delete('hookId');
        return next;
      },
      { replace: true },
    );
}

export function HookEvents(props: HookEventsProps): ReactElement {
  return (
    <EventsContext value={props}>
      <TooltipProvider delay={300}>
        <Events />
      </TooltipProvider>
    </EventsContext>
  );
}

function Events(): ReactElement {
  const { flow, items, node, actions } = useEvents();
  const { t } = useApprovalFlowsTranslation();
  const groups = useGroups();
  if (!flow)
    return (
      <p className='p-4 text-sm text-destructive'>
        {t('admin.designerView.unreadable')}
      </p>
    );
  if (node) return groups[0] ? <NodeEvents group={groups[0]} /> : <NoEvents />;
  // Where events can be added, the moments are what there is to choose from.
  return items.length || actions ? <AllEvents groups={groups} /> : <NoEvents />;
}

function NoEvents(): ReactElement {
  const { node } = useEvents();
  const { t } = useApprovalFlowsTranslation();
  return (
    <ListEmpty
      density={node ? 'inline' : 'page'}
      icon={<Zap />}
      title={t('admin.events.none')}
      description={t('admin.events.noneHint')}
    />
  );
}

/** Every moment of the flow on the left, the selected one and its event on the right. */
function AllEvents({
  groups: all,
}: {
  groups: readonly Group[];
}): ReactElement {
  const { items, actions } = useEvents();
  const { t } = useApprovalFlowsTranslation();
  const [search] = useSearchParams();
  const select = useSelect();
  const text = useMomentText();
  const [onlyDefined, setOnlyDefined] = useState(false);
  const definedCount = all.flatMap((g) => g.slots).filter((s) => s.item).length;
  const groups = onlyDefined
    ? all
        .map((g) => ({ ...g, slots: g.slots.filter((s) => s.item) }))
        .filter((g) => g.slots.length > 0)
    : all;
  const slots = groups.flatMap((g) => g.slots);
  const hookId = search.get('hookId');
  const linked = items.find((item) => item.id === hookId);
  const slot =
    slots.find((s) => s.moment === search.get('moment')) ??
    slots.find((s) => s.moment === linked?.moment) ??
    slots.find((s) => s.item) ??
    slots[0];
  const group = groups.find((g) => slot && g.slots.includes(slot));
  const currentButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    currentButton.current?.scrollIntoView?.({ block: 'nearest' });
  }, [slot?.moment]);
  return (
    <div className='grid min-w-0 content-start lg:grid-cols-[minmax(16rem,22rem)_minmax(0,1fr)]'>
      <nav
        aria-label={t('admin.tabs.events')}
        className='max-h-[45vh] min-w-0 self-stretch overflow-x-hidden overflow-y-auto border-b lg:max-h-[75vh] lg:border-e lg:border-b-0'
      >
        <label className='flex cursor-pointer items-center gap-2 px-4 pt-3 pb-1 text-sm text-muted-foreground'>
          <Switch
            size='sm'
            disabled={definedCount === 0 && !onlyDefined}
            checked={onlyDefined}
            onCheckedChange={setOnlyDefined}
          />
          {t('admin.events.onlyDefined')}
          <Badge variant='secondary' className='h-4 px-1.5 text-xs'>
            {definedCount}
          </Badge>
        </label>
        {groups.length === 0 ? (
          <p className='px-4 py-6 text-xs text-muted-foreground'>
            {t('admin.events.empty')}
          </p>
        ) : null}
        {groups.map((g, index) => (
          <section
            key={g.slots[0].moment}
            className='border-b px-2 py-2 last:border-b-0'
          >
            {g.branch && g.branch !== groups[index - 1]?.branch && (
              <div className='flex items-center gap-1.5 px-2 pb-2 text-xs text-muted-foreground'>
                <GitBranch aria-hidden className='size-3' />
                {g.branch}
              </div>
            )}
            <h3 className='flex items-center px-2 pb-1 text-sm font-semibold'>
              <span className='flex w-6 shrink-0 items-center'>
                {g.type === 'end' ? (
                  <Flag aria-hidden className='size-4' />
                ) : (
                  <TypeChip type={g.type} size='sm' />
                )}
              </span>
              <span className='min-w-0'>{g.title}</span>
            </h3>
            <ul className='ps-6'>
              {g.slots.map((s) => (
                <li key={s.moment}>
                  <MomentTip
                    phase={s.phase}
                    trigger={
                      <button
                        type='button'
                        ref={s === slot ? currentButton : undefined}
                        aria-current={s === slot ? 'true' : undefined}
                        onClick={() => select(s.moment)}
                        className={cn(
                          'flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-start text-sm hover:bg-muted focus-visible:outline-ring',
                          s === slot &&
                            'bg-accent font-medium text-accent-foreground',
                        )}
                      />
                    }
                  >
                    <span className='grid min-w-0 gap-0.5'>
                      <span className='flex items-center gap-1'>
                        {text.name(s.phase)}
                        {blockingPhase(s.phase) && (
                          <>
                            {' '}
                            <ShieldMark />
                          </>
                        )}
                      </span>
                      {s === slot && (
                        <span className='text-xs font-normal text-muted-foreground lg:hidden'>
                          {text.about(s.phase)}
                        </span>
                      )}
                    </span>{' '}
                    <span
                      className={cn(
                        'flex shrink-0 items-center gap-1 text-xs font-normal',
                        s.item ? 'text-primary' : 'text-muted-foreground',
                      )}
                    >
                      {s.item && (
                        <span
                          aria-hidden
                          className='size-1.5 rounded-full bg-primary'
                        />
                      )}
                      {t(
                        s.item
                          ? 'admin.events.definedSlot'
                          : 'admin.events.undefinedSlot',
                      )}
                    </span>
                  </MomentTip>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </nav>
      {slot && group && (
        <section aria-label={group.title} className='min-w-0'>
          <header className='grid gap-1.5 border-b bg-muted/60 px-4 py-3 md:px-6 md:py-4'>
            <h2 className='flex flex-wrap items-center gap-2 font-semibold'>
              {group.title}
              <MomentTag phase={slot.phase} />
            </h2>
            <p className='text-sm text-muted-foreground'>
              {text.detail(slot.phase)}
            </p>
            <div className='flex flex-wrap items-center gap-2'>
              <code className='rounded border bg-card px-1.5 font-mono text-xs break-all'>
                {slot.moment}
              </code>
              {blockingPhase(slot.phase) && (
                <Badge
                  variant='outline'
                  className='border-transparent bg-(--status-warning)/10 text-(--status-warning)'
                >
                  <Shield aria-hidden />
                  {t('admin.events.blockable')}
                </Badge>
              )}
            </div>
          </header>
          <div className='grid min-w-0 content-start gap-3 px-4 py-4 md:px-6 md:py-5'>
            {slot.item ? (
              <EventDetails
                key={slot.item.id}
                item={slot.item}
                phase={slot.phase}
                expanded={hookId === slot.item.id}
                actions={actions?.(slot, false)}
              />
            ) : (
              <>
                <p className='text-base font-semibold text-muted-foreground'>
                  {t('admin.events.empty')}
                </p>
                {actions?.(slot, false)}
              </>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

/** A node's moments on one line, the per-person ones inside a dashed loop. */
function MomentStrip({
  group,
  selected,
  onSelect,
}: {
  group: Group;
  selected: string | undefined;
  onSelect: (moment: string) => void;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const text = useMomentText();
  const dot = (s: HookMoment) => (
    <MomentTip
      key={s.moment}
      phase={s.phase}
      trigger={
        <button
          type='button'
          aria-label={`${text.name(s.phase)} ${t(
            s.item ? 'admin.events.definedSlot' : 'admin.events.undefinedSlot',
          )}`}
          aria-pressed={s.moment === selected}
          data-defined={s.item ? 'true' : undefined}
          onClick={() => onSelect(s.moment)}
          className='group/dot flex min-w-10 shrink-0 cursor-pointer flex-col items-center rounded-md focus-visible:outline-ring'
        />
      }
    >
      <span className='relative grid size-5 place-items-center'>
        <span
          className={cn(
            'size-5 rounded-full border-2',
            s.item
              ? 'border-primary bg-primary'
              : 'border-muted-foreground/60 bg-card',
            s.moment === selected && 'ring-3 ring-primary/25',
          )}
        />
        {blockingPhase(s.phase) && (
          <ShieldMark className='absolute -top-2 -right-3 size-3' />
        )}
      </span>
      <span className='mt-1 text-xs whitespace-nowrap text-muted-foreground group-aria-pressed/dot:font-medium group-aria-pressed/dot:text-foreground'>
        {t(`admin.events.short.${s.phase}`)}
      </span>
    </MomentTip>
  );
  const seg = (key: string) => (
    <span
      key={key}
      aria-hidden
      className='mt-2.5 h-px min-w-3 flex-1 bg-border'
    />
  );
  const act = (label: string) => (
    <span
      key='act'
      className='mt-0.5 shrink-0 rounded border bg-card px-1.5 text-xs leading-4 whitespace-nowrap text-muted-foreground'
    >
      {label}
    </span>
  );
  const type = group.type;
  const [first, second, third, fourth] = group.slots;
  let content: ReactNode;
  if (fourth)
    content = (
      <>
        {dot(first)}
        {seg('a')}
        <div className='relative -mt-4 flex flex-[2.4] items-start rounded-md border border-dashed border-primary/40 px-2 pt-3.5 pb-1'>
          <span className='absolute -top-2 left-2 flex items-center gap-1 bg-muted px-1 text-xs leading-4 whitespace-nowrap text-primary'>
            <Repeat aria-hidden className='size-3' />
            {t(`admin.events.loop.${type === 'handle' ? 'handle' : 'approve'}`)}
          </span>
          {dot(second)}
          {seg('b')}
          {act(
            t(`admin.events.act.${type === 'handle' ? 'handle' : 'approve'}`),
          )}
          {seg('c')}
          {dot(third)}
        </div>
        {seg('d')}
        {dot(fourth)}
      </>
    );
  else if (second)
    content = (
      <>
        {dot(first)}
        {seg('a')}
        {act(t(`admin.events.act.${type === 'start' ? 'start' : 'cc'}`))}
        {seg('b')}
        {dot(second)}
      </>
    );
  else
    content = (
      <>
        {seg('a')}
        {act(t('admin.events.act.end'))}
        {seg('b')}
        {dot(first)}
      </>
    );
  return (
    <div
      role='group'
      aria-label={t('admin.events.moments')}
      className='flex items-start rounded-lg border bg-muted px-3 pt-7 pb-2.5'
    >
      {content}
    </div>
  );
}

/** A node panel's Events tab: the timeline, the defined events, and the moments still free. */
function NodeEvents({ group }: { group: Group }): ReactElement {
  const { actions } = useEvents();
  const { t } = useApprovalFlowsTranslation();
  const [search] = useSearchParams();
  const select = useSelect();
  const text = useMomentText();
  const hookId = search.get('hookId');
  const selected =
    group.slots.find((s) => s.moment === search.get('moment'))?.moment ??
    group.slots.find((s) => s.item && s.item.id === hookId)?.moment;
  const defined = group.slots.filter((s) => s.item);
  const free = group.slots.filter((s) => !s.item);
  const selectedRef = useRef<HTMLElement>(null);
  useEffect(() => {
    selectedRef.current?.scrollIntoView?.({ block: 'nearest' });
  }, [selected]);
  return (
    <div className='grid min-w-0 content-start gap-5'>
      <MomentStrip group={group} selected={selected} onSelect={select} />
      {defined.length > 0 && (
        <section className='grid gap-2'>
          <h3 className='flex items-center gap-1.5 text-sm font-semibold'>
            {t('admin.events.definedEvents')}
            <Badge variant='secondary' className='h-4 px-1.5 text-xs'>
              {defined.length}
            </Badge>
          </h3>
          {defined.map((s) => (
            <article
              key={s.moment}
              ref={s.moment === selected ? selectedRef : undefined}
              aria-current={s.moment === selected ? 'true' : undefined}
              className={cn(
                'min-w-0 overflow-hidden rounded-lg border bg-card',
                s.moment === selected && 'ring-2 ring-primary/40',
              )}
            >
              <div className='border-b bg-muted/60 px-3 py-2'>
                <MomentTip
                  phase={s.phase}
                  trigger={
                    <span
                      tabIndex={0}
                      className='inline-flex rounded-md focus-visible:outline-ring'
                    />
                  }
                >
                  <MomentTag phase={s.phase} plain />
                </MomentTip>
              </div>
              <div className='px-3 pt-2.5 pb-2'>
                <EventDetails
                  key={s.item!.id}
                  item={s.item!}
                  phase={s.phase}
                  compact
                  expanded={hookId === s.item!.id}
                  actions={actions?.(s, true)}
                />
              </div>
            </article>
          ))}
        </section>
      )}
      {free.length > 0 && (
        <section className='grid gap-1'>
          <h3 className='text-sm font-semibold text-muted-foreground'>
            {t(
              defined.length
                ? 'admin.events.without'
                : 'admin.events.withoutEmpty',
            )}
          </h3>
          <ul className='grid gap-0.5'>
            {free.map((s) => {
              const current = s.moment === selected;
              return (
                <li
                  key={s.moment}
                  className={cn(
                    'flex items-center gap-2 rounded-md pe-2',
                    current ? 'bg-accent' : 'hover:bg-muted',
                  )}
                >
                  <MomentTip
                    phase={s.phase}
                    trigger={
                      <button
                        type='button'
                        aria-current={current ? 'true' : undefined}
                        onClick={() => select(s.moment)}
                        className='grid min-w-0 flex-1 cursor-pointer gap-0.5 rounded-md px-2.5 py-2 text-start text-sm focus-visible:outline-ring'
                      />
                    }
                  >
                    <span className='flex items-center gap-1 font-medium'>
                      {text.name(s.phase)}
                      {blockingPhase(s.phase) && (
                        <>
                          {' '}
                          <ShieldMark />
                        </>
                      )}
                    </span>
                    {current && (
                      <span className='text-xs text-muted-foreground'>
                        {text.about(s.phase)}
                      </span>
                    )}
                  </MomentTip>
                  {(current && actions?.(s, true)) || (
                    <span className='shrink-0 text-xs text-muted-foreground'>
                      {t('admin.events.undefinedSlot')}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
