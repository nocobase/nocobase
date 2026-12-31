/**
 * "Add agent": one drawer for both kinds. The type comes first (two cards: Chat Agent, Coding Agent); below it, an
 * accordion with one section per source — each model service or coding tool, in its own order — and a form that adds a
 * model service or connects a runtime in place. A model whose agent is enabled stays in its source, checked and locked;
 * one whose agent was disabled can be checked, and adding enables that agent again with its settings kept instead of
 * creating another. A source that cannot be used now shows its fix on top of its models. Only one section is open at a time,
 * except while searching, when every source with a match opens.
 * Checking models is all it takes: each becomes an agent named "source · model", with what it is good at filled in
 * from the suggestion when there is one, the default settings ("Add with default settings" lists them) and enabled at
 * once. Who manages model services may also add a chat model by its id, below a service's models or from a search that
 * matched nothing; it joins the service only once it is checked and added. Chat models come from `add-agent-chat.tsx`, coding tools from `add-agent-coding.tsx`.
 */
import {
  useGuardedClose,
  useToaster,
  useUnsavedChanges,
  useUnsavedChangesGuard,
} from '@nocobase/app-client';
import { SYSTEM_SETTINGS_ROUTE_PATH } from '@nocobase/app-client/plugins';
import { useTranslation } from '@nocobase/i18n/client';
import { useQueryClient } from '@tanstack/react-query';
import { ExternalLinkIcon, SearchIcon, XIcon } from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { Link } from 'react-router';
import { cn } from 'cn';

import type { AgentView } from '../../../shared/agents.js';
import { agentsKeys } from '../../api/keys.js';
import { useChatPanel } from '../../chat/provider.js';
import { AgLoadError } from '../../components/ag-states.js';
import { AgTag } from '../../components/ag-tag.js';
import { UnsavedChangesBoundary } from '../../components/unsaved-changes.js';
import { Button } from '../../components/ui/button.js';
import { Checkbox } from '../../components/ui/checkbox.js';
import { Input } from '../../components/ui/input.js';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '../../components/ui/input-group.js';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '../../components/ui/sheet.js';
import { Spinner } from '../../components/ui/spinner.js';
import { errorText, useNotify } from '../../hooks/use-notify.js';
import { AccordionSection, FLASH_KEYFRAMES } from './add-agent-accordion.js';
import { ServiceForm } from './add-agent-chat.js';
import { RuntimeForm } from './add-agent-coding.js';
import { useChatSources } from './use-chat-sources.js';
import { useCodingSources } from './use-coding-sources.js';
import { useWordSpace } from '../../hooks/use-word-space.js';
import {
  ADD_SOURCE_ID,
  addableModels,
  defaultOpen,
  enablesAgent,
  NotOfferedNow,
  ServiceManageRequired,
  matchById,
  matchesModel,
  matchingSources,
  modelIdOf,
  MODELS_SHOWN,
  toggleOpen,
  type Source,
  type SourceEvents,
} from './add-agent-sources.js';
import { KindBadge } from './agent-kind.js';
import type { AgentKindName } from './agent-kind-utils.js';

/** How long a section that just changed flashes. */
const FLASH_MS = 1600;

export function AddAgent({
  open,
  onClose,
  agents,
  onEdit,
}: {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly agents: readonly AgentView[];
  /** Opens an added agent's settings. */
  readonly onEdit: (agent: AgentView) => void;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  // Checked models and the add-source forms' input are lost on close: Escape, the backdrop, the close button and
  // Cancel ask first.
  const guard = useUnsavedChangesGuard();
  const ask = useGuardedClose(guard, onClose);
  // Nothing closes the drawer while the checked models are being added: a failed add still needs them.
  const [adding, setAdding] = useState(false);
  const close = (): void => {
    if (!adding) ask();
  };
  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) close();
      }}
    >
      <SheetContent
        className='w-full gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl'
        data-testid='add-agent'
      >
        <SheetHeader className='shrink-0 border-b'>
          <SheetTitle>{t('agents.add.title')}</SheetTitle>
        </SheetHeader>
        <UnsavedChangesBoundary guard={guard}>
          {open ? (
            <AddFlow
              agents={agents}
              adding={adding}
              onAdding={setAdding}
              onCancel={close}
              onClose={onClose}
              onEdit={(agent) => {
                void guard.confirmDiscard().then((discard) => {
                  if (!discard) return;
                  onClose();
                  onEdit(agent);
                });
              }}
            />
          ) : null}
        </UnsavedChangesBoundary>
      </SheetContent>
    </Sheet>
  );
}

