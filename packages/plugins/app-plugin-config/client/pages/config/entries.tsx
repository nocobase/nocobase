/**
 * Named entries (`mail.providers.<name>`, `drive.disks.<name>`, `jobs.backends.<name>` …): one card per group with a
 * row per entry, and one dialog that adds, edits, replaces, removes or only shows an entry. A group the caller cannot
 * change online, or a protected entry, gets the same card and dialog without the editing actions.
 */
import type {
  ConfigEntryDialogProps,
  ConfigNamedEntriesCardProps,
  ConfigNamedEntryGroupView,
  ConfigVariantFormProps,
} from '@nocobase/app-client/config';
import {
  AlertTriangle,
  ChevronRight,
  Eye,
  KeyRound,
  Lock,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  UnsavedChangesContext,
  useGuardedClose,
  useUnsavedChanges,
  useUnsavedChangesGuard,
} from '@nocobase/app-client';
import {
  Suspense,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type ReactElement,
  type ReactNode,
} from 'react';

import { StatusBadge } from '#components/status-badge';
import { Alert, AlertDescription, AlertTitle } from '#components/ui/alert';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '#components/ui/alert-dialog';
import { Button } from '#components/ui/button';
import {
  Card,
  CardAction,
  CardDescription,
  CardHeader,
  CardTitle,
} from '#components/ui/card';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '#components/ui/collapsible';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#components/ui/dialog';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '#components/ui/field';
import { Input } from '#components/ui/input';
import { RadioGroup, RadioGroupItem } from '#components/ui/radio-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#components/ui/select';
import { Spinner } from '#components/ui/spinner';
import { Switch } from '#components/ui/switch';

import { readFailure, type ConfigApiFailure } from '../../lib/api.js';
import { formatValue } from '../../lib/format.js';
import {
  buildEntryValue,
  defaultSummary,
  formFields,
  initialValues,
  nameError,
  placeErrors,
  storedSecrets,
  type FormField,
  type FormValues,
} from './entry-form.js';
import {
  buildEntries,
  desiredValue,
  entryFieldRegistration,
  entryNames,
  isBootstrapGroup,
  type NamedEntry,
} from './model.js';
import { CopyCommand } from './copy-command.js';
import { useLeaveLock, useUnsavedLeave } from './use-leave-guard.js';
import { groupTitle, lazyComponent, variantTitle } from './labels.js';
import { useConfigShell, type ConfigShell } from './shell.js';

/** Why an entry is shown read-only, or `undefined` when the caller may change it. */
function lockOf(
  shell: ConfigShell,
  group: ConfigNamedEntryGroupView,
  entry: NamedEntry | undefined,
): string | undefined {
  if (entry?.protected) return 'protected';
  if (!group.writable) return group.readonlyReason ?? 'notWritable';
  // A type the group does not offer, such as one a plugin adds by default, has no form to edit it with.
  if (entry && (entry.variant === undefined || !group.variants[entry.variant]))
    return 'unknownVariant';
  if (!shell.canEdit) return shell.lockedReason;
  return undefined;
}

