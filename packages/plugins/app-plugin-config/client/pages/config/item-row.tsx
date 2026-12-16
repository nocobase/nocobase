import type {
  ConfigDraft,
  ConfigDraftChange,
  ConfigFieldComponentProps,
} from '@nocobase/app-client/config';
import { Info, Lock, RotateCcw, Undo2 } from 'lucide-react';
import {
  useId,
  type ComponentType,
  type ReactElement,
  type ReactNode,
} from 'react';

import { StatusBadge } from '#components/status-badge';
import { Button } from '#components/ui/button';
import { Collapsible, CollapsibleContent } from '#components/ui/collapsible';
import { Input } from '#components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#components/ui/select';
import { Switch } from '#components/ui/switch';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '#components/ui/tooltip';

import type { ConfigItem } from '../../lib/api.js';
import { CopyCommand } from './copy-command.js';
import type { RestartTarget } from './restart-targets.js';
import {
  baseSourceText,
  cliCommand,
  currentValue,
  formatValue,
  type Labels,
  type Translate,
} from '../../lib/format.js';

/** A change an editor asks for: a value to store, or the stored value to remove. */
export type DraftChange = ConfigDraftChange;

/**
 * A change waiting in the draft, with what its setting was when the draft was made. Neither is ever updated: a
 * typed secret stays a secret, whatever the list says later.
 */
export type Draft = ConfigDraft;

/** Why a draft can no longer be kept as it is. */
export type StaleReason =
  'missing' | 'action' | 'secret' | 'type' | 'permission';

/** A value as an input holds it. */
function inputText(value: unknown): string {
  if (value === undefined || value === null) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean')
    return String(value);
  return JSON.stringify(value);
}