function AddFlow({
  agents,
  adding,
  onAdding,
  onCancel,
  onClose,
  onEdit,
}: {
  readonly agents: readonly AgentView[];
  /** Whether the checked models are being added, which keeps the drawer open. */
  readonly adding: boolean;
  readonly onAdding: (adding: boolean) => void;
  /** Closes after asking about checked models and typed input. */
  readonly onCancel: () => void;
  /** Closes at once, after adding. */
  readonly onClose: () => void;
  readonly onEdit: (agent: AgentView) => void;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const notify = useNotify();
  const toaster = useToaster();
  const panel = useChatPanel();
  const queryClient = useQueryClient();
  const [kind, setKind] = useState<AgentKindName>('chat');
  const [query, setQuery] = useState('');
  // Null follows the default: the first source with a model to add, else the form that adds one.
  const [openIds, setOpenIds] = useState<ReadonlySet<string> | null>(null);
  // While searching, every source with a match is open except those closed since the query last changed; matches are
  // worked out on each render, so models that arrive after typing open their source too.
  const [closedInSearch, setClosedInSearch] = useState<ReadonlySet<string>>(
    new Set(),
  );
  const [defaultsOpen, setDefaultsOpen] = useState(false);
  const [more, setMore] = useState<ReadonlySet<string>>(new Set());
  const [selected, setSelected] = useState<
    Readonly<Record<AgentKindName, ReadonlySet<string>>>
  >({ chat: new Set(), coding: new Set() });
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set());
  const [flash, setFlash] = useState<ReadonlySet<string>>(new Set());
  // Remounting the add-source form clears it.
  const [formKey, setFormKey] = useState(0);
  const markAdded = useUnsavedChanges(
    selected.chat.size + selected.coding.size > 0,
  );

  const flashTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(flashTimer.current), []);

  const flashFor = (ids: readonly string[]) => {
    setFlash(new Set(ids));
    window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setFlash(new Set()), FLASH_MS);
  };
  const events: SourceEvents = {
    onReady: (id, message, options) => {
      if (options?.fresh) setFresh((current) => new Set(current).add(id));
      // Listed in the service by its id and checked, even before the service is read again.
      if (options?.byId) {
        const key = chat.listById(id, options.byId);
        setSelected((all) => ({ ...all, chat: new Set(all.chat).add(key) }));
      }
      setQuery('');
      setOpenIds(new Set([id]));
      setFormKey((key) => key + 1);
      flashFor([id]);
      notify.success(message);
    },
    onRuntime: (result) => {
      setFresh((current) => new Set([...current, ...result.fresh]));
      setQuery('');
      setOpenIds(new Set([result.open]));
      setFormKey((key) => key + 1);
      flashFor(result.flash);
      notify.success(result.message);
    },
  };
  const chat = useChatSources({ agents, active: kind === 'chat', events });
  const coding = useCodingSources({
    agents,
    active: kind === 'coding',
    events,
  });
  const current = kind === 'chat' ? chat : coding;
  const searching = query.trim() !== '';
  // Newly added sources first; the rest keep their own order, whatever their state.
  const available = [
    ...current.sources.filter((source) => fresh.has(source.id)),
    ...current.sources.filter((source) => !fresh.has(source.id)),
  ];
  // Only what can still be checked counts: a model whose runtime went away, or whose source broke, since it was
  // checked drops out of the selection, its count and what adding does.
  const checkable = new Set(
    available.flatMap((source) =>
      addableModels(source).map((model) => model.key),
    ),
  );
  const picked: ReadonlySet<string> = new Set(
    [...selected[kind]].filter((key) => checkable.has(key)),
  );
  const empty = !current.loading && !current.error && available.length === 0;
  const matching = searching ? matchingSources(available, query) : [];
  const isOpen = (id: string): boolean =>
    searching
      ? matching.includes(id) && !closedInSearch.has(id)
      : (openIds ?? new Set([defaultOpen(available)])).has(id);
  const toggle = (id: string) => {
    if (!searching) {
      setOpenIds(toggleOpen(openIds ?? new Set([defaultOpen(available)]), id));
      return;
    }
    const next = new Set(closedInSearch);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setClosedInSearch(next);
  };
  const search = (value: string) => {
    setQuery(value);
    setClosedInSearch(new Set());
    if (!value.trim()) setOpenIds(null);
  };
  const setPicked = (next: ReadonlySet<string>) =>
    setSelected((all) => ({ ...all, [kind]: next }));
  const total = available.reduce(
    (count, source) => count + addableModels(source).length,
    0,
  );
  // What the checked models do: enable a disabled agent again, or add a new one.
  const enabling = available.reduce(
    (count, source) =>
      count +
      addableModels(source).filter(
        (model) => picked.has(model.key) && enablesAgent(model),
      ).length,
    0,
  );
  const creating = picked.size - enabling;
  const typed = available.reduce(
    (count, source) =>
      count +
      source.models.filter((model) => model.byId && picked.has(model.key))
        .length,
    0,
  );

  /**
   * Adds `id` to a source by hand and checks it, or says why not: it is empty, or the model already has an enabled
   * agent. A listed model is checked instead of being listed twice. Null once it is checked and shown.
   */
  const addById = (source: Source, raw: string): ByIdNote | null => {
    const match = matchById(source, raw);
    if (match.kind === 'empty')
      return { error: true, text: t('agents.add.byId.empty') };
    if (match.kind === 'added')
      return {
        error: true,
        text: t('agents.add.byId.added', {
          title: source.title,
          agent: match.agent,
        }),
      };
    const key =
      match.kind === 'listed' ? match.key : source.byId!.add(match.id);
    setSelected((all) => ({ ...all, [kind]: new Set(all[kind]).add(key) }));
    setMore((all) => new Set(all).add(source.id));
    if (match.kind === 'listed')
      return {
        error: false,
        text: t('agents.add.byId.listed', { title: source.title }),
      };
    search('');
    setOpenIds(new Set([source.id]));
    notify.success(
      t('agents.add.byId.done', { title: source.title, id: match.id }),
    );
    return null;
  };
  const removeById = (source: Source, key: string) => {
    source.byId?.remove(key);
    setSelected((all) => {
      const next = new Set(all[kind]);
      next.delete(key);
      return { ...all, [kind]: next };
    });
  };

  async function submit(): Promise<void> {
    if (adding || picked.size === 0) return;
    onAdding(true);
    try {
      const outcome = await current.add([...picked]);
      await queryClient.invalidateQueries({ queryKey: agentsKeys.agents });
      void queryClient.invalidateQueries({ queryKey: ['agents', 'chat'] });
      void queryClient.invalidateQueries({
        queryKey: agentsKeys.availableModelsAll,
      });
      if (outcome.failed.size === 0) {
        const first = outcome.created[0] ?? outcome.enabled[0];
        const made = outcome.created.length;
        const back = outcome.enabled.length;
        toaster.show({
          type: 'success',
          title:
            back === 0
              ? t('agents.add.done', { count: made })
              : made === 0
                ? t('agents.add.doneEnable', { count: back })
                : t('agents.add.doneMixed', { create: made, enable: back }),
          ...(panel.available && first
            ? {
                action: {
                  label: t('agents.add.goChat'),
                  onClick: () =>
                    panel.openChat({ conversationId: null, agentId: first.id }),
                },
              }
            : {}),
        });
        setPicked(new Set());
        markAdded();
        onClose();
        return;
      }
      // Keep only what failed checked, and say why.
      setPicked(new Set(outcome.failed.keys()));
      const reason = [...outcome.failed.values()][0];
      notify.error(
        undefined,
        `${t('agents.add.partial', {
          succeeded: outcome.created.length + outcome.enabled.length,
          failed: outcome.failed.size,
        })} ${
          reason instanceof NotOfferedNow
            ? t('agents.add.notOfferedNow')
            : reason instanceof ServiceManageRequired
              ? t('agents.add.serviceManageRequired')
              : errorText(t, reason, t('common.requestFailed'))
        }`.trim(),
      );
    } finally {
      onAdding(false);
    }
  }

  const addSection = (
    <AccordionSection
      id={ADD_SOURCE_ID}
      open={isOpen(ADD_SOURCE_ID)}
      onToggle={() => toggle(ADD_SOURCE_ID)}
      testId='add-agent-add-source'
      header={
        <>
          <span className='shrink-0 font-medium text-primary'>
            {t(
              kind === 'chat'
                ? 'agents.add.addService'
                : 'agents.add.addRuntime',
            )}
          </span>
          <span className='hidden min-w-0 flex-1 truncate text-xs text-muted-foreground sm:block'>
            {empty
              ? ''
              : t(
                  kind === 'chat'
                    ? 'agents.add.addServiceHint'
                    : 'agents.add.addRuntimeHint',
                )}
          </span>
          {empty ? (
            <AgTag tone='amber' className='ml-auto'>
              {t('agents.add.firstStep')}
            </AgTag>
          ) : null}
        </>
      }
    >
      {!current.canAddSource ? (
        <p className='px-3 py-3.5 text-sm text-muted-foreground sm:pl-9'>
          {t(
            kind === 'chat'
              ? 'agents.add.askAdminService'
              : 'agents.add.askAdminRuntime',
          )}
        </p>
      ) : kind === 'chat' ? (
        <ServiceForm
          key={formKey}
          first={empty}
          services={chat.services}
          events={events}
        />
      ) : (
        <RuntimeForm
          key={formKey}
          first={empty}
          groups={coding.groups}
          events={events}
        />
      )}
    </AccordionSection>
  );
  let sections: ReactNode;
  if (current.error)
    sections = (
      <>
        <div className='p-3'>
          <AgLoadError
            title={t('agents.loadFailed')}
            error={current.error}
            onRetry={current.retry}
          />
        </div>
        {addSection}
      </>
    );
  else if (current.loading)
    sections = (
      <p
        role='status'
        className='flex items-center gap-2 p-3 text-sm text-muted-foreground'
      >
        <Spinner />
        {t('common.loading')}
      </p>
    );
  else {
    // Every source is listed, one without models too; a search shows only those with a match.
    const shown = searching
      ? available.filter((source) =>
          source.models.some((model) => matchesModel(model, query)),
        )
      : available;
    sections = (
      <>
        {searching && shown.length === 0 ? (
          <NoMatch
            query={query.trim()}
            targets={
              kind === 'chat'
                ? available.filter((source) => source.byId && !source.problem)
                : []
            }
            ask={kind === 'chat' && !current.canAddSource}
            onAdd={(source) => addById(source, query)}
          />
        ) : null}
        {shown.map((source) => (
          <SourceSection
            key={source.id}
            kind={kind}
            source={source}
            query={query}
            open={isOpen(source.id)}
            onToggle={() => toggle(source.id)}
            fresh={fresh.has(source.id)}
            flash={flash.has(source.id)}
            showAll={searching || more.has(source.id)}
            onShowAll={() => setMore((all) => new Set(all).add(source.id))}
            picked={picked}
            onPick={setPicked}
            onEdit={(id) => {
              const agent = agents.find((candidate) => candidate.id === id);
              if (agent) onEdit(agent);
            }}
            onAddById={(id) => addById(source, id)}
            onRemoveById={(key) => removeById(source, key)}
          />
        ))}
        {searching || (kind === 'chat' && !current.canAddSource && !empty)
          ? null
          : addSection}
      </>
    );
  }

  return (
    <>
      <style>{FLASH_KEYFRAMES}</style>
      <div className='flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4'>
        <section className='space-y-2'>
          <h3 className='text-sm font-medium'>{t('agents.add.type')}</h3>
          <div
            className='grid gap-2.5 sm:grid-cols-2'
            role='radiogroup'
            aria-label={t('agents.add.type')}
          >
            {(['chat', 'coding'] as const).map((value) => (
              <button
                key={value}
                type='button'
                role='radio'
                aria-checked={kind === value}
                className={cn(
                  'flex flex-col gap-1 rounded-lg border p-3 text-left transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
                  kind === value
                    ? 'border-primary bg-primary/5 ring-3 ring-primary/10'
                    : 'hover:bg-muted/50',
                )}
                data-testid={`agents-add-${value}`}
                onClick={() => {
                  if (kind === value) return;
                  setKind(value);
                  setQuery('');
                  setOpenIds(null);
                }}
              >
                <span className='flex items-center gap-2 font-medium'>
                  {t(`agents.kinds.${value}`)}
                  <KindBadge kind={value} />
                </span>
                <span className='text-sm text-muted-foreground'>
                  {t(
                    value === 'chat'
                      ? 'agents.kinds.chatHint'
                      : 'agents.kinds.codingHint',
                  )}
                </span>
              </button>
            ))}
          </div>
        </section>
        <section className='space-y-2.5'>
          <h3 className='text-sm font-medium'>{t('agents.add.models')}</h3>
          {empty || current.loading || current.error ? null : (
            <InputGroup className='h-9'>
              <InputGroupAddon>
                <SearchIcon />
              </InputGroupAddon>
              <InputGroupInput
                value={query}
                onChange={(event) => search(event.target.value)}
                placeholder={t('agents.add.search', { count: total })}
                aria-label={t('agents.add.search', { count: total })}
                data-testid='add-agent-search'
              />
              {query ? (
                <InputGroupAddon align='inline-end'>
                  <Button
                    type='button'
                    variant='ghost'
                    size='icon-xs'
                    aria-label={t('agents.add.clearSearch')}
                    onClick={() => search('')}
                  >
                    <XIcon />
                  </Button>
                </InputGroupAddon>
              ) : null}
            </InputGroup>
          )}
          <div
            className='overflow-hidden rounded-lg border'
            data-testid='add-agent-sources'
          >
            {sections}
          </div>
        </section>
        {picked.size > 0 ? (
          <div className='overflow-hidden rounded-lg border'>
            <AccordionSection
              id='defaults'
              open={defaultsOpen}
              onToggle={() => setDefaultsOpen((value) => !value)}
              muted
              testId='add-agent-defaults'
              header={<DefaultsHeader kind={kind} />}
            >
              <Defaults kind={kind} />
            </AccordionSection>
          </div>
        ) : null}
      </div>
      <div className='flex shrink-0 items-center gap-2 border-t p-4'>
        <span
          className='mr-auto text-sm text-muted-foreground'
          data-testid='add-agent-hint'
        >
          {picked.size > 0
            ? enabling === 0
              ? t('agents.add.selected', { count: picked.size })
              : creating === 0
                ? t('agents.add.selectedEnable', {
                    count: picked.size,
                    enable: enabling,
                  })
                : t('agents.add.selectedMixed', {
                    count: picked.size,
                    create: creating,
                    enable: enabling,
                  })
            : empty
              ? t(
                  kind === 'chat'
                    ? 'agents.add.hintNoService'
                    : 'agents.add.hintNoRuntime',
                )
              : t('agents.add.hint')}
          {typed > 0 ? t('agents.add.byId.count', { n: typed }) : null}
        </span>
        <Button
          variant='outline'
          type='button'
          disabled={adding}
          onClick={onCancel}
        >
          {t('actions.cancel')}
        </Button>
        <Button
          type='button'
          disabled={picked.size === 0 || adding}
          onClick={() => void submit()}
          data-testid='add-agent-submit'
        >
          {adding ? <Spinner data-icon='inline-start' /> : null}
          {picked.size === 0
            ? t('agents.add.submit')
            : enabling === 0
              ? t('agents.add.submitCount', { count: creating })
              : creating === 0
                ? t('agents.add.submitEnable', { count: enabling })
                : t('agents.add.submitMixed', {
                    create: creating,
                    enable: enabling,
                  })}
        </Button>
      </div>
    </>
  );
}