export function NamedEntriesCard({
  group,
  entryNames: only,
  renderActions,
}: ConfigNamedEntriesCardProps): ReactElement {
  const shell = useConfigShell();
  const { t, items, meta } = shell;
  const [dialog, setDialog] = useState<{
    readonly mode: ConfigEntryDialogProps['mode'];
    readonly name?: string;
  }>();
  const all = useMemo(() => buildEntries(group, items), [group, items]);
  const entries = only ? all.filter((entry) => only.includes(entry.name)) : all;
  const groupLock = lockOf(shell, group, undefined);
  const defaultItem = shell.byPath.get(`${group.section}.default`);
  // An unsaved choice of default shows at once, as the select beside the card does.
  const defaultDraft = defaultItem ? shell.drafts[defaultItem.path] : undefined;
  const currentDefault =
    defaultItem &&
    meta.namedEntries.filter((other) => other.section === group.section)
      .length === 1
      ? defaultDraft?.op === 'set'
        ? defaultDraft.value
        : defaultDraft?.op === 'unset'
          ? defaultItem.baseValue
          : (defaultItem.pendingValue ?? defaultItem.value)
      : undefined;
  return (
    <Card
      data-group={group.path}
      aria-label={groupTitle(shell, group)}
      role='region'
      className='gap-0 py-0'
    >
      <CardHeader className='border-b py-3'>
        <CardTitle className='flex flex-wrap items-center gap-1.5 text-sm font-semibold'>
          <h3>{groupTitle(shell, group)}</h3>
          <code className='rounded bg-muted px-1.5 py-0.5 font-mono text-xs font-normal text-muted-foreground'>
            {group.path}.*
          </code>
          <StatusBadge>
            {t('entries.count', { count: entries.length })}
          </StatusBadge>
          {group.apply !== 'live' && (
            <StatusBadge>
              {group.apply === 'restart-all'
                ? t('item.needsRestartAll')
                : t('item.needsRestart')}
            </StatusBadge>
          )}
          {groupLock && (
            <StatusBadge>
              <Lock aria-hidden />
              {groupLock === 'noPermission' || groupLock === 'storeDisabled'
                ? t('entries.readOnly')
                : t('entries.readOnlyFile')}
            </StatusBadge>
          )}
        </CardTitle>
        {!groupLock && (
          <CardDescription className='text-xs'>
            {t('workspace.entriesNote')}
          </CardDescription>
        )}
        {!groupLock && (
          <CardAction>
            {/* Outline, so the page's one primary action stays the restart banner's (one primary per view). */}
            <Button
              type='button'
              size='sm'
              variant='outline'
              onClick={() => setDialog({ mode: 'add' })}
            >
              <Plus aria-hidden />
              {t('entries.add')}
            </Button>
          </CardAction>
        )}
      </CardHeader>
      {entries.length === 0 ? (
        <p className='px-4 py-6 text-center text-sm text-muted-foreground'>
          {groupLock ? t('entries.empty') : t('entries.emptyWritable')}
        </p>
      ) : (
        <ul>
          {entries.map((entry) => (
            <EntryRow
              key={entry.name}
              entry={entry}
              isDefault={currentDefault === entry.name}
              onOpen={(mode) => setDialog({ mode, name: entry.name })}
              {...(renderActions ? { renderActions } : {})}
            />
          ))}
        </ul>
      )}
      <EntryDialog
        group={group}
        mode={dialog?.mode ?? 'view'}
        {...(dialog?.name !== undefined ? { name: dialog.name } : {})}
        open={dialog !== undefined}
        onOpenChange={(open) => !open && setDialog(undefined)}
      />
    </Card>
  );
}

function EntryRow({
  entry,
  isDefault,
  onOpen,
  renderActions,
}: {
  readonly entry: NamedEntry;
  readonly isDefault: boolean;
  readonly onOpen: (mode: ConfigEntryDialogProps['mode']) => void;
  readonly renderActions?: ConfigNamedEntriesCardProps['renderActions'];
}): ReactElement {
  const shell = useConfigShell();
  const { t } = shell;
  const { group } = entry;
  const lock = lockOf(shell, group, entry);
  // A startup group takes only titles and descriptions from registrations, never a summary function.
  const registration =
    entry.variant !== undefined && !isBootstrapGroup(shell.meta, group)
      ? shell.registry.variants.get(group.path, entry.variant)
      : undefined;
  const summary =
    registration?.summarize?.({
      path: entry.path,
      name: entry.name,
      variant: entry.variant,
      values: entry.values,
    }) ??
    defaultSummary(
      entry,
      entry.variant !== undefined ? group.variants[entry.variant] : undefined,
    );
  const Icon = registration?.icon;
  // Only a stored entry can be removed; one in config.yml returns to it, a built-in one stays.
  const removable = !lock && entry.stored && !entry.removing;
  const pending =
    entry.pending || entry.leaves.some((leaf) => shell.pending.has(leaf.path));
  const extra = renderActions?.({
    path: entry.path,
    name: entry.name,
    variant: entry.variant,
    values: entry.values,
    pending,
    removing: entry.removing,
    protected: entry.protected,
  });
  return (
    <li
      data-entry={entry.path}
      className='flex flex-col gap-2 border-b px-4 py-3 last:border-b-0 sm:flex-row sm:items-center sm:justify-between'
    >
      <div className='flex min-w-0 items-start gap-2.5'>
        {Icon && (
          <span
            aria-hidden
            className='flex size-8 shrink-0 items-center justify-center rounded-md border bg-card'
          >
            <Icon className='size-4' />
          </span>
        )}
        <div className='min-w-0 space-y-1'>
          <div className='flex min-w-0 flex-wrap items-center gap-1.5'>
            <span
              className={`font-mono text-sm font-semibold ${entry.removing ? 'text-muted-foreground line-through' : ''}`}
            >
              {entry.name}
            </span>
            <StatusBadge>
              {variantTitle(shell, group, entry.variant)}
            </StatusBadge>
            {isDefault && (
              <StatusBadge tone='info'>
                {t('entries.currentDefault')}
              </StatusBadge>
            )}
            {entry.protected ? (
              <StatusBadge>
                <Lock aria-hidden />
                {t('entries.protected')}
              </StatusBadge>
            ) : entry.stored ? (
              <StatusBadge tone='info'>{t('item.source.store')}</StatusBadge>
            ) : entry.baseSourceName ? (
              <StatusBadge>{entry.baseSourceName}</StatusBadge>
            ) : (
              <StatusBadge>{t('item.source.defaults')}</StatusBadge>
            )}
            {entry.removing ? (
              <StatusBadge tone='warning'>{t('entries.removing')}</StatusBadge>
            ) : (
              pending && (
                <StatusBadge tone='warning'>
                  {t('item.pendingRestart')}
                </StatusBadge>
              )
            )}
          </div>
          {summary && (
            <p className='font-mono text-xs break-all text-muted-foreground'>
              {summary}
            </p>
          )}
        </div>
      </div>
      <div className='flex shrink-0 flex-wrap items-center gap-1.5 self-end sm:self-auto'>
        {extra}
        {lock || entry.removing ? (
          <Button
            type='button'
            size='sm'
            variant='outline'
            onClick={() => onOpen('view')}
          >
            <Eye aria-hidden />
            {t('entries.view')}
          </Button>
        ) : (
          <Button
            type='button'
            size='sm'
            variant='outline'
            onClick={() => onOpen('edit')}
          >
            <Pencil aria-hidden />
            {t('entries.edit')}
          </Button>
        )}
        {removable && (
          <Button
            type='button'
            size='sm'
            variant={entry.hasBase ? 'outline' : 'destructive'}
            onClick={() => onOpen('remove')}
          >
            {entry.hasBase ? <RotateCcw aria-hidden /> : <Trash2 aria-hidden />}
            {entry.hasBase ? t('entries.restore') : t('entries.remove')}
          </Button>
        )}
      </div>
    </li>
  );
}

