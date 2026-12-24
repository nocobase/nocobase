import { copyText } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { cn } from 'cn';
import {
  Check,
  CircleAlert,
  Copy,
  Info,
  Search,
  TriangleAlert,
  X,
} from 'lucide-react';
import { useRef, useState, type ReactElement, type ReactNode } from 'react';

import { FOUNDATION_PACKAGE } from '../../shared/access.js';
import type { FoundationPackageManager } from '../../shared/plugins.js';
import {
  MobileFilterField,
  MobileFilterSheet,
} from '../components/mobile-filter-sheet.js';
import { StatusBadge } from '../components/status-badge.js';
import { useIsPhone } from '../components/use-is-phone.js';
import { Button } from '../components/ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog.js';
import { Input } from '../components/ui/input.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select.js';
import { Tabs, TabsList, TabsTrigger } from '../components/ui/tabs.js';
import {
  dependentsOf,
  formatList,
  missingOptional,
  pluginCommand,
  registerCommand,
  registrationOrder,
  titleOf,
  type PluginAttention,
  type PluginRow,
  type PluginStatus,
} from '../model.js';

import type { PluginCatalogState, PluginDialog } from './use-plugin-catalog.js';
type Translate = (key: string, options?: Record<string, unknown>) => string;

function useFoundationTranslation(): { t: Translate; locale: string } {
  const { t, i18n } = useTranslation(FOUNDATION_PACKAGE);
  return { t, locale: i18n.language };
}

// Four columns only from 1024px: between 640px and 1024px the version, status and action columns left the title almost
// no room, so narrower screens stack each plugin instead.
const GRID =
  'grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-2 lg:grid-cols-[minmax(0,1fr)_8rem_13rem_10rem] lg:items-center';

const WARNING_NOTE = 'bg-(--status-warning-background) text-(--status-warning)';

/**
 * The catalog search, then its counted filters as segments and, when there are sources to choose from, a source
 * select, side by side from the left and wrapping on a narrow screen, and a Reset button while any of them narrows the
 * list. A phone keeps the search and puts the rest in a sheet.
 */
