/**
 * The composer toolbar's secondary choices: the reasoning effort, a Coding Agent's runtime and a Chat Agent's web
 * search. Where the toolbar has room (the composer's `@md` container width and up) the effort and the runtime are
 * menus of their own beside the agent; narrower, they and the web search fold into one "Conversation options" button
 * whose popover lists them, so the agent's name keeps the room. Choosing another runtime for an existing conversation
 * asks first and then only marks it pending (`PendingRunnerNotice`): the next message switches with its `runnerId`.
 */
import type { ConversationRunner } from '../../shared/conversations.js';
import {
  BrainIcon,
  CheckIcon,
  ChevronDownIcon,
  GlobeIcon,
  ServerIcon,
  SlidersHorizontalIcon,
} from 'lucide-react';
import { useState, type ReactElement, type ReactNode } from 'react';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../components/ui/alert-dialog.js';
import { Button } from '../components/ui/button.js';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu.js';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '../components/ui/popover.js';
import { Switch } from '../components/ui/switch.js';
import { cn } from 'cn';

import { useChatTranslation } from './chat-i18n.js';

/** One level of a reasoning effort choice. */
export interface EffortOption {
  readonly value: string;
  readonly label: string;
  /** Said beside it in the menu, such as that it is the agent's default. */
  readonly hint?: string;
}

export interface ComposerEffortChoice {
  readonly options: readonly EffortOption[];
  /** The option shown as chosen. */
  readonly value: string;
  /** The first option stands for "leave it to the default" and is set apart from the levels. */
  readonly leadingDefault?: boolean;
  /** The person chose a level other than the default. */
  readonly changed: boolean;
  readonly onChange: (value: string) => void;
  readonly disabled: boolean;
}

export interface ComposerRunnerChoice {
  /** The online runtimes offered. */
  readonly runners: readonly ConversationRunner[];
  /** The chosen runtime; null is "Auto" (a new conversation goes by the person's preference). */
  readonly value: string | null;
  /** A new conversation: "Auto" leads the list and choosing applies at once. */
  readonly auto: boolean;
  /** An existing conversation's runtime; choosing another asks first and marks it pending. */
  readonly current?: ConversationRunner | null;
  /** The runtime the next message switches an existing conversation to. */
  readonly pending?: ConversationRunner | null;
  readonly onChange: (runnerId: string | null) => void;
  /** The list is opened: the runtimes offered are read again, as they come and go. */
  readonly onOpen?: () => void;
  readonly disabled: boolean;
}

export interface ComposerSearchChoice {
  readonly enabled: boolean;
  readonly disabled: boolean;
  readonly onToggle: () => void;
}

const TRIGGER =
  'flex h-7 max-w-40 min-w-0 shrink-0 items-center gap-1 rounded-md px-1.5 text-xs text-muted-foreground hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50';

function OnlineDot(): ReactElement {
  return (
    <span
      className='size-1.5 shrink-0 rounded-full bg-emerald-500'
      aria-hidden='true'
    />
  );
}

function useRunnerWords(): {
  readonly trust: (runner: ConversationRunner) => string | undefined;
  readonly name: (runner: ConversationRunner | undefined | null) => string;
} {
  const { t } = useChatTranslation();
  return {
    trust: (runner) =>
      runner.trust === 'team'
        ? t('chat.options.team')
        : runner.trust === 'personal'
          ? t('chat.options.personal')
          : undefined,
    name: (runner) => runner?.name ?? runner?.id ?? '',
  };
}

/**
 * Whether the toolbar shows a runtime menu: an existing conversation's (bound, or with a runtime to bind to), or a new
 * one with a runtime to pick or one already picked.
 */
function runnerMenuShown(runner: ComposerRunnerChoice | undefined): boolean {
  if (!runner) return false;
  return runner.auto
    ? runner.runners.length > 1 || runner.value !== null
    : Boolean(runner.current) || runner.runners.length > 0;
}

/** An existing conversation's runtime menu opens on a list of its runtimes; when unbound, nothing is replaced. */
function runnerMenuOpened(runner: ComposerRunnerChoice, open: boolean): void {
  if (open) runner.onOpen?.();
}