/** An icon button that acts on its own, named by its tooltip. */
export function IconAction({
  label,
  onClick,
  pressed,
  children,
}: {
  readonly label: string;
  readonly onClick: () => void;
  readonly pressed?: boolean;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type='button'
            variant='ghost'
            size='icon-sm'
            aria-label={label}
            {...(pressed !== undefined ? { 'aria-expanded': pressed } : {})}
            onClick={onClick}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

/** One setting: what it is and where its value comes from on the left, its value or editor on the right. */
export function ItemRow({
  item,
  draft,
  stale,
  pending,
  options,
  expanded,
  canEdit,
  lockedReason,
  onToggle,
  onChange,
  onUndo,
  onReset,
  labels,
  fieldComponent,
  t,
}: {
  readonly item: ConfigItem;
  readonly draft: Draft | undefined;
  /** Why the draft can no longer be sent; such a draft is never put into an editor, only undone. */
  readonly stale: StaleReason | undefined;
  /** The restart that would apply this setting, on this or another online instance. */
  readonly pending: RestartTarget | undefined;
  readonly options: readonly string[] | undefined;
  readonly expanded: boolean;
  /** Whether the caller may change settings at all: update permission and an enabled store. */
  readonly canEdit: boolean;
  /** Why nothing is editable when `canEdit` is off and the server still offered `set`. */
  readonly lockedReason: 'noPermission' | 'storeDisabled';
  readonly onToggle: () => void;
  readonly onChange: (draft: DraftChange | undefined) => void;
  readonly onUndo: () => void;
  readonly onReset: () => void;
  readonly labels: Labels;
  /** A registered control that replaces the input. */
  readonly fieldComponent?: ComponentType<ConfigFieldComponentProps>;
  readonly t: Translate;
}): ReactElement {
  const id = useId();
  const title = labels.title(item.path);
  const description = labels.description(item.path);
  // The server's actions say what the store accepts; the caller's permission and the store being on decide too.
  const canSet = canEdit && item.actions.includes('set');
  const canReset = canEdit && item.actions.includes('reset');
  return (
    <Collapsible
      open={expanded}
      data-path={item.path}
      data-pending={pending ? 'true' : undefined}
      className={`grid gap-3 border-b px-3 py-3 last:border-b-0 sm:px-4 md:grid-cols-12 md:gap-6 ${
        draft ? 'bg-primary/5' : ''
      } ${pending ? 'border-l-2 border-l-(--status-warning)' : ''}`}
    >
      <div className='min-w-0 space-y-1 md:col-span-5'>
        <div className='flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1'>
          {title !== item.path && (
            <label htmlFor={id} className='text-sm font-medium'>
              {title}
            </label>
          )}
          <code
            className={`max-w-full rounded bg-muted px-1.5 py-0.5 font-mono text-xs break-all ${
              title === item.path
                ? 'font-semibold text-foreground'
                : 'text-muted-foreground'
            }`}
          >
            {item.path}
          </code>
        </div>
        {description && (
          <p className='text-xs text-muted-foreground'>{description}</p>
        )}
        <div className='flex flex-wrap gap-1'>
          <SourceBadge item={item} t={t} />
          {pending && (
            <StatusBadge tone='warning'>{t('item.pendingRestart')}</StatusBadge>
          )}
          {item.secret && (
            <StatusBadge>
              <Lock aria-hidden />
              {t('item.encrypted')}
            </StatusBadge>
          )}
          {canSet && item.apply !== 'live' && (
            <StatusBadge>
              {item.apply === 'restart-all'
                ? t('item.needsRestartAll')
                : t('item.needsRestart')}
            </StatusBadge>
          )}
          {draft && <StatusBadge tone='info'>{t('item.unsaved')}</StatusBadge>}
        </div>
      </div>
      <div className='min-w-0 space-y-1.5 md:col-span-7'>
        <div className='flex items-start gap-1'>
          <div className='min-w-0 flex-1'>
            {draft && stale ? (
              <StaleDraft id={id} reason={stale} onUndo={onUndo} t={t} />
            ) : canSet ? (
              <Editor
                id={id}
                item={item}
                draft={draft}
                options={options}
                onChange={onChange}
                fieldComponent={fieldComponent}
                t={t}
              />
            ) : (
              <ReadOnlyValue
                id={id}
                item={
                  item.actions.includes('set')
                    ? { ...item, readonlyReason: lockedReason }
                    : item
                }
                t={t}
              />
            )}
          </div>
          <div className='flex shrink-0 items-center'>
            {draft && !stale && (
              <IconAction label={t('item.undo')} onClick={onUndo}>
                <Undo2 aria-hidden />
              </IconAction>
            )}
            {canSet && canReset && draft?.op !== 'unset' && !stale && (
              <IconAction
                label={item.secret ? t('item.clearSecret') : t('item.reset')}
                onClick={onReset}
              >
                <RotateCcw aria-hidden />
              </IconAction>
            )}
            <IconAction
              label={expanded ? t('item.hideDetails') : t('item.details')}
              pressed={expanded}
              onClick={onToggle}
            >
              <Info aria-hidden />
            </IconAction>
          </div>
        </div>
        {draft?.op === 'unset' ? null : (
          <div className='text-xs break-words text-muted-foreground'>
            <SubInfo item={item} pending={pending} t={t} />
          </div>
        )}
      </div>
      <CollapsibleContent className='md:col-span-12'>
        <Provenance item={item} t={t} />
      </CollapsibleContent>
    </Collapsible>
  );
}

function SourceBadge({
  item,
  t,
}: {
  readonly item: ConfigItem;
  readonly t: Translate;
}): ReactElement {
  if (item.source === 'store')
    return <StatusBadge tone='info'>{t('item.source.store')}</StatusBadge>;
  if (item.source === 'env')
    return (
      <StatusBadge tone='warning' className='font-mono'>
        {item.variable ?? t('item.source.env')}
      </StatusBadge>
    );
  if (item.source === 'deployment')
    return <StatusBadge>{item.sourceName ?? 'config.yml'}</StatusBadge>;
  if (item.source === 'runtime')
    return (
      <StatusBadge>{item.variable ?? t('item.source.runtime')}</StatusBadge>
    );
  return <StatusBadge>{t('item.source.defaults')}</StatusBadge>;
}

function readonlyText(item: ConfigItem, t: Translate): string {
  switch (item.readonlyReason) {
    case 'shadowedByEnv':
      return item.shadowedBy || item.variable
        ? t('item.readonly.shadowedByEnvNamed', {
            variable: item.shadowedBy ?? item.variable,
          })
        : t('item.readonly.shadowedByEnv');
    case 'bootstrap':
    case 'locked':
    case 'noPermission':
    case 'storeDisabled':
    case 'notWritable':
    case 'variantKey':
    case 'unknownPath':
      return t(`item.readonly.${item.readonlyReason}`);
    default:
      return t('item.readonly.default');
  }
}

function ReadOnlyValue({
  id,
  item,
  t,
}: {
  readonly id: string;
  readonly item: ConfigItem;
  readonly t: Translate;
}): ReactElement {
  return (
    <div
      id={id}
      className='flex min-h-8 flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg border border-dashed bg-muted/50 px-2.5 py-1.5'
    >
      <span className='min-w-0 font-mono text-xs break-all'>
        {formatValue(item.value, item.secret, t)}
      </span>
      <span className='inline-flex items-center gap-1 text-xs text-muted-foreground'>
        <Lock className='size-3' aria-hidden />
        {readonlyText(item, t)}
      </span>
    </div>
  );
}

/** A draft the list no longer accepts: only why, and a way to undo it. What it holds is never shown. */
function StaleDraft({
  id,
  reason,
  onUndo,
  t,
}: {
  readonly id: string;
  readonly reason: StaleReason;
  readonly onUndo: () => void;
  readonly t: Translate;
}): ReactElement {
  return (
    <div
      id={id}
      role='alert'
      className='flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/40 bg-destructive/5 px-2.5 py-1.5 text-xs'
    >
      <span className='min-w-0 text-destructive'>
        {t('item.stale.title')} {t(`item.stale.${reason}`)}
      </span>
      <Button type='button' variant='outline' size='sm' onClick={onUndo}>
        <Undo2 aria-hidden />
        {t('item.stale.undo')}
      </Button>
    </div>
  );
}

/** A setting only other instances wait for: what it is, what the restart reaches, and that its new value is theirs. */
export function RemoteRow({
  target,
  labels,
  t,
}: {
  readonly target: RestartTarget;
  readonly labels: Labels;
  readonly t: Translate;
}): ReactElement {
  const title = labels.title(target.path);
  return (
    <div
      data-path={target.path}
      className='grid gap-3 border-b border-l-2 border-l-(--status-warning) px-3 py-3 last:border-b-0 sm:px-4 md:grid-cols-12 md:gap-6'
    >
      <div className='min-w-0 space-y-1 md:col-span-5'>
        <div className='flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1'>
          {title !== target.path && (
            <span className='text-sm font-medium'>{title}</span>
          )}
          <code
            className={`max-w-full rounded bg-muted px-1.5 py-0.5 font-mono text-xs break-all ${
              title === target.path
                ? 'font-semibold text-foreground'
                : 'text-muted-foreground'
            }`}
          >
            {target.path}
          </code>
        </div>
        <div className='flex flex-wrap gap-1'>
          <StatusBadge tone='warning'>{t('item.pendingRestart')}</StatusBadge>
          <StatusBadge>
            {target.all ? t('item.needsRestartAll') : t('item.needsRestart')}
          </StatusBadge>
        </div>
      </div>
      <div className='flex min-h-8 items-center gap-1 self-start rounded-lg border border-dashed bg-muted/50 px-2.5 py-1.5 text-xs text-muted-foreground md:col-span-7'>
        <Lock className='size-3 shrink-0' aria-hidden />
        {t('restart.remote')}
      </div>
    </div>
  );
}

function SubInfo({
  item,
  pending,
  t,
}: {
  readonly item: ConfigItem;
  readonly pending: RestartTarget | undefined;
  readonly t: Translate;
}): ReactNode {
  // A waiting setting shows the restart first, whether or not it is editable, then any override as well.
  const restart =
    pending && item.pendingValue !== undefined ? (
      <span className='inline-flex flex-wrap items-center gap-1'>
        <span>{t('item.running')}</span>
        <span className='font-mono line-through'>
          {formatValue(item.value, item.secret, t)}
        </span>
        <span>→ {t('item.afterRestart')}</span>
        <span className='font-mono font-semibold text-foreground'>
          {formatValue(item.pendingValue, item.secret, t)}
        </span>
      </span>
    ) : pending && !pending.local ? (
      <span>{t('restart.remote')}</span>
    ) : null;
  if (item.shadowedBy)
    // The editor starts from the stored value; the value in use is the variable's, so both are named.
    return (
      <span className='flex flex-col gap-0.5'>
        {restart}
        <span>
          {t('item.shadowedRunning', {
            value: formatValue(item.value, item.secret, t),
            variable: item.shadowedBy,
          })}
        </span>
        {item.storeValue !== undefined && (
          <span>
            {t('item.shadowed', {
              value: formatValue(item.storeValue, item.secret, t),
              variable: item.shadowedBy,
            })}
          </span>
        )}
      </span>
    );
  if (restart) return restart;
  if (item.secret) return t('item.secretNote');
  if (item.status === 'customized' && item.baseValue !== undefined)
    return t('item.defaultValue', {
      value: formatValue(item.baseValue, false, t),
      source: baseSourceText(item, t),
    });
  return null;
}

function Editor({
  id,
  item,
  draft,
  options,
  onChange,
  fieldComponent: FieldComponent,
  t,
}: {
  readonly id: string;
  readonly item: ConfigItem;
  readonly draft: Draft | undefined;
  readonly options: readonly string[] | undefined;
  readonly onChange: (draft: DraftChange | undefined) => void;
  readonly fieldComponent: ComponentType<ConfigFieldComponentProps> | undefined;
  readonly t: Translate;
}): ReactElement {
  if (draft?.op === 'unset')
    return (
      <div className='flex min-h-8 items-center rounded-lg border border-primary/30 bg-primary/5 px-2.5 py-1.5 text-sm text-primary'>
        {t('item.willReset', {
          value: item.secret
            ? t('item.empty')
            : formatValue(item.baseValue, false, t),
        })}
      </div>
    );
  const original = currentValue(item);
  const value = draft?.op === 'set' ? draft.value : original;
  // A change back to the value in use is no change.
  const set = (next: unknown) =>
    onChange(
      Object.is(next, original) ? undefined : { op: 'set', value: next },
    );
  if (FieldComponent)
    return (
      <FieldComponent
        path={item.path}
        item={item}
        value={value}
        onChange={(next) => set(next)}
      />
    );
  if (item.type === 'boolean')
    return (
      <label className='flex min-h-8 items-center gap-2 text-sm'>
        <Switch
          id={id}
          checked={value === true}
          onCheckedChange={(checked) => set(checked)}
        />
        {value === true ? t('item.on') : t('item.off')}
      </label>
    );
  if (item.secret)
    return (
      <Input
        id={id}
        type='password'
        autoComplete='new-password'
        className='font-mono'
        placeholder={t('item.secretPlaceholder')}
        value={draft?.op === 'set' ? String(draft.value) : ''}
        // Blank keeps the stored secret; the page never fills in what it is.
        onChange={(event) =>
          onChange(
            event.target.value === ''
              ? undefined
              : { op: 'set', value: event.target.value },
          )
        }
      />
    );
  if (options) {
    const selected = inputText(value);
    // Nothing chosen: say what applies instead, the value without the store when there is one.
    const inherited =
      item.baseValue !== undefined &&
      item.baseValue !== null &&
      item.baseValue !== ''
        ? t('workspace.inherited', {
            value: formatValue(item.baseValue, false, t),
          })
        : t('workspace.notSet');
    return (
      <Select
        value={selected === '' ? null : selected}
        onValueChange={(next) =>
          next === null || next === '' ? onChange(undefined) : set(next)
        }
        items={options.map((option) => ({ value: option, label: option }))}
      >
        <SelectTrigger id={id} className='w-full min-w-0'>
          <SelectValue placeholder={inherited} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option} value={option}>
              {option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }
  if (item.type === 'number')
    return (
      <Input
        id={id}
        type='number'
        inputMode='decimal'
        className='font-mono'
        value={inputText(value)}
        onChange={(event) =>
          set(event.target.value === '' ? null : Number(event.target.value))
        }
      />
    );
  if (item.type === 'array') {
    const text =
      draft?.op === 'set' && draft.text !== undefined
        ? draft.text
        : JSON.stringify(value ?? []);
    const invalid = draft?.op === 'set' && draft.invalid === true;
    return (
      <div className='space-y-1'>
        <Input
          id={id}
          className='font-mono'
          aria-invalid={invalid}
          placeholder={t('item.arrayPlaceholder')}
          value={text}
          onChange={(event) => {
            const next = event.target.value;
            let parsed: unknown;
            try {
              parsed = JSON.parse(next);
            } catch {
              parsed = undefined;
            }
            if (!Array.isArray(parsed))
              onChange({ op: 'set', value: next, text: next, invalid: true });
            else if (JSON.stringify(parsed) === JSON.stringify(original ?? []))
              onChange(undefined);
            else onChange({ op: 'set', value: parsed, text: next });
          }}
        />
        {invalid && (
          <p className='text-xs text-destructive'>{t('item.invalidArray')}</p>
        )}
      </div>
    );
  }
  if (item.type === 'string' || item.type === 'null')
    return (
      <Input
        id={id}
        value={inputText(value)}
        onChange={(event) => set(event.target.value)}
      />
    );
  return <ReadOnlyValue id={id} item={item} t={t} />;
}

function Provenance({
  item,
  t,
}: {
  readonly item: ConfigItem;
  readonly t: Translate;
}): ReactElement {
  const command = cliCommand(item);
  return (
    <div className='rounded-lg border bg-muted/50 p-3 text-xs'>
      <dl className='grid gap-3 sm:grid-cols-2 lg:grid-cols-4'>
        <Fact label={t('item.provenance.path')}>{item.path}</Fact>
        <Fact label={t('item.provenance.apply')}>
          {t(`item.provenance.applyValues.${item.apply}`)}
        </Fact>
        <Fact label={t('item.provenance.base')}>
          {item.baseValue === undefined
            ? t('item.provenance.none')
            : `${formatValue(item.baseValue, item.secret, t)} · ${baseSourceText(item, t)}`}
        </Fact>
        <Fact label={t('item.provenance.variable')}>
          {item.variable ?? item.shadowedBy ?? t('item.provenance.none')}
        </Fact>
      </dl>
      <div className='mt-3 flex items-center gap-2 border-t pt-2'>
        <span className='shrink-0 text-muted-foreground'>
          {t('item.provenance.cli')}:
        </span>
        <code className='min-w-0 flex-1 font-mono break-all'>{command}</code>
        <CopyCommand command={command} t={t} />
      </div>
    </div>
  );
}

function Fact({
  label,
  children,
}: {
  readonly label: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <div className='min-w-0'>
      <dt className='text-muted-foreground'>{label}</dt>
      <dd className='mt-0.5 font-mono break-all'>{children}</dd>
    </div>
  );
}