export function PluginFilters({
  t,
  filter,
  filters,
  counts,
  source = 'all',
  sources = [],
  sourceCounts,
  setSource,
  search,
  setFilter,
  setSearch,
  filtered,
  clearFilters,
}: Pick<
  PluginCatalogState,
  'filter' | 'filters' | 'counts' | 'search' | 'setFilter' | 'setSearch'
> &
  Partial<
    Pick<
      PluginCatalogState,
      | 'filtered'
      | 'clearFilters'
      | 'source'
      | 'sources'
      | 'sourceCounts'
      | 'setSource'
    >
  > & {
    t: Translate;
  }): ReactElement {
  const isPhone = useIsPhone();
  if (isPhone) {
    const states = (
      <FilterButtons
        label={t('filters.label')}
        value={filter}
        options={filters.map((key) => ({
          value: key,
          label: t(`filters.${key}`),
          count: counts[key],
        }))}
        onChange={setFilter}
      />
    );
    return (
      <div className='flex items-center gap-2'>
        <div className='relative min-w-0 flex-1'>
          <Search
            aria-hidden='true'
            className='pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground'
          />
          <Input
            type='search'
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('page.search')}
            aria-label={t('page.search')}
            className='pl-8'
          />
        </div>
        <MobileFilterSheet
          title={t('filters.label')}
          count={(filter !== 'all' ? 1 : 0) + (source !== 'all' ? 1 : 0)}
          clearLabel={t('filters.reset')}
          onClear={clearFilters ?? (() => setFilter('all'))}
        >
          {sources.length > 0 ? (
            <>
              <MobileFilterField label={t('columns.status')}>
                {states}
              </MobileFilterField>
              <MobileFilterField label={t('source.label')}>
                <FilterButtons
                  label={t('source.label')}
                  value={source}
                  options={sources.map((key) => ({
                    value: key,
                    label: t(`source.${key}`),
                    count: sourceCounts?.[key],
                  }))}
                  onChange={setSource}
                />
              </MobileFilterField>
            </>
          ) : (
            states
          )}
        </MobileFilterSheet>
      </div>
    );
  }
  return (
    <div className='flex flex-wrap items-center gap-2'>
      <div className='relative w-full sm:w-72'>
        <Search
          aria-hidden='true'
          className='pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground'
        />
        <Input
          type='search'
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={t('page.search')}
          aria-label={t('page.search')}
          className='pl-8'
        />
      </div>
      <Tabs
        className='min-w-0 max-w-full'
        value={filter}
        onValueChange={(next) => setFilter(next as typeof filter)}
      >
        <div className='max-w-full overflow-x-auto'>
          <TabsList aria-label={t('filters.label')}>
            {filters.map((key) => (
              <TabsTrigger className='flex-none px-2.5' key={key} value={key}>
                {t(`filters.${key}`)}{' '}
                <span className='text-xs text-muted-foreground tabular-nums'>
                  {counts[key]}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
      </Tabs>
      {sources.length > 0 ? (
        <Select
          items={sources.map((key) => ({
            value: key,
            label: t(`source.${key}`),
          }))}
          value={source}
          onValueChange={(next) => {
            if (next) setSource?.(next);
          }}
        >
          <SelectTrigger aria-label={t('source.label')} className='font-normal'>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {sources.map((key) => (
              <SelectItem key={key} value={key}>
                {t(`source.${key}`)}{' '}
                <span className='text-muted-foreground tabular-nums'>
                  {sourceCounts?.[key]}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : null}
      {filtered && clearFilters ? (
        <Button variant='ghost' onClick={clearFilters}>
          {t('filters.reset')}
          <X data-icon='inline-end' aria-hidden='true' />
        </Button>
      ) : null}
    </div>
  );
}

/** One filter's choices on a phone, each a full-width button with its count. */
function FilterButtons<Value extends string>({
  label,
  value,
  options,
  onChange,
}: {
  readonly label: string;
  readonly value: Value;
  readonly options: readonly {
    readonly value: Value;
    readonly label: string;
    readonly count?: number;
  }[];
  readonly onChange?: (value: Value) => void;
}): ReactElement {
  return (
    <div role='group' aria-label={label} className='flex flex-col gap-1.5'>
      {options.map((option) => (
        <Button
          key={option.value}
          type='button'
          variant={value === option.value ? 'default' : 'outline'}
          aria-pressed={value === option.value}
          className='w-full justify-between'
          onClick={() => onChange?.(option.value)}
        >
          <span>{option.label}</span>
          <span className='tabular-nums opacity-80'>{option.count}</span>
        </Button>
      ))}
    </div>
  );
}

/** The filtered plugin groups and each plugin's command action. */
export function PluginList({
  t,
  groups,
  rows,
  setOpen,
  empty,
}: Pick<PluginCatalogState, 'groups' | 'rows' | 'setOpen'> & {
  t: Translate;
  /** Shown instead of the groups when no plugin matches, such as a way to clear the filters. */
  empty?: ReactNode;
}): ReactElement {
  return (
    <div className='overflow-hidden rounded-xl border bg-card text-sm'>
      {/* Marked as a table heading so that the application's table style applies to this grid too. */}
      <div
        aria-hidden='true'
        data-slot='table-head'
        className={cn(
          GRID,
          'hidden h-12 border-b px-3 font-semibold text-foreground lg:grid',
        )}
      >
        <span>{t('columns.plugin')}</span>
        <span>{t('columns.version')}</span>
        <span>{t('columns.status')}</span>
        <span className='sr-only'>{t('columns.actions')}</span>
      </div>
      {groups.length === 0
        ? (empty ?? (
            <p className='px-3 py-6 text-muted-foreground'>{t('page.empty')}</p>
          ))
        : groups.map((group) => (
            <section
              key={group.key}
              aria-label={t(`groups.${group.key}`, {
                count: group.rows.length,
              })}
            >
              <h2 className='border-b bg-muted/50 px-3 py-2 text-xs font-medium text-muted-foreground'>
                {t(`groups.${group.key}`, { count: group.rows.length })}
              </h2>
              <ul className='divide-y'>
                {group.rows.map((row) => (
                  <PluginListItem
                    key={row.plugin.packageName}
                    row={row}
                    rows={rows}
                    onOpen={(kind) =>
                      setOpen({ kind, packageName: row.plugin.packageName })
                    }
                  />
                ))}
              </ul>
            </section>
          ))}
    </div>
  );
}

/** A catalog notice shown above the filters. A warning is announced as an alert. */
export function Notice({
  tone,
  children,
}: {
  readonly tone: 'info' | 'warning';
  readonly children: ReactNode;
}): ReactElement {
  const Icon = tone === 'warning' ? CircleAlert : Info;
  return (
    <div
      role={tone === 'warning' ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-2 rounded-lg border px-3 py-2 text-sm',
        tone === 'warning'
          ? cn('border-transparent', WARNING_NOTE)
          : 'bg-muted/50 text-muted-foreground',
      )}
    >
      <Icon aria-hidden='true' className='mt-0.5 size-4 shrink-0' />
      <div className='min-w-0 flex-1'>{children}</div>
    </div>
  );
}

const STATUS_TONES: Record<
  PluginStatus,
  'neutral' | 'info' | 'warning' | 'success'
> = {
  enabled: 'success',
  skillsOnly: 'success',
  enabledAttention: 'warning',
  disabledAttention: 'warning',
  disabled: 'neutral',
  preinstalled: 'neutral',
  unknown: 'neutral',
};

function attentionText(
  t: Translate,
  locale: string,
  row: PluginRow,
  attention: PluginAttention,
  rows: readonly PluginRow[],
): string {
  if (attention.kind === 'missingRequires')
    return t('reasons.missingRequires', {
      title: row.title,
      names: formatList(
        attention.packages.map((name) => titleOf(name, rows)),
        locale,
      ),
      count: attention.packages.length,
    });
  return t(`reasons.${attention.kind}`);
}

function PluginListItem({
  row,
  rows,
  onOpen,
}: {
  readonly row: PluginRow;
  readonly rows: readonly PluginRow[];
  readonly onOpen: (kind: 'commands' | 'enable') => void;
}): ReactElement {
  const { t, locale } = useFoundationTranslation();
  // Whether it is enabled cannot be told, so there is no command to give: enabling it may already be done.
  const unknown = row.status === 'unknown';
  const missing = row.enabled || unknown ? [] : row.plugin.missingRequires;
  const { edition, pluginPolicy, source, version } = row.plugin;
  return (
    <li className={cn(GRID, 'px-3 py-3')} data-package={row.plugin.packageName}>
      <div className='min-w-0'>
        <div className='flex flex-wrap items-center gap-x-2 gap-y-1'>
          <div className='font-medium break-words'>{row.title}</div>
          {/* Most plugins are official, and an unknown source says nothing about this one: neither is marked. */}
          {source === 'custom' || source === 'third-party' ? (
            <StatusBadge>{t(`source.${source}`)}</StatusBadge>
          ) : null}
          {edition ? (
            <StatusBadge tone='info'>{t(`edition.${edition}`)}</StatusBadge>
          ) : null}
          {pluginPolicy === 'deprecated' ? (
            <StatusBadge tone='warning'>{t('policy.deprecated')}</StatusBadge>
          ) : null}
        </div>
        {row.description ? (
          <div className='text-xs text-muted-foreground'>{row.description}</div>
        ) : null}
      </div>
      <span className='hidden font-mono text-xs text-muted-foreground tabular-nums lg:block'>
        {version ?? '—'}
      </span>
      <span className='justify-self-end lg:justify-self-start'>
        <StatusBadge
          tone={STATUS_TONES[row.status]}
          className='h-auto text-left whitespace-normal'
        >
          {t(`status.${row.status}`)}
        </StatusBadge>
      </span>
      <span className='col-span-2 flex min-h-7 items-center gap-3 lg:col-span-1'>
        {version ? (
          <span className='font-mono text-xs text-muted-foreground tabular-nums lg:hidden'>
            {version}
          </span>
        ) : null}
        {unknown ? null : (
          <Button
            size='sm'
            variant='outline'
            className='ml-auto'
            aria-label={t(
              row.enabled ? 'actions.commandsFor' : 'actions.enableFor',
              { title: row.title },
            )}
            onClick={() => onOpen(row.enabled ? 'commands' : 'enable')}
          >
            {t(row.enabled ? 'actions.commands' : 'actions.enable')}
          </Button>
        )}
      </span>
      {unknown ? (
        <p className='col-span-full flex items-start gap-1.5 rounded-md bg-muted px-2 py-1.5 text-xs text-muted-foreground'>
          <Info aria-hidden='true' className='mt-px size-3.5 shrink-0' />
          <span>{t('reasons.unknown')}</span>
        </p>
      ) : null}
      {row.attention.map((attention) => (
        <p
          key={attention.kind}
          className={cn(
            'col-span-full flex items-start gap-1.5 rounded-md px-2 py-1.5 text-xs',
            WARNING_NOTE,
          )}
        >
          <CircleAlert aria-hidden='true' className='mt-px size-3.5 shrink-0' />
          <span>{attentionText(t, locale, row, attention, rows)}</span>
        </p>
      ))}
      {missing.length > 0 ? (
        <p className='col-span-full rounded-md bg-muted px-2 py-1.5 text-xs text-muted-foreground'>
          {t('reasons.requiresFirst', {
            names: formatList(
              missing.map((name) => titleOf(name, rows)),
              locale,
            ),
            count: missing.length,
          })}
        </p>
      ) : null}
    </li>
  );
}

type CopyResult = { readonly line: string; readonly done: boolean };

/** One command in its own block, with its own copy button: copying never takes another command along. */
function CommandBlock({
  line,
  note,
  danger = false,
  copied,
  onCopy,
}: {
  readonly line: string;
  readonly note?: string;
  readonly danger?: boolean;
  readonly copied?: CopyResult;
  readonly onCopy: (line: string) => void;
}): ReactElement {
  const { t } = useFoundationTranslation();
  const done = copied?.line === line && copied.done;
  return (
    <div className='space-y-1'>
      <div
        className={cn(
          'flex items-start gap-2 rounded-lg px-3 py-2',
          danger ? 'bg-destructive/5' : 'bg-muted',
        )}
      >
        <code className='min-w-0 flex-1 py-1 font-mono text-xs break-words whitespace-pre-wrap select-all'>
          {line}
        </code>
        <Button
          size='sm'
          variant='outline'
          className='shrink-0'
          aria-label={t(done ? 'dialog.copiedLine' : 'dialog.copyLine', {
            line,
          })}
          onClick={() => onCopy(line)}
        >
          {done ? (
            <Check aria-hidden='true' data-icon='inline-start' />
          ) : (
            <Copy aria-hidden='true' data-icon='inline-start' />
          )}
          {done ? t('dialog.copied') : t('dialog.copy')}
        </Button>
      </div>
      {note ? <p className='text-xs text-muted-foreground'>{note}</p> : null}
      {copied?.line === line && !copied.done ? (
        <p role='alert' className='text-xs text-destructive'>
          {t('dialog.copyFailed')}
        </p>
      ) : null}
    </div>
  );
}

function DialogSection({
  title,
  danger = false,
  children,
}: {
  readonly title: string;
  readonly danger?: boolean;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <section
      aria-label={title}
      className={cn(
        'space-y-2',
        danger && 'rounded-lg border border-destructive/30 p-3',
      )}
    >
      <h3
        className={cn(
          'flex items-center gap-1.5 text-sm font-medium',
          danger && 'text-destructive',
        )}
      >
        {danger ? (
          <TriangleAlert aria-hidden='true' className='size-4 shrink-0' />
        ) : null}
        {title}
      </h3>
      {children}
    </section>
  );
}

function Hint({
  tone = 'muted',
  children,
}: {
  readonly tone?: 'muted' | 'warning';
  readonly children: ReactNode;
}): ReactElement {
  return (
    <p
      className={cn(
        'flex items-start gap-2 rounded-lg px-3 py-2 text-xs',
        tone === 'warning' ? WARNING_NOTE : 'bg-muted text-muted-foreground',
      )}
    >
      {tone === 'warning' ? (
        <CircleAlert aria-hidden='true' className='mt-px size-3.5 shrink-0' />
      ) : (
        <Info aria-hidden='true' className='mt-px size-3.5 shrink-0' />
      )}
      <span>{children}</span>
    </p>
  );
}

/** The commands for an enabled plugin: repairing it, updating it, and, set apart, disabling it. */
function EnabledCommands({
  row,
  rows,
  packageManager,
  copied,
  onCopy,
}: {
  readonly row: PluginRow;
  readonly rows: readonly PluginRow[];
  readonly packageManager: FoundationPackageManager;
  readonly copied?: CopyResult;
  readonly onCopy: (line: string) => void;
}): ReactElement {
  const { t, locale } = useFoundationTranslation();
  const dependents = dependentsOf(row, rows);
  const titles = (items: readonly PluginRow[]) =>
    formatList(
      items.map((item) => item.title),
      locale,
    );
  const notDeclared = row.plugin.issues.includes('DEPENDENCY_MISSING');
  const { referencedBy } = row.plugin;

  let disable: ReactNode;
  if (notDeclared)
    // plugin unregister keeps the package as a development dependency, so it needs the declaration it moves.
    disable = (
      <Hint tone='warning'>
        {t('commands.restoreDependency', {
          packageName: row.plugin.packageName,
        })}
      </Hint>
    );
  else if (dependents.required.length > 0)
    disable = (
      <Hint tone='warning'>
        {t('commands.blockedByDependents', {
          names: titles(dependents.required),
          order: formatList(
            [...dependents.required, row].map((item) => item.title),
            locale,
          ),
          count: dependents.required.length,
        })}
      </Hint>
    );
  else if (referencedBy.length > 0)
    disable = (
      <Hint tone='warning'>
        {t('commands.blockedByCode', {
          files: formatList(referencedBy, locale),
          count: referencedBy.length,
        })}
      </Hint>
    );
  else
    disable = (
      <CommandBlock
        line={pluginCommand('unregister', row, packageManager)}
        note={t('commands.unregister')}
        danger
        copied={copied}
        onCopy={onCopy}
      />
    );

  return (
    <>
      {row.attention.length > 0 ? (
        <DialogSection title={t('commands.fixTitle')}>
          <CommandBlock
            line={registerCommand(registrationOrder(row, rows), packageManager)}
            note={t('commands.fix')}
            copied={copied}
            onCopy={onCopy}
          />
        </DialogSection>
      ) : null}
      <DialogSection title={t('commands.updateTitle')}>
        <CommandBlock
          line={pluginCommand('update', row, packageManager)}
          note={t('commands.update')}
          copied={copied}
          onCopy={onCopy}
        />
      </DialogSection>
      <DialogSection title={t('commands.disableTitle')} danger>
        {disable}
        {dependents.optional.length > 0 ? (
          <Hint>
            {t('commands.optionalDependents', {
              names: titles(dependents.optional),
              count: dependents.optional.length,
            })}
          </Hint>
        ) : null}
      </DialogSection>
    </>
  );
}

/** The command that enables a plugin, with the plugins it requires first and the optional ones it can use. */
function EnableCommands({
  row,
  rows,
  packageManager,
  copied,
  onCopy,
}: {
  readonly row: PluginRow;
  readonly rows: readonly PluginRow[];
  readonly packageManager: FoundationPackageManager;
  readonly copied?: CopyResult;
  readonly onCopy: (line: string) => void;
}): ReactElement {
  const { t, locale } = useFoundationTranslation();
  const order = registrationOrder(row, rows);
  const required = order.filter((name) => name !== row.plugin.packageName);
  const optional = missingOptional(row, rows);
  const names = (packages: readonly string[]) =>
    formatList(
      packages.map((name) => titleOf(name, rows)),
      locale,
    );
  return (
    <>
      <CommandBlock
        line={registerCommand(order, packageManager)}
        copied={copied}
        onCopy={onCopy}
      />
      {required.length > 0 ? (
        <Hint tone='warning'>
          {t('enable.requires', {
            title: row.title,
            names: names(required),
            count: required.length,
          })}
        </Hint>
      ) : null}
      {optional.length > 0 ? (
        <Hint>
          {t('enable.optional', {
            title: row.title,
            names: names(optional),
            count: optional.length,
          })}
        </Hint>
      ) : null}
      <ol className='list-decimal space-y-1 pl-5 text-xs text-muted-foreground'>
        <li>{t('enable.development')}</li>
        <li>{t('enable.live')}</li>
        <li>{t('enable.data')}</li>
      </ol>
    </>
  );
}

/** Commands for the selected plugin, read from the current list so a refresh or a change of language shows. */
export function CommandDialog({
  open,
  rows,
  onClose,
  packageManager = 'pnpm',
  deployed = false,
}: {
  readonly open?: PluginDialog;
  readonly rows: readonly PluginRow[];
  readonly onClose: () => void;
  /** The application's package manager, which the commands start with. */
  readonly packageManager?: FoundationPackageManager;
  /**
   * The application runs from a build (`meta.deployed`): the enable command is run in the source project, and the
   * dialog says so wherever it opens, not only below the plugins page's own notice.
   */
  readonly deployed?: boolean;
}): ReactElement {
  const { t } = useFoundationTranslation();
  const contentRef = useRef<HTMLDivElement>(null);
  // Each opening of the dialog is a session; a copy reports only into the session it started in, so one that finishes
  // after the dialog closed is not shown as copied in the next one.
  const [copy, setCopy] = useState<{
    readonly session: number;
    readonly key?: string;
    readonly result?: CopyResult;
  }>({ session: 0 });
  const openKey = open ? `${open.kind}:${open.packageName}` : undefined;
  const copied = copy.key === openKey ? copy.result : undefined;

  const row = open
    ? rows.find((item) => item.plugin.packageName === open.packageName)
    : undefined;
  const kind = open?.kind;

  const onCopy = (line: string) => {
    const { session } = copy;
    void copyText(line, { container: contentRef.current ?? undefined }).then(
      (done) =>
        setCopy((current) =>
          current.session === session
            ? { session, key: openKey, result: { line, done } }
            : current,
        ),
    );
  };
  const close = () => {
    setCopy((current) => ({ session: current.session + 1 }));
    onClose();
  };

  return (
    <Dialog
      open={row !== undefined}
      onOpenChange={(next) => {
        if (!next) close();
      }}
    >
      <DialogContent ref={contentRef} className='gap-4 sm:max-w-xl'>
        <DialogHeader>
          <DialogTitle>
            {row
              ? t(kind === 'enable' ? 'enable.title' : 'commands.title', {
                  title: row.title,
                })
              : null}
          </DialogTitle>
          <DialogDescription>
            {kind === 'enable'
              ? t('enable.description')
              : t('commands.description')}
          </DialogDescription>
        </DialogHeader>
        {row && kind === 'enable' ? (
          <EnableCommands
            row={row}
            rows={rows}
            packageManager={packageManager}
            copied={copied}
            onCopy={onCopy}
          />
        ) : row ? (
          <EnabledCommands
            row={row}
            rows={rows}
            packageManager={packageManager}
            copied={copied}
            onCopy={onCopy}
          />
        ) : null}
        {row && kind === 'enable' && deployed ? (
          <Hint>{t('page.deployed')}</Hint>
        ) : null}
        <p aria-live='polite' className='sr-only'>
          {copied?.done ? t('dialog.copiedLine', { line: copied.line }) : ''}
        </p>
        <DialogFooter>
          <Button onClick={close}>{t('dialog.close')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