function SourceSection({
  kind,
  source,
  query,
  open,
  onToggle,
  fresh,
  flash,
  showAll,
  onShowAll,
  picked,
  onPick,
  onEdit,
  onAddById,
  onRemoveById,
}: {
  readonly kind: AgentKindName;
  readonly source: Source;
  readonly query: string;
  readonly open: boolean;
  readonly onToggle: () => void;
  readonly fresh: boolean;
  readonly flash: boolean;
  readonly showAll: boolean;
  readonly onShowAll: () => void;
  readonly picked: ReadonlySet<string>;
  readonly onPick: (next: ReadonlySet<string>) => void;
  /** Opens the agent a model was added as. */
  readonly onEdit: (agentId: string) => void;
  readonly onAddById: (id: string) => ByIdNote | null;
  readonly onRemoveById: (key: string) => void;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const gap = useWordSpace();
  const searching = query.trim() !== '';
  const models = source.models.filter((model) => matchesModel(model, query));
  const shown = showAll ? models : models.slice(0, MODELS_SHOWN);
  const free = addableModels(source);
  const freeShown = free.filter((model) => matchesModel(model, query));
  const chosen = free.filter((model) => picked.has(model.key)).length;
  const added = source.models.filter((model) => model.agent).length;
  const disabled = source.models.filter(enablesAgent).length;
  const allOn =
    freeShown.length > 0 && freeShown.every((m) => picked.has(m.key));
  // Muted when every model has an enabled agent, or the source cannot be used now.
  const done =
    !source.problem &&
    source.models.length > 0 &&
    source.models.every((model) => model.agent?.enabled);
  const toggleModel = (key: string) => {
    const next = new Set(picked);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    onPick(next);
  };
  const total = t('agents.add.total', { count: source.models.length });
  const counts = searching
    ? t('agents.add.matches', { count: models.length })
    : added > 0
      ? `${
          disabled > 0
            ? t('agents.add.addedCountDisabled', { count: added, disabled })
            : t('agents.add.addedCount', { count: added })
        } / ${total}`
      : source.models.length > 0
        ? total
        : '';
  return (
    <AccordionSection
      id={source.id}
      open={open}
      onToggle={onToggle}
      flash={flash}
      muted={source.problem !== null || done}
      testId={`add-agent-source-${source.id}`}
      header={
        <>
          <span
            className={cn(
              // On a phone the counts wrap before the name breaks letter by letter.
              'min-w-0 break-words max-sm:min-w-20',
              source.problem || done ? 'font-normal' : 'font-medium',
            )}
          >
            {source.title}
          </span>
          {fresh ? <AgTag tone='blue'>{t('agents.add.new')}</AgTag> : null}
          <span className='hidden min-w-0 truncate text-xs text-muted-foreground sm:block'>
            {source.subtitle}
          </span>
          <span className='flex-1' />
          <span className='text-xs text-muted-foreground max-sm:text-right sm:shrink-0'>
            {chosen > 0 && !searching ? (
              <b className='font-medium text-primary'>
                {t('agents.add.chosen', { count: chosen })}
                {' · '}
              </b>
            ) : null}
            {counts}
          </span>
          {source.problem ? (
            <AgTag tone='amber' dot className='shrink-0'>
              {source.problem.label}
            </AgTag>
          ) : done ? (
            <AgTag tone='grey' className='shrink-0'>
              {t('agents.add.allAdded')}
            </AgTag>
          ) : (
            <AgTag tone='green' dot className='shrink-0'>
              {t(kind === 'chat' ? 'agents.add.connected' : 'agents.add.ready')}
            </AgTag>
          )}
        </>
      }
    >
      {source.problem ? (
        <div
          className='space-y-2 border-b bg-amber-50/60 px-3 py-2.5 sm:pl-9 dark:bg-amber-950/20'
          data-testid={`add-agent-fix-${source.id}`}
        >
          <p className='text-xs'>{source.problem.why}</p>
          {source.problem.fix}
        </div>
      ) : (
        <div className='flex flex-wrap items-center gap-x-3 gap-y-1 border-b bg-muted/20 px-3 py-2 text-xs text-muted-foreground'>
          <span className={cn(source.models.length > 0 && 'hidden sm:inline')}>
            {t(
              source.models.length === 0
                ? 'agents.add.noModels'
                : done
                  ? kind === 'chat'
                    ? 'agents.add.allAddedService'
                    : 'agents.add.allAddedTool'
                  : kind === 'chat'
                    ? 'agents.add.fromService'
                    : 'agents.add.fromTool',
            )}
          </span>
          <span className='flex-1' />
          {source.actions}
          {source.pageLink ? (
            <Link
              to={`${SYSTEM_SETTINGS_ROUTE_PATH}/${kind === 'chat' ? 'models' : 'runtimes'}`}
              className='inline-flex items-center gap-1 text-primary hover:underline'
            >
              {t(
                kind === 'chat'
                  ? 'agents.add.editService'
                  : 'agents.add.viewRuntimes',
              )}
              <ExternalLinkIcon className='size-3' />
            </Link>
          ) : null}
          {freeShown.length > 1 ? (
            <button
              type='button'
              className='text-primary hover:underline'
              onClick={() => {
                const next = new Set(picked);
                for (const model of freeShown)
                  if (allOn) next.delete(model.key);
                  else next.add(model.key);
                onPick(next);
              }}
              data-testid={`add-agent-select-all-${source.id}`}
            >
              {t(allOn ? 'agents.add.selectNone' : 'agents.add.selectAll')}
            </button>
          ) : null}
        </div>
      )}
      {shown.map((model) => {
        const modelId = modelIdOf(model);
        const name = (
          <span className='block break-words text-sm'>
            {model.label}{' '}
            {model.id ? (
              <span className='font-mono text-xs text-muted-foreground'>
                {model.id}
              </span>
            ) : null}
          </span>
        );
        if (model.agent?.enabled) {
          const agent = model.agent;
          return (
            <div
              key={model.key}
              className='flex items-start gap-2.5 border-t bg-muted/20 px-3 py-2.5 first:border-t-0 sm:pl-9'
              title={t('agents.add.lockedHint')}
              data-testid={`add-agent-added-${agent.id}`}
            >
              {/* Locked: greyed out so it reads apart from a model checked to add. */}
              <Checkbox
                className='mt-0.5 opacity-50 grayscale'
                checked
                disabled
                aria-label={model.label}
              />
              <span className='min-w-0 flex-1'>
                {name}
                <span className='mt-0.5 block text-xs text-muted-foreground'>
                  {t('agents.add.addedAs')}
                  {gap}
                  <button
                    type='button'
                    className='text-primary hover:underline'
                    onClick={() => onEdit(agent.id)}
                  >
                    {agent.name}
                  </button>
                </span>
              </span>
              {agent.auto ? (
                <AgTag tone='grey'>{t('agents.add.autoAdded')}</AgTag>
              ) : null}
              <AgTag tone='grey'>{t('agents.add.addedTag')}</AgTag>
            </div>
          );
        }
        // Not checkable: its source cannot be used now, or no runtime offers this model now. A disabled agent still
        // opens from here, so its settings can be looked at before fixing.
        if (source.problem || model.unavailable)
          return (
            <div
              key={model.key}
              className='flex items-start gap-2.5 border-t px-3 py-2.5 text-muted-foreground first:border-t-0 sm:pl-9'
              data-testid={
                model.agent
                  ? `add-agent-disabled-${model.agent.id}`
                  : `add-agent-model-${modelId}`
              }
            >
              <Checkbox
                className='mt-0.5'
                checked={false}
                disabled
                aria-label={model.label}
              />
              <span className='min-w-0 flex-1'>
                {name}
                {model.agent ? (
                  <span className='mt-0.5 block text-xs'>
                    {t('agents.add.existingAgent')}
                    {gap}
                    <button
                      type='button'
                      className='text-primary hover:underline'
                      onClick={() => onEdit(model.agent!.id)}
                    >
                      {model.agent.name}
                    </button>
                    {t('agents.add.existingDisabled')}
                  </span>
                ) : null}
              </span>
              {model.unavailable ? (
                <AgTag tone='grey'>{t('agents.unavailableNow')}</AgTag>
              ) : null}
              {model.agent ? (
                <AgTag tone='grey'>{t('agents.add.disabledTag')}</AgTag>
              ) : null}
            </div>
          );
        const on = picked.has(model.key);
        if (model.byId)
          return (
            <div
              key={model.key}
              className={cn(
                'flex items-start gap-2.5 border-t px-3 py-2.5 first:border-t-0 sm:pl-9',
                on ? 'bg-primary/5' : 'hover:bg-muted/40',
              )}
              data-testid={`add-agent-model-${modelId}`}
            >
              <Checkbox
                className='mt-0.5'
                checked={on}
                aria-label={model.label}
                onCheckedChange={() => toggleModel(model.key)}
              />
              <span className='min-w-0 flex-1'>
                <span className='block font-mono text-sm break-all'>
                  {modelId}
                </span>
                <span className='mt-0.5 block text-xs text-muted-foreground'>
                  {t(on ? 'agents.add.byId.onSubmit' : 'agents.add.byId.off', {
                    title: source.title,
                  })}
                </span>
              </span>
              <AgTag tone='blue'>{t('agents.add.byId.tag')}</AgTag>
              <button
                type='button'
                className='shrink-0 text-xs text-primary hover:underline'
                onClick={() => onRemoveById(model.key)}
                data-testid={`add-agent-remove-${modelId}`}
              >
                {t('agents.add.byId.remove')}
              </button>
            </div>
          );
        const disabledAgent = model.agent;
        return (
          <label
            key={model.key}
            className={cn(
              'flex cursor-pointer items-start gap-2.5 border-t px-3 py-2.5 first:border-t-0 sm:pl-9',
              on ? 'bg-primary/5' : 'hover:bg-muted/40',
            )}
            data-testid={
              disabledAgent
                ? `add-agent-disabled-${disabledAgent.id}`
                : `add-agent-model-${modelId}`
            }
          >
            <Checkbox
              className='mt-0.5'
              checked={on}
              aria-label={model.label}
              onCheckedChange={() => toggleModel(model.key)}
            />
            <span className='min-w-0 flex-1'>
              {name}
              {disabledAgent ? (
                <span
                  className={cn(
                    'mt-0.5 block text-xs',
                    on
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-muted-foreground',
                  )}
                >
                  {t(on ? 'agents.add.willEnable' : 'agents.add.existingAgent')}
                  {gap}
                  <button
                    type='button'
                    className='text-primary hover:underline'
                    onClick={(event) => {
                      // A link inside the row's label: open the agent, do not toggle the model.
                      event.preventDefault();
                      onEdit(disabledAgent.id);
                    }}
                  >
                    {disabledAgent.name}
                  </button>
                  {t(
                    on
                      ? 'agents.add.keepSettings'
                      : 'agents.add.existingDisabled',
                  )}
                </span>
              ) : model.goodAt ? (
                <span className='mt-0.5 block text-xs text-muted-foreground'>
                  {t('agents.add.goodAt', { text: model.goodAt })}
                </span>
              ) : null}
            </span>
            {model.tags.map((tag) => (
              <AgTag key={tag} tone='grey'>
                {tag}
              </AgTag>
            ))}
            {disabledAgent ? (
              <AgTag tone='grey'>{t('agents.add.disabledTag')}</AgTag>
            ) : null}
          </label>
        );
      })}
      {source.byId && !source.problem && !searching ? (
        <AddById
          // Starts again once models arrive, as the input stops being the only way in.
          key={source.models.length === 0 ? 'empty' : 'listed'}
          title={source.title}
          sourceId={source.id}
          startOpen={source.models.length === 0}
          onAdd={onAddById}
        />
      ) : null}
      {shown.length < models.length ? (
        <div className='border-t px-3 py-2 text-sm sm:pl-9'>
          <Button
            type='button'
            variant='link'
            size='sm'
            className='h-auto p-0'
            onClick={onShowAll}
            data-testid={`add-agent-more-${source.id}`}
          >
            {t('agents.add.showMore', { count: models.length - shown.length })}
          </Button>
          <span className='ml-2 text-xs text-muted-foreground'>
            {t('agents.add.orSearch')}
          </span>
        </div>
      ) : null}
    </AccordionSection>
  );
}

/** What adding a model by its id says below the input: why it was not added, or that the listed one was checked. */
interface ByIdNote {
  readonly error: boolean;
  readonly text: string;
}

/** "+ Add by model ID" below a service's models: an input that adds the id to the service and checks it. */
function AddById({
  title,
  sourceId,
  startOpen,
  onAdd,
}: {
  readonly title: string;
  readonly sourceId: string;
  /** Open at once where the provider listed no models, as typing an id is then the only way. */
  readonly startOpen: boolean;
  readonly onAdd: (id: string) => ByIdNote | null;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const [open, setOpen] = useState(startOpen);
  const [value, setValue] = useState('');
  const [note, setNote] = useState<ByIdNote | null>(null);
  if (!open)
    return (
      <div className='border-t px-3 py-2.5 text-sm sm:pl-9'>
        <button
          type='button'
          className='text-primary hover:underline'
          onClick={() => {
            setOpen(true);
            setValue('');
            setNote(null);
          }}
          data-testid={`add-agent-by-id-${sourceId}`}
        >
          {t('agents.add.byId.open')}
        </button>
        <span className='ml-2 hidden text-xs text-muted-foreground sm:inline'>
          {t('agents.add.byId.openHint')}
        </span>
      </div>
    );
  const submit = () => {
    const answer = onAdd(value);
    setNote(answer);
    if (answer === null) {
      setValue('');
      setOpen(startOpen);
    }
  };
  return (
    <form
      className='space-y-1.5 border-t px-3 py-2.5 sm:pl-9'
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      data-testid={`add-agent-by-id-form-${sourceId}`}
    >
      <label
        className='block text-sm font-medium'
        htmlFor={`add-agent-by-id-input-${sourceId}`}
      >
        {t('agents.add.byId.title', { title })}
      </label>
      <div className='flex gap-2'>
        <Input
          id={`add-agent-by-id-input-${sourceId}`}
          className='h-8 min-w-0 flex-1 font-mono'
          // Focus follows the click that opened it; a service without models opens it on its own and leaves focus be.
          autoFocus={!startOpen}
          value={value}
          placeholder={t('agents.add.byId.placeholder')}
          aria-invalid={note?.error || undefined}
          onChange={(event) => {
            setValue(event.target.value);
            setNote(null);
          }}
          data-testid={`add-agent-by-id-input-${sourceId}`}
        />
        <Button type='submit' size='sm'>
          {t('agents.add.byId.add')}
        </Button>
        {startOpen ? null : (
          <Button
            type='button'
            size='sm'
            variant='outline'
            onClick={() => setOpen(false)}
          >
            {t('actions.cancel')}
          </Button>
        )}
      </div>
      <p
        className={cn(
          'text-xs',
          note?.error ? 'text-destructive' : 'text-muted-foreground',
        )}
        data-testid={`add-agent-by-id-note-${sourceId}`}
      >
        {note?.text ?? t('agents.add.byId.hint')}
      </p>
    </form>
  );
}

/**
 * A search that matched no model: who manages model services may add the query as a model id to any usable service,
 * anyone else is told whom to ask.
 */
function NoMatch({
  query,
  targets,
  ask,
  onAdd,
}: {
  readonly query: string;
  /** The services the query can be added to as a model id. */
  readonly targets: readonly Source[];
  /** Whether to say whom to ask for a model the list lacks: who cannot manage model services. */
  readonly ask: boolean;
  readonly onAdd: (source: Source) => void;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  if (targets.length === 0)
    return (
      <p
        className='px-3 py-3.5 text-sm text-muted-foreground'
        data-testid='add-agent-no-match'
      >
        {t(ask ? 'agents.add.noMatchAsk' : 'agents.add.noMatch', { query })}
      </p>
    );
  return (
    <div className='space-y-2 px-3 py-3.5' data-testid='add-agent-no-match'>
      <p className='text-sm'>{t('agents.add.byId.noMatch', { query })}</p>
      <div className='flex flex-wrap gap-2'>
        {targets.map((source) => (
          <Button
            key={source.id}
            type='button'
            size='sm'
            variant='outline'
            className='h-auto max-w-full py-1 whitespace-normal'
            onClick={() => onAdd(source)}
            data-testid={`add-agent-no-match-${source.id}`}
          >
            {t('agents.add.byId.addTo', { id: query, title: source.title })}
          </Button>
        ))}
      </div>
    </div>
  );
}

const CHAT_DEFAULTS = [
  'name',
  'goodAt',
  'effort',
  'audience',
  'actionScope',
  'webSearch',
  'state',
] as const;
const CODING_DEFAULTS = [
  'name',
  'goodAt',
  'permission',
  'effort',
  'where',
  'audience',
  'actionScope',
  'state',
] as const;

function DefaultsHeader({
  kind,
}: {
  readonly kind: AgentKindName;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const rows = kind === 'chat' ? CHAT_DEFAULTS : CODING_DEFAULTS;
  return (
    <>
      <span className='shrink-0 font-medium text-foreground'>
        {t('agents.add.defaults.title')}
      </span>
      <span className='hidden min-w-0 truncate text-xs sm:block'>
        {rows
          .slice(1, 4)
          .map((row) => t(`agents.add.defaults.${kind}.${row}`))
          .join(' · ')}
        …
      </span>
      <span className='flex-1' />
      <span className='hidden shrink-0 text-xs sm:inline'>
        {t('agents.add.defaults.later')}
      </span>
    </>
  );
}

function Defaults({ kind }: { readonly kind: AgentKindName }): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const rows = kind === 'chat' ? CHAT_DEFAULTS : CODING_DEFAULTS;
  return (
    <dl className='grid grid-cols-1 gap-x-3 gap-y-1.5 px-3 py-3 text-sm sm:grid-cols-[8rem_1fr] sm:pl-9'>
      {rows.map((row) => (
        <div key={row} className='contents'>
          <dt className='text-muted-foreground'>
            {t(`agents.add.defaults.labels.${row}`)}
          </dt>
          <dd className='mb-1 sm:mb-0'>
            {t(`agents.add.defaults.${kind}.${row}`)}
          </dd>
        </div>
      ))}
    </dl>
  );
}