/** Adds, edits, removes or shows one entry; edits and removals are checked with a dry run before they are written. */
export function EntryDialog({
  group,
  name,
  mode,
  open,
  onOpenChange,
}: ConfigEntryDialogProps): ReactElement {
  const shell = useConfigShell();
  const entry = useMemo(
    () =>
      name === undefined
        ? undefined
        : buildEntries(group, shell.items).find(
            (candidate) => candidate.name === name,
          ),
    [group, name, shell.items],
  );
  const lock = lockOf(shell, group, entry);
  // From the dry run until the write is stored the dialog stays open and the page stays put, so what is checked is
  // what is written and what the server reports is not lost.
  const [saving, setSaving] = useState(false);
  // Closing a form with unsaved input asks first, by Escape, the backdrop, × and Cancel alike.
  const guard = useUnsavedChangesGuard();
  // While the dialog asks its own question, a Back waits for that answer instead of stacking a second question.
  useLeaveLock(saving || guard.asking);
  const close = useGuardedClose(guard, () => onOpenChange(false));
  const changeOpen = (next: boolean) => {
    if (next) onOpenChange(true);
    else if (!saving) close();
  };
  // A dialog asked to change what the caller cannot change shows it instead.
  const effective =
    mode === 'add' || mode === 'edit' || mode === 'remove'
      ? lock || (mode !== 'add' && !entry)
        ? 'view'
        : mode
      : 'view';
  if (effective === 'remove')
    return (
      <AlertDialog open={open} onOpenChange={changeOpen}>
        {open && (
          <AlertDialogContent className='sm:max-w-md'>
            <EntryRemove
              entry={entry!}
              onSaving={setSaving}
              onClose={() => onOpenChange(false)}
            />
          </AlertDialogContent>
        )}
      </AlertDialog>
    );
  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      {open && (
        <DialogContent
          showCloseButton={!saving}
          className='max-h-[90dvh] overflow-y-auto sm:max-w-2xl'
        >
          {effective === 'view' ? (
            <EntryView
              group={group}
              entry={entry}
              name={name}
              lock={lock}
              onClose={() => onOpenChange(false)}
            />
          ) : (
            <UnsavedChangesContext.Provider value={guard.scope}>
              <EntryForm
                group={group}
                entry={effective === 'edit' ? entry : undefined}
                onSaving={setSaving}
                onClose={close}
                onDone={() => onOpenChange(false)}
              />
            </UnsavedChangesContext.Provider>
          )}
        </DialogContent>
      )}
      <AlertDialog
        open={guard.asking}
        onOpenChange={(next) => !next && guard.answer(false)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {shell.t('workspace.leaveTitle')}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {shell.t('workspace.entryDiscard')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button
              type='button'
              variant='outline'
              onClick={() => guard.answer(false)}
            >
              {shell.t('workspace.stay')}
            </Button>
            <Button
              type='button'
              variant='destructive'
              onClick={() => guard.answer(true)}
            >
              {shell.t('draft.discard')}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}

function EntryView({
  group,
  entry,
  name,
  lock,
  onClose,
}: {
  readonly group: ConfigNamedEntryGroupView;
  readonly entry: NamedEntry | undefined;
  readonly name: string | undefined;
  readonly lock: string | undefined;
  readonly onClose: () => void;
}): ReactElement {
  const shell = useConfigShell();
  const { t } = shell;
  const path = entry?.path ?? `${group.path}.${name ?? ''}`;
  return (
    <>
      <DialogHeader>
        <DialogTitle className='flex flex-wrap items-center gap-2'>
          {groupTitle(shell, group)} · {name}
          {lock && (
            <StatusBadge>
              <Lock aria-hidden />
              {t('entries.readOnly')}
            </StatusBadge>
          )}
        </DialogTitle>
        <DialogDescription className='font-mono text-xs break-all'>
          {path}
        </DialogDescription>
      </DialogHeader>
      {lock && (
        <Alert>
          <Lock aria-hidden />
          <AlertTitle>{t(`entries.locks.${lockKey(lock)}.title`)}</AlertTitle>
          <AlertDescription>
            {t(`entries.locks.${lockKey(lock)}.description`)}
          </AlertDescription>
        </Alert>
      )}
      {entry?.removing && (
        <Alert>
          <AlertTriangle aria-hidden className='text-(--status-warning)' />
          <AlertDescription>{t('entries.removingNote')}</AlertDescription>
        </Alert>
      )}
      {entry ? (
        <dl className='divide-y rounded-lg border text-sm'>
          {entry.leaves
            .flatMap((leaf) => {
              // An entry being removed shows what runs until the restart; any other entry what it will be after it.
              const value = entry.removing ? leaf.value : desiredValue(leaf);
              return value === undefined ? [] : [{ leaf, value }];
            })
            .map(({ leaf, value }) => (
              <div
                key={leaf.path}
                className='grid gap-1 px-3 py-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-3'
              >
                <dt className='font-mono text-xs break-all text-muted-foreground'>
                  {leaf.path.slice(entry.path.length + 1) || entry.name}
                </dt>
                <dd className='font-mono text-xs break-all'>
                  {formatValue(value, leaf.secret, t)}
                </dd>
              </div>
            ))}
        </dl>
      ) : (
        <p className='text-sm text-muted-foreground'>{t('entries.missing')}</p>
      )}
      <div className='space-y-1'>
        <p className='text-xs font-medium'>{t('item.provenance.cli')}</p>
        <div className='flex items-center gap-2 rounded-lg bg-muted py-1 pr-1 pl-3'>
          <code className='min-w-0 flex-1 font-mono text-xs break-all'>
            {`nocobase config get ${path} --explain`}
          </code>
          <CopyCommand
            command={`nocobase config get ${path} --explain`}
            t={t}
          />
        </div>
      </div>
      <DialogFooter>
        <Button type='button' variant='outline' onClick={onClose}>
          {t('common.close')}
        </Button>
      </DialogFooter>
    </>
  );
}

const LOCKS = new Set([
  'protected',
  'unknownVariant',
  'notWritable',
  'bootstrap',
  'locked',
  'noPermission',
  'storeDisabled',
]);
const lockKey = (lock: string) => (LOCKS.has(lock) ? lock : 'notWritable');

/**
 * Sends `changes` as a dry run, then for real. From the dry run until the write is stored the dialog cannot close
 * (`onSaving`). Every answer belongs to the submit that sent it: one from an earlier submit, or one arriving after the
 * form is gone, changes neither the lock nor the form and writes nothing.
 */
function useEntryCommit(
  onDone: () => void,
  onSaving: (saving: boolean) => void,
) {
  const shell = useConfigShell();
  const [busy, setBusy] = useState<'checking' | 'saving'>();
  const [failure, setFailure] = useState<ConfigApiFailure>();
  const savingRef = useRef(onSaving);
  useLayoutEffect(() => {
    savingRef.current = onSaving;
  });
  // Each submit is a round; unmounting ends the current one. `holder` is the round holding the lock, if any.
  const round = useRef(0);
  const holder = useRef<number | undefined>(undefined);
  const release = (mine: number) => {
    if (holder.current !== mine) return;
    holder.current = undefined;
    savingRef.current(false);
  };
  useEffect(
    () => () => {
      const held = holder.current;
      round.current++;
      if (held !== undefined) {
        holder.current = undefined;
        savingRef.current(false);
      }
    },
    [],
  );
  const submit = async (
    changes: Parameters<ConfigShell['onCommit']>[0],
  ): Promise<void> => {
    const mine = ++round.current;
    const current = () => mine === round.current;
    holder.current = mine;
    onSaving(true);
    setFailure(undefined);
    setBusy('checking');
    try {
      await shell.onCommit(changes, { dryRun: true });
      if (!current()) return;
      setBusy('saving');
      await shell.onCommit(changes);
      if (!current()) return;
      release(mine);
      onDone();
    } catch (error) {
      if (!current()) return;
      release(mine);
      setFailure(readFailure(error));
    } finally {
      if (current()) setBusy(undefined);
    }
  };
  /** Forget the last failure, as when the form changes so much that it no longer applies. */
  const clear = () => setFailure(undefined);
  return { busy, failure, submit, clear };
}

function FailureNote({
  failure,
  other,
}: {
  readonly failure: ConfigApiFailure | undefined;
  readonly other: readonly string[];
}): ReactNode {
  const { t } = useConfigShell();
  if (!failure) return null;
  const conflict = failure.reason === 'CONFIG_REVISION_CONFLICT';
  return (
    <Alert variant='destructive' role='alert'>
      <AlertTriangle aria-hidden />
      <AlertTitle>
        {conflict
          ? t('entries.conflict')
          : failure.paths.length
            ? t('save.invalid')
            : t('save.failed')}
      </AlertTitle>
      {(other.length > 0 || failure.hint) && (
        <AlertDescription>
          {other.length > 0 && (
            <ul className='list-disc pl-4'>
              {other.map((message) => (
                <li key={message}>{message}</li>
              ))}
            </ul>
          )}
          {failure.hint && <p>{failure.hint}</p>}
        </AlertDescription>
      )}
    </Alert>
  );
}

function EntryRemove({
  entry,
  onSaving,
  onClose,
}: {
  readonly entry: NamedEntry;
  readonly onSaving: (saving: boolean) => void;
  readonly onClose: () => void;
}): ReactElement {
  const shell = useConfigShell();
  const { t } = shell;
  const { busy, failure, submit } = useEntryCommit(onClose, onSaving);
  const errors = placeErrors(entry.path, failure?.paths ?? [], []);
  const restore = entry.hasBase;
  return (
    <>
      <AlertDialogHeader>
        <AlertDialogTitle>
          {restore
            ? t('entries.restoreTitle', { name: entry.name })
            : t('entries.removeTitle', { name: entry.name })}
        </AlertDialogTitle>
        <AlertDialogDescription>
          {restore
            ? t('entries.restoreNote', {
                source: entry.baseSourceName ?? t('item.builtIn'),
              })
            : t('entries.removeNote')}
        </AlertDialogDescription>
        <p className='font-mono text-xs break-all text-muted-foreground'>
          {entry.path}
        </p>
      </AlertDialogHeader>
      <FailureNote failure={failure} other={errors.other} />
      <AlertDialogFooter>
        <Button
          type='button'
          variant='outline'
          disabled={busy !== undefined}
          onClick={onClose}
        >
          {t('restart.cancel')}
        </Button>
        <Button
          type='button'
          variant={restore ? 'default' : 'destructive'}
          disabled={busy !== undefined}
          onClick={() => void submit([{ op: 'unset', path: entry.path }])}
        >
          {busy ? (
            <Spinner />
          ) : restore ? (
            <RotateCcw aria-hidden />
          ) : (
            <Trash2 aria-hidden />
          )}
          {busy === 'checking'
            ? t('draft.checking')
            : busy === 'saving'
              ? t('save.saving')
              : restore
                ? t('entries.restore')
                : t('entries.remove')}
        </Button>
      </AlertDialogFooter>
    </>
  );
}

function EntryForm({
  group,
  entry,
  onSaving,
  onClose,
  onDone,
}: {
  readonly group: ConfigNamedEntryGroupView;
  readonly entry: NamedEntry | undefined;
  readonly onSaving: (saving: boolean) => void;
  /** Cancel, asking first when the form holds input. */
  readonly onClose: () => void;
  /** Closes without asking, once the entry is saved. */
  readonly onDone: () => void;
}): ReactElement {
  const shell = useConfigShell();
  const { t, meta } = shell;
  const variants = Object.keys(group.variants);
  const startVariant =
    entry?.variant !== undefined && group.variants[entry.variant]
      ? entry.variant
      : (variants[0] ?? '');
  const [variant, setVariant] = useState(startVariant);
  const [name, setName] = useState(entry?.name ?? '');
  const [touched, setTouched] = useState(false);
  const fields = useMemo(
    () => formFields(group.variants[variant]),
    [group, variant],
  );
  const [values, setValues] = useState<FormValues>(() =>
    initialValues(fields, entry, variant),
  );
  const [showAdvanced, setShowAdvanced] = useState(false);
  const entryPath = `${group.path}.${entry?.name ?? name}`;
  // What the form held when it opened, so closing asks only once something was typed or chosen.
  // oxlint-disable-next-line react/hook-use-state -- Keep the values this form opened with.
  const [opened] = useState(() => JSON.stringify(values));
  const dirty =
    name !== (entry?.name ?? '') ||
    variant !== startVariant ||
    JSON.stringify(values) !== opened;
  const markSaved = useUnsavedChanges(dirty);
  // Leaving the page while the form holds input asks too, by a link, Back or reloading.
  useUnsavedLeave(dirty);
  const {
    busy,
    failure,
    submit,
    clear: clearFailure,
  } = useEntryCommit(() => {
    markSaved();
    onDone();
  }, onSaving);
  // A startup group's entries are never edited; it takes no form from registrations either.
  const registration = isBootstrapGroup(shell.meta, group)
    ? undefined
    : shell.registry.variants.get(group.path, variant);
  const Custom = registration?.component
    ? registration.component
    : registration?.lazy
      ? lazyComponent(registration.lazy)
      : undefined;
  // A custom form receives every error inside the entry by its path; the summary keeps what no input shows.
  const errors = placeErrors(
    entryPath,
    failure?.paths ?? [],
    Custom ? undefined : fields,
  );
  const sealed = meta.status.store.sealed;
  const existing = useMemo(
    () => buildEntries(group, shell.items).map((candidate) => candidate.name),
    [group, shell.items],
  );
  const naming = entry ? undefined : nameError(group, name, existing);
  const built = buildEntryValue({
    group,
    variant,
    fields,
    values,
    entry,
    sealed,
  });
  const kept = storedSecrets(entry, variant);
  const hasErrors =
    Object.keys(built.errors).length > 0 || naming !== undefined;
  // Another type has other fields: the last check's failure and the marks on fields not yet filled start over.
  // While the entry is checked or written nothing in the form changes: Base UI's radios and switches are spans, which
  // the surrounding fieldset does not disable, so each control and change is locked explicitly.
  const locked = busy !== undefined;
  const switchVariant = (next: string) => {
    if (locked) return;
    setVariant(next);
    setValues(initialValues(formFields(group.variants[next]), entry, next));
    setTouched(false);
    clearFailure();
  };
  const save = () => {
    setTouched(true);
    if (hasErrors) return;
    void submit([{ op: 'set', path: entryPath, value: built.value }]);
  };
  const fieldError = (path: string): string | undefined => {
    const own = built.errors[path];
    if (own === 'sealed') return t('entries.errors.sealed');
    if (touched && own) return t(`entries.errors.${own}`);
    return errors.fields[path];
  };
  const customErrors: Record<string, string> = { ...errors.fields };
  for (const path of Object.keys(built.errors)) {
    const message = fieldError(path);
    if (message !== undefined) customErrors[path] = message;
  }
  const basic = fields.filter((field) => !field.advanced);
  const advanced = fields.filter((field) => field.advanced);
  const renderField = (field: FormField) => (
    <EntryField
      key={field.path}
      group={group}
      variant={variant}
      field={field}
      entryPath={entryPath}
      name={entry?.name ?? name}
      shadowedBy={entry?.shadowed[field.path]}
      value={values[field.path]}
      keepsSecret={kept.has(field.path)}
      error={fieldError(field.path)}
      disabled={locked}
      onChange={(next) => {
        if (locked) return;
        setValues((previous) => ({ ...previous, [field.path]: next }));
      }}
    />
  );
  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {entry
            ? t('entries.editTitle', { name: entry.name })
            : t('entries.addTitle', { group: groupTitle(shell, group) })}
        </DialogTitle>
        <DialogDescription>
          {t('entries.writesTo', { path: `${group.path}.<name>` })}
        </DialogDescription>
      </DialogHeader>
      {!sealed && group.variants[variant]?.hasSecret && (
        <Alert role='alert'>
          <KeyRound aria-hidden className='text-(--status-warning)' />
          <AlertTitle>{t('entries.sealed.title')}</AlertTitle>
          <AlertDescription>{t('entries.sealed.description')}</AlertDescription>
        </Alert>
      )}
      <fieldset
        disabled={busy !== undefined}
        className='min-w-0 space-y-4 disabled:opacity-70'
      >
        {entry ? null : (
          <NameInput
            value={name}
            error={touched || name ? naming : undefined}
            onChange={setName}
          />
        )}
        {variants.length > 1 || !entry ? (
          <FieldSet className='gap-2'>
            <FieldLegend variant='label' className='mb-0'>
              {t('entries.variant')}{' '}
              <code className='rounded bg-muted px-1 font-mono text-xs font-normal text-muted-foreground'>
                {group.discriminator}
              </code>
            </FieldLegend>
            {/* ui-component-exception: the entry dialog asks before discarding input through useUnsavedChangesGuard and useGuardedClose from @nocobase/app-client and checks with a dry run; FeedbackForm is a template component a plugin cannot import. */}
            <RadioGroup
              value={variant}
              disabled={locked}
              onValueChange={(next) =>
                typeof next === 'string' &&
                next !== variant &&
                switchVariant(next)
              }
              className='grid gap-2 sm:grid-cols-3'
            >
              {variants.map((option) => {
                const registered = shell.registry.variants.get(
                  group.path,
                  option,
                );
                const description = shell.text(registered?.description);
                return (
                  <FieldLabel
                    key={option}
                    data-variant-option={option}
                    className='w-full cursor-pointer items-start rounded-lg border px-3 py-2 has-data-checked:border-primary has-data-checked:bg-primary/5'
                  >
                    <RadioGroupItem value={option} className='mt-0.5' />
                    <span className='min-w-0'>
                      <span className='block text-sm font-medium'>
                        {variantTitle(shell, group, option)}
                      </span>
                      <span
                        className={`block text-xs font-normal text-muted-foreground ${description ? '' : 'font-mono'}`}
                      >
                        {description ?? option}
                      </span>
                    </span>
                  </FieldLabel>
                );
              })}
            </RadioGroup>
            {entry && variant !== entry.variant && (
              <FieldDescription className='text-xs text-(--status-warning)'>
                {t('entries.replaceNote')}
              </FieldDescription>
            )}
          </FieldSet>
        ) : null}
        {registration?.hint && (
          <p className='rounded-lg border bg-muted/50 px-3 py-2 text-xs text-muted-foreground'>
            {shell.text(registration.hint)}
          </p>
        )}
        {Custom ? (
          <Suspense
            fallback={
              <div className='flex items-center gap-2 text-sm text-muted-foreground'>
                <Spinner />
                {t('common.loading')}
              </div>
            }
          >
            <CustomVariantForm
              Component={Custom}
              group={group}
              variant={variant}
              mode={entry ? 'edit' : 'add'}
              values={values}
              onChange={setValues}
              errors={customErrors}
              keepsSecret={[...kept]}
              shadowed={entry?.shadowed ?? {}}
              sealed={sealed}
            />
          </Suspense>
        ) : (
          <div className='grid gap-3 sm:grid-cols-2'>
            {basic.map(renderField)}
          </div>
        )}
        {!Custom && advanced.length > 0 && (
          <Collapsible
            open={
              showAdvanced || advanced.some((field) => fieldError(field.path))
            }
            onOpenChange={setShowAdvanced}
            className='rounded-lg border'
          >
            <CollapsibleTrigger
              render={
                <Button
                  type='button'
                  variant='ghost'
                  className='group/advanced w-full justify-between rounded-lg px-3'
                />
              }
            >
              {t('entries.advanced', { count: advanced.length })}
              <ChevronRight
                aria-hidden
                className='transition-transform group-data-panel-open/advanced:rotate-90'
              />
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className='grid gap-3 border-t p-3 sm:grid-cols-2'>
                {advanced.map(renderField)}
              </div>
            </CollapsibleContent>
          </Collapsible>
        )}
      </fieldset>
      <FailureNote failure={failure} other={errors.other} />
      <DialogFooter className='sm:items-center sm:justify-between'>
        <p className='text-xs text-muted-foreground'>
          {t('entries.dryRunNote', { revision: meta.revision.store })}
        </p>
        <div className='flex flex-col-reverse gap-2 sm:flex-row'>
          <Button
            type='button'
            variant='outline'
            disabled={busy !== undefined}
            onClick={onClose}
          >
            {t('restart.cancel')}
          </Button>
          <Button
            type='button'
            disabled={
              busy !== undefined ||
              (!sealed && built.newSecrets.length > 0) ||
              (touched && hasErrors)
            }
            onClick={save}
          >
            {busy && <Spinner />}
            {busy === 'checking'
              ? t('draft.checking')
              : busy === 'saving'
                ? t('save.saving')
                : t('entries.save')}
          </Button>
        </div>
      </DialogFooter>
    </>
  );
}

function CustomVariantForm({
  Component,
  ...props
}: ConfigVariantFormProps & {
  readonly Component: ComponentType<ConfigVariantFormProps>;
}): ReactElement {
  return <Component {...props} />;
}

function NameInput({
  value,
  error,
  onChange,
}: {
  readonly value: string;
  readonly error: string | undefined;
  readonly onChange: (value: string) => void;
}): ReactElement {
  const { t } = useConfigShell();
  const id = useId();
  return (
    <Field data-invalid={error !== undefined || undefined} className='gap-1.5'>
      <FieldLabel htmlFor={id}>
        {t('entries.name')} <span className='text-destructive'>*</span>
      </FieldLabel>
      <Input
        id={id}
        className='font-mono'
        autoComplete='off'
        aria-invalid={error !== undefined}
        value={value}
        onChange={(event) => onChange(event.target.value.trim())}
      />
      {error ? (
        <FieldError>{t(`entries.nameErrors.${error}`)}</FieldError>
      ) : (
        <FieldDescription className='text-xs'>
          {t('entries.nameHint')}
        </FieldDescription>
      )}
    </Field>
  );
}

function EntryField({
  group,
  variant,
  field,
  entryPath,
  name,
  shadowedBy,
  value,
  keepsSecret,
  error,
  disabled,
  onChange,
}: {
  readonly group: ConfigNamedEntryGroupView;
  readonly variant: string;
  readonly field: FormField;
  readonly entryPath: string;
  readonly name: string;
  /** The environment variable that hides this field's value. */
  readonly shadowedBy: string | undefined;
  readonly value: unknown;
  readonly keepsSecret: boolean;
  readonly error: string | undefined;
  /** The entry is being checked or written. */
  readonly disabled: boolean;
  readonly onChange: (value: unknown) => void;
}): ReactElement {
  const shell = useConfigShell();
  const { t } = shell;
  const id = useId();
  const registration = entryFieldRegistration(
    shell.registry,
    group,
    variant,
    name,
    field.path,
    isBootstrapGroup(shell.meta, group),
  );
  const title = shell.text(registration?.title) ?? field.path;
  const description = shell.text(registration?.description);
  const placeholder = shell.text(registration?.placeholder);
  const text = typeof value === 'string' ? value : '';
  const referenced = field.references
    ? shell.meta.namedEntries.find(
        (candidate) => candidate.path === field.references,
      )
    : undefined;
  const references = field.references
    ? entryNames(referenced, shell.items)
    : undefined;
  const options =
    references ??
    (field.enum?.every((option): option is string => typeof option === 'string')
      ? field.enum
      : registration?.options);
  const wide = field.map || field.type === 'array' || field.type === 'object';
  let control: ReactNode;
  const Custom = registration?.component;
  if (Custom)
    control = (
      <Custom
        path={`${entryPath}.${field.path}`}
        field={field}
        value={value}
        onChange={onChange}
      />
    );
  else if (field.type === 'boolean')
    control = (
      <label className='flex h-8 items-center gap-2 text-sm font-normal'>
        <Switch
          id={id}
          checked={value === true}
          disabled={disabled}
          onCheckedChange={(checked) => onChange(checked)}
        />
        {value === true ? t('item.on') : t('item.off')}
      </label>
    );
  else if (field.secret)
    control = (
      <Input
        id={id}
        type='password'
        autoComplete='new-password'
        className='font-mono'
        aria-invalid={error !== undefined}
        placeholder={
          keepsSecret ? t('entries.secretKeep') : (placeholder ?? '')
        }
        value={text}
        onChange={(event) => onChange(event.target.value)}
      />
    );
  else if (options) {
    const offered = [...new Set([...options, ...(text ? [text] : [])])];
    const fallback =
      typeof field.default === 'string' && field.default !== ''
        ? t('workspace.inherited', { value: field.default })
        : t('workspace.notSet');
    control = (
      <Select
        value={text === '' ? null : text}
        disabled={disabled}
        onValueChange={(next) => onChange(next ?? '')}
        items={[
          { value: null, label: fallback },
          ...offered.map((option) => ({ value: option, label: option })),
        ]}
      >
        <SelectTrigger
          id={id}
          className='w-full min-w-0'
          aria-invalid={error !== undefined}
        >
          <SelectValue placeholder={fallback} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={null}>{fallback}</SelectItem>
          {offered.map((option) => (
            <SelectItem key={option} value={option}>
              {option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  } else
    control = (
      <Input
        id={id}
        type={field.type === 'number' ? 'number' : 'text'}
        className={wide || field.type === 'number' ? 'font-mono' : ''}
        aria-invalid={error !== undefined}
        placeholder={
          placeholder ??
          (field.map
            ? t('entries.mapPlaceholder')
            : field.type === 'array'
              ? t('item.arrayPlaceholder')
              : typeof field.default === 'string' ||
                  typeof field.default === 'number'
                ? String(field.default)
                : '')
        }
        value={text}
        onChange={(event) => onChange(event.target.value)}
      />
    );
  return (
    <Field
      data-field={field.path}
      data-invalid={error !== undefined || undefined}
      className={`min-w-0 gap-1.5 ${wide ? 'sm:col-span-2' : ''}`}
    >
      <div className='flex flex-wrap items-center gap-1.5'>
        <FieldLabel htmlFor={id}>
          {title}
          {field.required && <span className='text-destructive'> *</span>}
        </FieldLabel>
        {title !== field.path && (
          <code className='font-mono text-xs text-muted-foreground'>
            {field.path}
          </code>
        )}
        {field.secret && (
          <StatusBadge>
            <Lock aria-hidden />
            {t('item.encrypted')}
          </StatusBadge>
        )}
      </div>
      {control}
      {shadowedBy && (
        <FieldDescription className='text-xs text-(--status-warning)'>
          {t('entries.shadowed', { variable: shadowedBy })}
        </FieldDescription>
      )}
      {references?.length === 0 && !text && (
        <FieldDescription className='text-xs'>
          {t('entries.noReferences', {
            group: referenced
              ? groupTitle(shell, referenced)
              : String(field.references),
          })}
        </FieldDescription>
      )}
      {error ? (
        <FieldError className='text-xs'>{error}</FieldError>
      ) : description ? (
        <FieldDescription className='text-xs'>{description}</FieldDescription>
      ) : null}
    </Field>
  );
}
