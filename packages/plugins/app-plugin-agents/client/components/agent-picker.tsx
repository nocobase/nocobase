/**
 * A copy of the UI Library's `agent-picker` (`ui-library/registry/agents/agent-picker.tsx`), its imports made relative.
 *
 * The one way to pick an agent: a trigger with the agent's avatar (its availability dot on the avatar's corner) and
 * name, and a menu of every enabled agent with what it is good at, its default and "personal runners only" tags, and,
 * for one that cannot answer the viewer now, why (it cannot be picked then). Two appearances: `field` (the default),
 * which looks like a form's select, for forms and settings; and `toolbar`, compact, for a composer. Presentational: pass
 * the agents (`ChatAgent` from
 * `@nocobase/app-plugin-agents/shared/conversations`), the one chosen, and `onSelect`; every word comes from `labels`,
 * English by default. A form that may choose no agent, such as a default setting, adds `noneOption` at the top of the
 * menu. Optional `models` adds offered chat models alongside Runner agents, with search and service groups; the caller
 * owns catalog loading, model selection and filtering online placeholders out of `agents`. `AgentIdentity`
 * (`agent-identity.tsx`, re-exported here) is the avatar, dot and name on their own.
 */
import { useChatTranslation } from '../panel/chat-i18n.js';
import { CheckIcon, ChevronDownIcon, SparklesIcon } from 'lucide-react';
import { useRef, useState, type ReactElement } from 'react';

import type { ChatAgent } from '../../shared/conversations.js';
import { AgentMenuItem, PickerSearch } from './agent-picker-menu.js';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu.js';
import { cn } from 'cn';
import { AgentIdentity, AgentTag } from './agent-identity.js';
import { availabilityText, labelsOf } from './agent-picker-labels.js';

import type { AgentPickerProps } from './agent-picker-types.js';

export type {
  AgentPickerAppearance,
  AgentPickerModels,
  AgentPickerNoneOption,
  AgentPickerProps,
  AgentPickerShown,
} from './agent-picker-types.js';
export {
  AgentIdentity,
  AgentTag,
  AgentTags,
  AvailabilityDot,
  type AgentIdentityProps,
  type AgentTagTone,
  type AvailabilityDotProps,
} from './agent-identity.js';
export type { AgentPickerLabels } from './agent-picker-labels.js';

function format(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? (values[key] ?? match) : match,
  );
}

function defaultName(agent: ChatAgent): string {
  return agent.name;
}

/** The app's select trigger (`components/ui/select.tsx`), so a `field` sits among a form's selects unnoticed. */
const FIELD_TRIGGER =
  'flex h-8 w-full min-w-0 items-center justify-between gap-1.5 rounded-lg border border-input bg-transparent py-2 pr-2 pl-2.5 text-left text-sm whitespace-nowrap transition-colors outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30 dark:hover:bg-input/50 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40';

const TOOLBAR_TRIGGER =
  'flex max-w-44 min-w-0 items-center gap-1.5 rounded-md px-1 py-0.5 text-xs text-muted-foreground hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 @md:max-w-64';

