/**
 * "Add agent": one drawer for both kinds. The type comes first (two cards: Chat Agent, Coding Agent); below it, an
 * accordion of where models come from — each model service or coding tool that has models to add, then the sources
 * unavailable now (fixed in place), the agents already added, and a form that adds a model service or connects a
 * runtime in place. Only one section is open at a time, except while searching, when every source with a match opens.
 * Checking models is all it takes: each becomes an agent named "source · model", with what it is good at filled in
 * from the suggestion when there is one, the default settings ("Add with default settings" lists them) and enabled at
 * once. Chat models come from `add-agent-chat.tsx`, coding tools from `add-agent-coding.tsx`.
 */
import { useToaster } from '@nocobase/app-client';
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
import { AgTag, type Tone } from '../../components/ag-tag.js';
import { Button } from '../../components/ui/button.js';
import { Checkbox } from '../../components/ui/checkbox.js';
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
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { errorText, useNotify } from '../../hooks/use-notify.js';
import { AccordionSection, FLASH_KEYFRAMES } from './add-agent-accordion.js';
import { ServiceForm } from './add-agent-chat.js';
import { RuntimeForm } from './add-agent-coding.js';
import { useChatSources } from './use-chat-sources.js';
import { useCodingSources } from './use-coding-sources.js';
import {
  ADD_SOURCE_ID,
  ADDED_ID,
  defaultOpen,
  matchesModel,
  matchingSources,
  MODELS_SHOWN,
  toggleOpen,
  UNAVAILABLE_ID,
  type AvailableSource,
  type KindSources,
  type SourceEvents,
} from './add-agent-sources.js';
import { KindBadge } from './agent-kind.js';
import type { AgentKindName } from './agent-kind-utils.js';
import type { AgentState } from './agent-state.js';