/** The runtimes an existing conversation may switch to, its own first. */
function runnerList(runner: ComposerRunnerChoice): {
  readonly items: readonly ConversationRunner[];
  readonly others: number;
} {
  // The conversation's own runtime as the list offers it (with whose it is), else as the conversation names it.
  const current = runner.current
    ? (runner.runners.find((item) => item.id === runner.current?.id) ??
      runner.current)
    : null;
  const others = runner.runners.filter((item) => item.id !== current?.id);
  return {
    items: current && !runner.auto ? [current, ...others] : runner.runners,
    others: others.length,
  };
}

function EffortMenu({
  effort,
}: {
  readonly effort: ComposerEffortChoice;
}): ReactElement {
  const { t } = useChatTranslation();
  const chosen = effort.options.find((item) => item.value === effort.value);
  const label = chosen?.label ?? effort.value;
  const [first, ...rest] = effort.options;
  const item = (option: EffortOption) => (
    <DropdownMenuRadioItem
      closeOnClick
      key={option.value}
      value={option.value}
      className='gap-3 text-sm'
    >
      <span className='flex-1'>{option.label}</span>
      {option.hint ? (
        <span className='text-xs whitespace-nowrap text-muted-foreground'>
          {option.hint}
        </span>
      ) : null}
    </DropdownMenuRadioItem>
  );
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={effort.disabled}
        render={
          <button
            type='button'
            className={cn(TRIGGER, effort.changed && 'text-foreground')}
            aria-label={t('chat.options.effortValue', { level: label })}
            title={t('chat.options.effortValue', { level: label })}
            data-testid='chat-effort-menu'
          />
        }
      >
        <BrainIcon className='size-3.5 shrink-0' aria-hidden='true' />
        <span className='truncate'>{label}</span>
        <ChevronDownIcon className='size-3 shrink-0' aria-hidden='true' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='start' side='top' className='w-56'>
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t('chat.options.effort')}</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={effort.value}
            onValueChange={(value: string) => {
              if (value !== effort.value) effort.onChange(value);
            }}
          >
            {effort.leadingDefault && first ? (
              <>
                {item(first)}
                <DropdownMenuSeparator />
                {rest.map(item)}
              </>
            ) : (
              effort.options.map(item)
            )}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function RunnerMenu({
  runner,
  onPick,
}: {
  readonly runner: ComposerRunnerChoice;
  readonly onPick: (id: string | null) => void;
}): ReactElement {
  const { t } = useChatTranslation();
  const words = useRunnerWords();
  const { items, others } = runnerList(runner);
  const pending = runner.pending ?? null;
  const shown = runner.auto
    ? runner.value === null
      ? t('chat.options.auto')
      : words.name(runner.runners.find((item) => item.id === runner.value))
    : runner.current
      ? words.name(runner.current)
      : t('chat.options.chooseRunner');
  const label = pending
    ? t('chat.options.pendingShort', { name: words.name(pending) })
    : t('chat.options.runnerValue', { name: shown });
  const selected = pending?.id ?? runner.value ?? '';
  return (
    <DropdownMenu onOpenChange={(open) => runnerMenuOpened(runner, open)}>
      <DropdownMenuTrigger
        disabled={runner.disabled}
        render={
          <button
            type='button'
            className={cn(
              TRIGGER,
              'max-w-48',
              pending &&
                'border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200',
            )}
            aria-label={label}
            title={label}
            data-testid='chat-runner-menu'
            data-pending={pending ? '' : undefined}
          />
        }
      >
        <ServerIcon className='size-3.5 shrink-0' aria-hidden='true' />
        <span className='truncate'>
          {pending ? `→ ${words.name(pending)}` : shown}
        </span>
        {!pending && !runner.auto && runner.current?.status === 'online' ? (
          <OnlineDot />
        ) : null}
        <ChevronDownIcon className='size-3 shrink-0' aria-hidden='true' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='start' side='top' className='w-60'>
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t('chat.options.runner')}</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={selected}
            onValueChange={(value: string) =>
              onPick(value === '' ? null : value)
            }
          >
            {runner.auto ? (
              <>
                <DropdownMenuRadioItem
                  closeOnClick
                  value=''
                  className='gap-3 text-sm'
                >
                  <span className='flex-1'>{t('chat.options.auto')}</span>
                  <span className='text-xs text-muted-foreground'>
                    {t('chat.options.autoHint')}
                  </span>
                </DropdownMenuRadioItem>
                <DropdownMenuSeparator />
              </>
            ) : null}
            {items.map((item) => (
              <DropdownMenuRadioItem
                closeOnClick
                key={item.id}
                value={item.id}
                className='gap-2 text-sm'
                disabled={item.status !== 'online' && item.id !== selected}
              >
                {item.status === 'online' ? (
                  <OnlineDot />
                ) : (
                  <span className='size-1.5 shrink-0 rounded-full border border-muted-foreground' />
                )}
                <span className='min-w-0 flex-1 truncate'>
                  {words.name(item)}
                </span>
                {words.trust(item) ? (
                  <span className='text-xs text-muted-foreground'>
                    {words.trust(item)}
                  </span>
                ) : null}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
          {!runner.auto && others === 0 ? (
            <DropdownMenuItem
              disabled
              className='text-xs text-muted-foreground'
              data-testid='chat-no-other-runner'
            >
              {t('chat.options.noOtherRunner')}
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Section({
  title,
  aside,
  children,
}: {
  readonly title: string;
  readonly aside?: ReactNode;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <section className='flex flex-col gap-1.5 [&+&]:border-t [&+&]:pt-2.5'>
      <header className='flex items-center justify-between gap-2 text-xs font-medium text-muted-foreground'>
        <span>{title}</span>
        {aside}
      </header>
      {children}
    </section>
  );
}

/** The effort as a segmented row, for the narrow popover. */
function EffortSegments({
  effort,
}: {
  readonly effort: ComposerEffortChoice;
}): ReactElement {
  const { t } = useChatTranslation();
  const [first, ...rest] = effort.options;
  const segment = (option: EffortOption, plain = false) => {
    const checked = option.value === effort.value;
    return (
      <button
        key={option.value}
        type='button'
        role='radio'
        aria-checked={checked}
        disabled={effort.disabled}
        title={option.hint ?? option.label}
        onClick={() => {
          if (!checked) effort.onChange(option.value);
        }}
        className={cn(
          'min-h-7 rounded-md px-2 text-xs whitespace-nowrap focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50',
          plain ? 'shrink-0' : 'flex-auto',
          checked
            ? plain
              ? 'bg-accent font-medium text-accent-foreground'
              : 'bg-background font-medium text-foreground shadow-xs'
            : 'text-muted-foreground hover:text-foreground',
        )}
      >
        {option.label}
      </button>
    );
  };
  return (
    <div
      role='radiogroup'
      aria-label={t('chat.options.effort')}
      className='flex items-center gap-1.5'
      data-testid='chat-effort-segments'
    >
      {effort.leadingDefault && first ? (
        <>
          {segment(first, true)}
          <span className='h-4 w-px shrink-0 bg-border' aria-hidden='true' />
        </>
      ) : null}
      <div className='flex min-w-0 flex-1 flex-wrap gap-0.5 rounded-lg bg-muted p-0.5'>
        {(effort.leadingDefault ? rest : effort.options).map((option) =>
          segment(option),
        )}
      </div>
    </div>
  );
}

function RunnerList({
  runner,
  onPick,
}: {
  readonly runner: ComposerRunnerChoice;
  readonly onPick: (id: string | null) => void;
}): ReactElement {
  const { t } = useChatTranslation();
  const words = useRunnerWords();
  const { items, others } = runnerList(runner);
  const selected = runner.pending?.id ?? runner.value;
  // A new conversation with a single runtime has nothing to choose: it only says where it runs.
  const readOnly =
    runner.auto && runner.runners.length < 2 && runner.value === null;
  const row = (
    key: string,
    id: string | null,
    label: ReactNode,
    hint: string | undefined,
    online: boolean,
  ) => {
    const checked = !readOnly && selected === id;
    return (
      <button
        key={key}
        type='button'
        role='radio'
        aria-checked={checked}
        disabled={runner.disabled || readOnly || (!online && !checked)}
        onClick={() => {
          if (!checked) onPick(id);
        }}
        className={cn(
          'flex min-h-8 w-full items-center gap-2 rounded-md px-2 text-left text-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-default',
          checked ? 'bg-accent text-accent-foreground' : 'hover:bg-muted',
          !readOnly && runner.disabled && 'opacity-50',
        )}
      >
        {label}
        {hint ? (
          <span className='shrink-0 text-xs text-muted-foreground'>{hint}</span>
        ) : null}
        {checked ? (
          <CheckIcon className='size-3.5 shrink-0' aria-hidden='true' />
        ) : null}
      </button>
    );
  };
  return (
    <div
      role='radiogroup'
      aria-label={t('chat.options.runner')}
      className='flex flex-col gap-0.5'
      data-testid='chat-runner-list'
    >
      {runner.auto && !readOnly
        ? row(
            'auto',
            null,
            <span className='flex-1'>{t('chat.options.auto')}</span>,
            t('chat.options.autoHint'),
            true,
          )
        : null}
      {items.map((item) =>
        row(
          item.id,
          item.id,
          <>
            {item.status === 'online' ? (
              <OnlineDot />
            ) : (
              <span className='size-1.5 shrink-0 rounded-full border border-muted-foreground' />
            )}
            <span className='min-w-0 flex-1 truncate'>{words.name(item)}</span>
          </>,
          words.trust(item),
          item.status === 'online',
        ),
      )}
      {!runner.auto && others === 0 ? (
        <p
          className='px-2 py-1 text-xs text-muted-foreground'
          data-testid='chat-no-other-runner'
        >
          {t('chat.options.noOtherRunner')}
        </p>
      ) : null}
    </div>
  );
}

function OptionsPopover({
  effort,
  runner,
  search,
  onPick,
}: {
  readonly effort?: ComposerEffortChoice;
  readonly runner?: ComposerRunnerChoice;
  readonly search?: ComposerSearchChoice;
  readonly onPick: (id: string | null) => void;
}): ReactElement {
  const { t } = useChatTranslation();
  const words = useRunnerWords();
  const pending = runner?.pending ?? null;
  const runnerChosen = Boolean(runner?.auto && runner.value !== null);
  const changed = Boolean(search?.enabled || effort?.changed || runnerChosen);
  const effortLabel = effort
    ? (effort.options.find((item) => item.value === effort.value)?.label ??
      effort.value)
    : null;
  const runnerName = pending
    ? `→ ${words.name(pending)}`
    : runner
      ? runner.auto
        ? runner.value === null
          ? runner.runners.length === 1
            ? words.name(runner.runners[0])
            : t('chat.options.auto')
          : words.name(runner.runners.find((item) => item.id === runner.value))
        : runner.current
          ? words.name(runner.current)
          : null
      : null;
  const summary = [
    search?.enabled ? t('chat.webSearch.title') : null,
    effortLabel ? t('chat.options.effortValue', { level: effortLabel }) : null,
    runnerName ? t('chat.options.runnerValue', { name: runnerName }) : null,
  ]
    .filter(Boolean)
    .join(' · ');
  const label = summary
    ? t('chat.options.summary', { summary })
    : t('chat.options.title');
  return (
    <Popover
      onOpenChange={(open) => {
        if (runner) runnerMenuOpened(runner, open);
      }}
    >
      <PopoverTrigger
        render={
          <Button
            type='button'
            size='icon-sm'
            variant={changed || pending ? 'secondary' : 'ghost'}
            className={cn(
              'relative shrink-0 rounded-full @md:hidden',
              pending
                ? 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                : changed
                  ? 'text-primary'
                  : 'text-muted-foreground',
            )}
            aria-label={label}
            title={label}
            data-testid='chat-options-button'
            data-changed={changed || pending ? '' : undefined}
          />
        }
      >
        <SlidersHorizontalIcon aria-hidden='true' />
        {changed || pending ? (
          <span
            className={cn(
              'absolute top-1 right-1 size-1.5 rounded-full',
              pending ? 'bg-amber-500' : 'bg-primary',
            )}
            aria-hidden='true'
          />
        ) : null}
      </PopoverTrigger>
      <PopoverContent
        side='top'
        align='start'
        // A long list of runtimes scrolls within the room above the composer, so its last one stays reachable.
        className='max-h-(--available-height) w-[min(20rem,calc(100vw-2rem))] gap-2.5 overflow-y-auto overscroll-contain'
        data-testid='chat-options'
      >
        {search ? (
          <Section title={t('chat.options.title')}>
            <label className='flex min-h-8 items-center gap-2 text-sm'>
              <GlobeIcon
                className='size-4 shrink-0 text-muted-foreground'
                aria-hidden='true'
              />
              <span className='flex-1'>{t('chat.webSearch.title')}</span>
              <Switch
                checked={search.enabled}
                disabled={search.disabled}
                onCheckedChange={() => search.onToggle()}
                data-testid='chat-options-web-search'
              />
            </label>
          </Section>
        ) : null}
        {effort ? (
          <Section
            title={t('chat.options.effort')}
            aside={
              <span className='font-semibold text-foreground'>
                {effortLabel}
              </span>
            }
          >
            <EffortSegments effort={effort} />
          </Section>
        ) : null}
        {runner ? (
          <Section
            title={t('chat.options.runner')}
            aside={
              <span>
                {t('chat.options.online', {
                  n: runner.runners.filter((item) => item.status === 'online')
                    .length,
                })}
              </span>
            }
          >
            <RunnerList runner={runner} onPick={onPick} />
          </Section>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

/**
 * The effort and runtime menus beside the agent where the toolbar has room, and the "Conversation options" button
 * instead where it has not. Renders nothing when there is nothing to choose.
 */
export function ComposerOptions({
  effort,
  runner,
  search,
}: {
  readonly effort?: ComposerEffortChoice;
  readonly runner?: ComposerRunnerChoice;
  readonly search?: ComposerSearchChoice;
}): ReactElement | null {
  const { t } = useChatTranslation();
  const words = useRunnerWords();
  const [confirming, setConfirming] = useState<ConversationRunner | null>(null);
  const effortShown = effort && effort.options.length > 0 ? effort : undefined;
  const runnerShown =
    runner && (runner.runners.length > 0 || runner.current)
      ? runner
      : undefined;
  const pick = (id: string | null) => {
    if (!runner) return;
    // A new conversation's runtime, or an unbound one's first, replaces nothing: it applies without asking.
    if (
      runner.auto ||
      !runner.current ||
      id === null ||
      id === runner.current.id
    ) {
      runner.onChange(id);
      return;
    }
    if (id === runner.pending?.id) return;
    const target = runner.runners.find((item) => item.id === id);
    if (target) setConfirming(target);
  };
  if (!effortShown && !runnerShown && !search) return null;
  return (
    <>
      <div className='hidden min-w-0 items-center gap-0.5 @md:flex'>
        {effortShown ? <EffortMenu effort={effortShown} /> : null}
        {runnerMenuShown(runnerShown) ? (
          <RunnerMenu runner={runnerShown!} onPick={pick} />
        ) : null}
      </div>
      <OptionsPopover
        {...(effortShown ? { effort: effortShown } : {})}
        {...(runnerShown ? { runner: runnerShown } : {})}
        {...(search ? { search } : {})}
        onPick={pick}
      />
      <AlertDialog
        open={confirming !== null}
        onOpenChange={(open) => {
          if (!open) setConfirming(null);
        }}
      >
        <AlertDialogContent data-testid='chat-runner-switch'>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t('chat.options.switchTitle', {
                name: words.name(confirming),
              })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t('chat.options.switchDescription', {
                name: words.name(confirming),
                current: words.name(runner?.current),
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('chat.options.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (confirming) runner?.onChange(confirming.id);
                setConfirming(null);
              }}
              data-testid='chat-runner-switch-confirm'
            >
              {t('chat.options.switchConfirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

/**
 * Above the composer while the next message will switch the conversation's runtime, with a one-click undo; or, when
 * the runtime chosen is no longer offered, asking for another (`auto`: a new conversation's, undone to "Auto").
 */
export function PendingRunnerNotice({
  runner,
  unavailable = false,
  auto = false,
  onUndo,
}: {
  readonly runner: ConversationRunner;
  readonly unavailable?: boolean;
  readonly auto?: boolean;
  readonly onUndo: () => void;
}): ReactElement {
  const { t } = useChatTranslation();
  const words = useRunnerWords();
  return (
    <div
      role='status'
      className='flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200'
      data-testid='chat-pending-runner'
      data-unavailable={unavailable ? '' : undefined}
    >
      <span className='min-w-0 flex-1'>
        {t(
          unavailable
            ? auto
              ? 'chat.options.runnerUnavailable'
              : 'chat.options.pendingUnavailable'
            : 'chat.options.pending',
          { name: words.name(runner) },
        )}
      </span>
      <button
        type='button'
        className='shrink-0 font-semibold underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
        onClick={onUndo}
        data-testid='chat-pending-runner-undo'
      >
        {t(auto ? 'chat.options.useAuto' : 'chat.options.undo')}
      </button>
    </div>
  );
}