export function AgentPicker({
  agents,
  value,
  onSelect,
  models,
  appearance = 'field',
  shown,
  bound = false,
  showHint,
  agentName = defaultName,
  labels,
  noneOption,
  placeholder,
  id,
  disabled,
  className,
  align = 'start',
  'data-testid': testId = 'agent-picker',
}: AgentPickerProps): ReactElement {
  const words = labelsOf(labels);
  const toolbar = appearance === 'toolbar';
  const [query, setQuery] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);
  const search = models ? query.trim().toLocaleLowerCase() : '';
  const matches = (text: string): boolean =>
    text.toLocaleLowerCase().includes(search);
  const offered = models
    ? agents.filter((agent) =>
        matches(`${agentName(agent) ?? ''} ${agent.description ?? ''}`),
      )
    : agents;
  const modelOptions =
    models?.services.flatMap((service) =>
      service.models
        .filter((model) => model.kind === 'chat')
        .map((model) => ({
          service,
          model,
          name: model.label || model.value,
        })),
    ) ?? [];
  const selectedModel = modelOptions.find(
    ({ service, model }) =>
      service.name === models?.value?.modelService &&
      model.value === models.value.model,
  );
  const offeredModels = modelOptions.filter(({ service, model, name }) =>
    matches(`${name} ${model.value} ${service.title}`),
  );
  const modelGroups =
    models?.services.flatMap((service) => {
      const options = offeredModels.filter(
        (option) => option.service === service,
      );
      return options.length > 0 ? [{ service, options }] : [];
    }) ?? [];
  const modelTrigger = Boolean(models && (models.value || (!value && !shown)));
  const chosen = agents.find((agent) => agent.id === value) ?? null;
  // Nothing chosen and no "no agent" choice: a field shows its placeholder.
  const empty = !toolbar && !shown && value === null && !noneOption;
  // What a field holds besides an agent: no agent, or an agent the list does not hold.
  const fieldName =
    value === null
      ? (noneOption?.label ?? null)
      : !chosen && !toolbar
        ? words.unknown
        : null;
  const shownName = shown ? shown.name : chosen ? agentName(chosen) : null;
  const name = empty
    ? (placeholder ?? words.placeholder)
    : (shownName ?? fieldName ?? words.none);
  const availability = shown ? shown.availability : chosen?.availability;
  // The dot is part of the avatar, so the accessible name says what it means.
  const subject = availability
    ? format(words.withStatus, {
        name,
        status: availabilityText(availability, words),
      })
    : name;
  // A field holding no agent shows the words alone, as a select shows its choice.
  const avatarless = !toolbar && !shown && !chosen;
  const summary = modelTrigger && selectedModel ? models?.summary?.() : null;
  const { t } = useChatTranslation();
  // Agents answering through a model service and those on machines, in two groups once the server says which is which.
  const grouped = !models && offered.some((agent) => agent.kind === 'api');
  const renderAgent = (agent: ChatAgent): ReactElement => (
    <AgentMenuItem
      key={agent.id}
      agent={agent}
      name={agentName(agent)}
      words={words}
      checked={!bound && !models?.value && value === agent.id}
      selectable={agent.availability.online || agent.id === value}
      onSelect={() => onSelect(agent.id)}
    />
  );

  return (
    <DropdownMenu
      modal={!models}
      onOpenChange={(open) => {
        if (!open) setQuery('');
      }}
      onOpenChangeComplete={(open) => {
        // Run after the menu's initial roving focus so typing searches instead of invoking typeahead.
        if (open && models) queueMicrotask(() => searchRef.current?.focus());
      }}
    >
      <DropdownMenuTrigger
        disabled={disabled ?? false}
        render={
          <button
            type='button'
            id={id}
            className={cn(
              toolbar ? TOOLBAR_TRIGGER : FIELD_TRIGGER,
              className,
              toolbar &&
                modelTrigger &&
                'h-auto min-h-7 max-w-full @md:max-w-full',
            )}
            aria-label={
              modelTrigger
                ? selectedModel
                  ? [
                      format(words.modelSwitch, {
                        name: selectedModel.name,
                        service: selectedModel.service.title,
                      }),
                      summary?.label,
                    ]
                      .filter(Boolean)
                      .join('; ')
                  : words.modelPlaceholder
                : format(toolbar ? words.switch : words.field, {
                    name: subject,
                  })
            }
            data-appearance={appearance}
            data-testid={testId}
          />
        }
      >
        {modelTrigger ? (
          <>
            <SparklesIcon
              className='size-3.5 shrink-0 text-muted-foreground'
              aria-hidden='true'
            />
            <span
              data-testid='agent-picker-model-name'
              className={cn(
                toolbar
                  ? 'min-w-0 whitespace-normal [overflow-wrap:anywhere]'
                  : 'min-w-0 truncate',
                toolbar ? 'font-medium text-foreground' : 'flex-1',
                !selectedModel && 'text-muted-foreground',
              )}
            >
              {selectedModel?.name ?? words.modelPlaceholder}
            </span>
            {summary ? (
              <span
                className='shrink-0 whitespace-nowrap text-muted-foreground'
                aria-hidden='true'
                title={summary.label}
                data-testid='agent-picker-model-summary'
              >
                · {summary.text}
              </span>
            ) : null}
          </>
        ) : avatarless ? (
          <span
            className={cn(
              'min-w-0 flex-1 truncate',
              empty && 'text-muted-foreground',
            )}
            title={name}
          >
            {name}
          </span>
        ) : (
          <AgentIdentity
            name={shownName}
            label={name}
            availability={availability ?? null}
            labels={words}
            // The composer's toolbar sits on a card; a field on the page or a dialog.
            ringClassName={toolbar ? 'ring-card' : 'ring-background'}
            {...(toolbar
              ? { nameClassName: 'font-medium text-foreground' }
              : { className: 'flex-1' })}
          />
        )}
        {toolbar && !modelTrigger && shown?.temporary ? (
          <AgentTag tone='amber'>{words.temporary}</AgentTag>
        ) : null}
        <ChevronDownIcon
          className={
            toolbar
              ? 'size-3.5 shrink-0'
              : 'pointer-events-none size-4 shrink-0 text-muted-foreground'
          }
          aria-hidden='true'
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        // Portaled clicks still bubble through React; the composer addon must not steal the search focus.
        onClick={(event) => event.stopPropagation()}
        align={align}
        className={cn(
          models && 'flex flex-col overflow-hidden',
          toolbar
            ? models?.renderSettings
              ? 'w-max min-w-80 max-w-(--available-width)'
              : 'w-72 max-w-(--available-width)'
            : 'w-auto max-w-[min(var(--container-sm),var(--available-width))] min-w-(--anchor-width)',
        )}
      >
        {models ? (
          <>
            <PickerSearch
              ref={searchRef}
              label={words.search}
              value={query}
              onChange={setQuery}
            />
            <DropdownMenuSeparator className='shrink-0' />
          </>
        ) : null}
        <div
          data-slot='agent-picker-options'
          className={
            models
              ? 'min-h-0 max-h-96 overflow-x-hidden overflow-y-auto [&_[data-slot=dropdown-menu-separator]]:mx-0'
              : undefined
          }
        >
          <DropdownMenuGroup>
            {!models || bound ? (
              <DropdownMenuLabel>
                {bound ? words.startWith : words.chooseFor}
              </DropdownMenuLabel>
            ) : null}
            {noneOption ? (
              <DropdownMenuItem onClick={noneOption.onSelect} data-agent=''>
                <span className='min-w-0 flex-1 truncate'>
                  {noneOption.label}
                </span>
                {!bound && value === null && !models?.value ? (
                  <CheckIcon className='size-3.5' aria-hidden='true' />
                ) : null}
              </DropdownMenuItem>
            ) : null}
            {offered.length === 0 && (!models || offeredModels.length === 0) ? (
              <DropdownMenuItem disabled>
                {models ? words.noResults : words.empty}
              </DropdownMenuItem>
            ) : null}
          </DropdownMenuGroup>
          {models && offeredModels.length > 0 ? (
            <DropdownMenuGroup>
              {agents.length > 0 ? (
                <DropdownMenuLabel className='text-foreground'>
                  {words.models}
                </DropdownMenuLabel>
              ) : null}
              {modelGroups.map(({ service, options }) => (
                <DropdownMenuGroup
                  key={service.name}
                  className='not-first:mt-1.5'
                >
                  <DropdownMenuLabel
                    className='truncate font-normal'
                    title={service.title}
                  >
                    {service.title}
                  </DropdownMenuLabel>
                  {options.map(({ model, name: modelName }) => {
                    const ref = {
                      modelService: service.name,
                      model: model.value,
                    };
                    const selected =
                      !bound &&
                      selectedModel?.service.name === service.name &&
                      selectedModel.model.value === model.value;
                    const settings = models.renderSettings?.(ref);
                    return (
                      <div
                        key={JSON.stringify([service.name, model.value])}
                        data-model-option={model.value}
                      >
                        <DropdownMenuItem
                          disabled={models.disabled ?? false}
                          closeOnClick={!settings}
                          onClick={() => models.onSelect(ref)}
                          aria-label={`${modelName} ${service.title}`}
                          data-model-service={service.name}
                          data-model={model.value}
                          className='pl-4'
                        >
                          <span
                            className='min-w-0 flex-1 truncate'
                            title={modelName}
                          >
                            {modelName}
                          </span>
                          <span className='inline-flex size-3.5 shrink-0 items-center justify-center'>
                            {selected ? (
                              <CheckIcon
                                className='size-3.5'
                                aria-hidden='true'
                              />
                            ) : null}
                          </span>
                        </DropdownMenuItem>
                        {selected ? settings : null}
                      </div>
                    );
                  })}
                </DropdownMenuGroup>
              ))}
            </DropdownMenuGroup>
          ) : null}
          {models && offeredModels.length > 0 && offered.length > 0 ? (
            <DropdownMenuSeparator />
          ) : null}
          <DropdownMenuGroup>
            {models && offered.length > 0 ? (
              <DropdownMenuLabel className='text-foreground'>
                {words.runnerAgents}
              </DropdownMenuLabel>
            ) : null}
            {grouped ? null : offered.map((agent) => renderAgent(agent))}
          </DropdownMenuGroup>
          {grouped
            ? (['api', 'machine'] as const).map((kind) => {
                const list = offered.filter(
                  (agent) => (agent.kind ?? 'machine') === kind,
                );
                return list.length > 0 ? (
                  <DropdownMenuGroup key={kind} data-agent-group={kind}>
                    <DropdownMenuLabel className='text-foreground'>
                      {t(`chat.agentGroups.${kind}`)}
                    </DropdownMenuLabel>
                    {list.map((agent) => renderAgent(agent))}
                  </DropdownMenuGroup>
                ) : null;
              })
            : null}
        </div>
        {(showHint ?? toolbar) ? (
          <>
            <DropdownMenuSeparator className='shrink-0' />
            <p className='shrink-0 px-2 py-1 text-xs text-muted-foreground'>
              {bound
                ? words.boundHint
                : models
                  ? agents.length > 0
                    ? words.mixedHint
                    : words.modelHint
                  : words.modeHint}
            </p>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