const STATE_TONE: Readonly<Record<AgentState, Tone>> = {
  enabled: 'green',
  disabled: 'grey',
  unreported: 'slate',
};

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
  const { t } = useTranslation();
  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <SheetContent
        className='w-full gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-[640px]'
        data-testid='add-agent'
      >
        <SheetHeader className='shrink-0 border-b'>
          <SheetTitle>{t('agents.add.title')}</SheetTitle>
        </SheetHeader>
        {open ? (
          <AddFlow
            agents={agents}
            onClose={onClose}
            onEdit={(agent) => {
              onClose();
              onEdit(agent);
            }}
          />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function AddFlow({
  agents,
  onClose,
  onEdit,
}: {
  readonly agents: readonly AgentView[];
  readonly onClose: () => void;
  readonly onEdit: (agent: AgentView) => void;
}): ReactElement {
  const { t } = useTranslation();
  const notify = useNotify();
  const toaster = useToaster();
  const panel = useChatPanel();
  const queryClient = useQueryClient();
  const [kind, setKind] = useState<AgentKindName>('chat');
  const [query, setQuery] = useState('');
  // Null follows the default: the first source with a model to add, else the form that adds one.
  const [openIds, setOpenIds] = useState<ReadonlySet<string> | null>(null);
  const [defaultsOpen, setDefaultsOpen] = useState(false);
  const [more, setMore] = useState<ReadonlySet<string>>(new Set());
  const [selected, setSelected] = useState<
    Readonly<Record<AgentKindName, ReadonlySet<string>>>
  >({ chat: new Set(), coding: new Set() });
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set());
  const [flash, setFlash] = useState<ReadonlySet<string>>(new Set());
  // Remounting the add-source form clears it.
  const [formKey, setFormKey] = useState(0);
  const [adding, setAdding] = useState(false);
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
  const coding = useCodingSources({ agents, active: kind === 'coding' });
  const current = kind === 'chat' ? chat : coding;
  const picked = selected[kind];
  const searching = query.trim() !== '';
  // Newly added sources first.
  const available = [
    ...current.available.filter((source) => fresh.has(source.id)),
    ...current.available.filter((source) => !fresh.has(source.id)),
  ];
  const empty =
    !current.loading &&
    !current.error &&
    available.length === 0 &&
    current.unavailable.length === 0 &&
    current.added.length === 0;
  const isOpen = (id: string): boolean =>
    (openIds ?? new Set([defaultOpen(available)])).has(id);
  const toggle = (id: string) =>
    setOpenIds(
      toggleOpen(openIds ?? new Set([defaultOpen(available)]), id, searching),
    );
  const search = (value: string) => {
    setQuery(value);
    setOpenIds(
      value.trim() ? new Set(matchingSources(available, value)) : null,
    );
  };
  const setPicked = (next: ReadonlySet<string>) =>
    setSelected((all) => ({ ...all, [kind]: next }));
  const total = available.reduce(
    (count, source) => count + source.models.length,
    0,
  );

  async function submit(): Promise<void> {
    if (adding || picked.size === 0) return;
    setAdding(true);
    try {
      const outcome = await current.add([...picked]);
      await queryClient.invalidateQueries({ queryKey: agentsKeys.agents });
      void queryClient.invalidateQueries({ queryKey: ['agents', 'chat'] });
      void queryClient.invalidateQueries({
        queryKey: agentsKeys.availableModelsAll,
      });
      if (outcome.failed.size === 0) {
        const first = outcome.created[0];
        toaster.show({
          type: 'success',
          title: t('agents.add.done', { count: outcome.created.length }),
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
        onClose();
        return;
      }
      // Keep only what failed checked, and say why.
      setPicked(new Set(outcome.failed.keys()));
      const reason = [...outcome.failed.values()][0];
      notify.error(
        undefined,
        `${t('agents.add.partial', {
          succeeded: outcome.created.length,
          failed: outcome.failed.size,
        })} ${errorText(t, reason, '')}`.trim(),
      );
    } finally {
      setAdding(false);
    }
  }

  let sections: ReactNode;
  if (current.error)
    sections = (
      <div className='p-3'>
        <AgLoadError
          title={t('agents.loadFailed')}
          error={current.error}
          onRetry={current.retry}
        />
      </div>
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
    const shown = available.filter((source) =>
      source.models.some((model) => matchesModel(model, query)),
    );
    sections = (
      <>
        {searching && shown.length === 0 ? (
          <p className='px-3 py-3.5 text-sm text-muted-foreground'>
            {t('agents.add.noMatch', { query: query.trim() })}
          </p>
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
          />
        ))}
        <UnavailableSection
          kind={kind}
          sources={current}
          query={query}
          open={isOpen(UNAVAILABLE_ID)}
          onToggle={() => toggle(UNAVAILABLE_ID)}
          flash={flash}
        />
        <AddedSection
          sources={current}
          agents={agents}
          query={query}
          open={isOpen(ADDED_ID)}
          onToggle={() => toggle(ADDED_ID)}
          onEdit={onEdit}
        />
        {searching ? null : (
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
        )}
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
        <span className='mr-auto text-sm text-muted-foreground'>
          {picked.size > 0
            ? t('agents.add.selected', { count: picked.size })
            : empty
              ? t(
                  kind === 'chat'
                    ? 'agents.add.hintNoService'
                    : 'agents.add.hintNoRuntime',
                )
              : t('agents.add.hint')}
        </span>
        <Button variant='outline' type='button' onClick={onClose}>
          {t('actions.cancel')}
        </Button>
        <Button
          type='button'
          disabled={picked.size === 0 || adding}
          onClick={() => void submit()}
          data-testid='add-agent-submit'
        >
          {adding ? <Spinner data-icon='inline-start' /> : null}
          {picked.size > 0
            ? t('agents.add.submitCount', { count: picked.size })
            : t('agents.add.submit')}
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
}: {
  readonly kind: AgentKindName;
  readonly source: AvailableSource;
  readonly query: string;
  readonly open: boolean;
  readonly onToggle: () => void;
  readonly fresh: boolean;
  readonly flash: boolean;
  readonly showAll: boolean;
  readonly onShowAll: () => void;
  readonly picked: ReadonlySet<string>;
  readonly onPick: (next: ReadonlySet<string>) => void;
}): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const notify = useNotify();
  const searching = query.trim() !== '';
  const models = source.models.filter((model) => matchesModel(model, query));
  const shown = showAll ? models : models.slice(0, MODELS_SHOWN);
  const chosen = models.filter((model) => picked.has(model.key)).length;
  const allOn = models.length > 0 && chosen === models.length;
  const toggleModel = (key: string) => {
    const next = new Set(picked);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    onPick(next);
  };
  const testConnection = async () => {
    try {
      const check = await api.checkConnection({
        service: source.id,
        model: source.models[0]?.key.split('\u0000')[1] ?? '',
        kind: 'chat',
        dimensions: null,
      });
      if (check.ok) notify.success(t('agents.add.connectionOk'));
      else
        notify.error(
          undefined,
          t('agents.add.connectionFailed', { message: check.message ?? '' }),
        );
    } catch (error) {
      notify.error(error);
    }
  };
  return (
    <AccordionSection
      id={source.id}
      open={open}
      onToggle={onToggle}
      flash={flash}
      testId={`add-agent-source-${source.id}`}
      header={
        <>
          <span className='shrink-0 font-medium'>{source.title}</span>
          {fresh ? <AgTag tone='blue'>{t('agents.add.new')}</AgTag> : null}
          <span className='hidden min-w-0 truncate text-xs text-muted-foreground sm:block'>
            {source.subtitle}
          </span>
          <span className='flex-1' />
          <span className='shrink-0 text-xs text-muted-foreground'>
            {chosen > 0 ? (
              <b className='font-medium text-primary'>
                {t('agents.add.chosen', { count: chosen })}
                {' / '}
              </b>
            ) : null}
            {searching
              ? t('agents.add.matches', { count: models.length })
              : t('agents.add.addable', { count: source.models.length })}
          </span>
          <AgTag tone='green' dot className='hidden sm:inline-flex'>
            {t(kind === 'chat' ? 'agents.add.connected' : 'agents.add.ready')}
          </AgTag>
        </>
      }
    >
      <div className='flex flex-wrap items-center gap-x-3 gap-y-1 border-b bg-muted/20 px-3 py-2 text-xs text-muted-foreground'>
        <span className='hidden sm:inline'>
          {t(
            kind === 'chat' ? 'agents.add.fromService' : 'agents.add.fromTool',
          )}
        </span>
        <span className='flex-1' />
        {kind === 'chat' ? (
          <button
            type='button'
            className='text-primary hover:underline'
            onClick={() => void testConnection()}
          >
            {t('agents.add.testConnection')}
          </button>
        ) : null}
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
        {models.length > 1 ? (
          <button
            type='button'
            className='text-primary hover:underline'
            onClick={() => {
              const next = new Set(picked);
              for (const model of models)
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
      {shown.map((model) => {
        const on = picked.has(model.key);
        return (
          <label
            key={model.key}
            className={cn(
              'flex cursor-pointer items-start gap-2.5 border-t px-3 py-2.5 first:border-t-0 sm:pl-9',
              on ? 'bg-primary/5' : 'hover:bg-muted/40',
            )}
            data-testid={`add-agent-model-${model.key.split('\u0000')[1]}`}
          >
            <Checkbox
              className='mt-0.5'
              checked={on}
              aria-label={model.label}
              onCheckedChange={() => toggleModel(model.key)}
            />
            <span className='min-w-0 flex-1'>
              <span className='block break-words text-sm'>
                {model.label}{' '}
                {model.id ? (
                  <span className='font-mono text-xs text-muted-foreground'>
                    {model.id}
                  </span>
                ) : null}
              </span>
              {model.goodAt ? (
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
          </label>
        );
      })}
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

function UnavailableSection({
  kind,
  sources,
  query,
  open,
  onToggle,
  flash,
}: {
  readonly kind: AgentKindName;
  readonly sources: KindSources;
  readonly query: string;
  readonly open: boolean;
  readonly onToggle: () => void;
  readonly flash: ReadonlySet<string>;
}): ReactElement | null {
  const { t } = useTranslation();
  const needle = query.trim().toLowerCase();
  const list = sources.unavailable
    .map((source) => ({
      source,
      models: source.models.filter(
        (model) => !needle || model.toLowerCase().includes(needle),
      ),
    }))
    .filter(
      ({ source, models }) =>
        !needle ||
        models.length > 0 ||
        source.title.toLowerCase().includes(needle),
    );
  if (list.length === 0) return null;
  const count = list.reduce((sum, item) => sum + item.models.length, 0);
  return (
    <AccordionSection
      id={UNAVAILABLE_ID}
      open={open}
      onToggle={onToggle}
      muted
      flash={list.some(({ source }) => flash.has(source.id))}
      testId='add-agent-unavailable'
      header={
        <>
          <span className='shrink-0 font-medium'>
            {t('agents.add.unavailable.title')}
          </span>
          <span className='hidden min-w-0 truncate text-xs sm:block'>
            {list.map(({ source }) => source.title).join(', ')}
          </span>
          <span className='flex-1' />
          <span className='hidden shrink-0 text-xs sm:inline'>
            {t(
              kind === 'chat'
                ? 'agents.add.unavailable.services'
                : 'agents.add.unavailable.tools',
              { count: list.length },
            )}
            {count > 0
              ? ` · ${t('agents.add.unavailable.models', { count })}`
              : null}
          </span>
          <AgTag tone='amber' dot>
            {t('agents.add.unavailable.needsAction')}
          </AgTag>
        </>
      }
    >
      {list.map(({ source, models }) => (
        <div
          key={source.id}
          className='space-y-2 border-t px-3 py-3 first:border-t-0 sm:pl-9'
          data-testid={`add-agent-unavailable-${source.id}`}
        >
          <div className='flex flex-wrap items-center gap-2'>
            <span className='text-sm font-medium'>{source.title}</span>
            <span className='text-xs text-muted-foreground'>
              {source.subtitle}
            </span>
            <span className='flex-1' />
            <AgTag tone='amber'>{source.reason}</AgTag>
          </div>
          {models.length > 0 ? (
            <p className='text-xs text-muted-foreground'>{models.join(', ')}</p>
          ) : null}
          {source.fix}
        </div>
      ))}
    </AccordionSection>
  );
}

function AddedSection({
  sources,
  agents,
  query,
  open,
  onToggle,
  onEdit,
}: {
  readonly sources: KindSources;
  readonly agents: readonly AgentView[];
  readonly query: string;
  readonly open: boolean;
  readonly onToggle: () => void;
  readonly onEdit: (agent: AgentView) => void;
}): ReactElement | null {
  const { t } = useTranslation();
  const needle = query.trim().toLowerCase();
  const list = sources.added.filter(
    (item) =>
      !needle || `${item.name}\n${item.modelId}`.toLowerCase().includes(needle),
  );
  if (list.length === 0) return null;
  return (
    <AccordionSection
      id={ADDED_ID}
      open={open}
      onToggle={onToggle}
      muted
      testId='add-agent-added'
      header={
        <>
          <span className='shrink-0 font-medium'>
            {t('agents.add.added.title')}
          </span>
          <span className='flex-1' />
          <span className='shrink-0 text-xs'>
            {t('agents.add.added.count', { count: list.length })}
          </span>
        </>
      }
    >
      {list.map((item) => {
        const agent = agents.find((candidate) => candidate.id === item.id);
        return (
          <div
            key={item.id}
            className='flex min-w-0 flex-wrap items-center gap-2 border-t px-3 py-2 text-sm first:border-t-0 sm:pl-9'
            data-testid={`add-agent-added-${item.id}`}
          >
            <AgTag tone={STATE_TONE[item.state]} dot>
              {t(`agents.state.${item.state}`)}
            </AgTag>
            {agent ? (
              <button
                type='button'
                className='min-w-0 truncate text-primary hover:underline'
                onClick={() => onEdit(agent)}
              >
                {item.name}
              </button>
            ) : (
              <span className='min-w-0 truncate'>{item.name}</span>
            )}
            {item.auto ? (
              <AgTag tone='grey'>{t('agents.add.added.auto')}</AgTag>
            ) : null}
            <span className='flex-1' />
            <span className='font-mono text-xs text-muted-foreground'>
              {item.modelId}
            </span>
          </div>
        );
      })}
    </AccordionSection>
  );
}

const CHAT_DEFAULTS = [
  'name',
  'goodAt',
  'effort',
  'audience',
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
  'state',
] as const;

function DefaultsHeader({
  kind,
}: {
  readonly kind: AgentKindName;
}): ReactElement {
  const { t } = useTranslation();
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
  const { t } = useTranslation();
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
