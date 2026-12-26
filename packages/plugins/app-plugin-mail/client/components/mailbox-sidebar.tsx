import {
  Archive,
  ChevronDown,
  ChevronRight,
  FileText,
  Folder,
  Inbox,
  MailOpen,
  PenLine,
  Send,
  ShieldAlert,
  Star,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import {
  useId,
  useMemo,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';

import type {
  KnownMailFolderType,
  MailAccountView,
  MailFolder,
  MailLabel,
} from '../mail-client.js';
import { cn } from '../lib/utils.js';
import { MAIL_VIRTUAL_FOLDER_IDS } from '../../shared/mail.js';
import {
  getMailFolderDisplayItems,
  getMailFolderSections,
  type MailDefaultFolderNames,
  type MailSystemFolderNames,
} from '../lib/mail-folders.js';
import { Button } from './ui/button.js';
import { MailLabelColorDot } from './mail-label-tag.js';
import { MailAccountDot } from './mail-account-dot.js';
import { mailAccountMarks } from '../lib/mail-account-mark.js';
import { MailSelect } from './mail-select.js';
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip.js';

export type MailboxSmartView = 'all' | 'unread' | 'starred';

export interface MailboxSidebarLabels {
  readonly account: string;
  readonly allAccounts: string;
  readonly unread: string;
  readonly starred: string;
  readonly folders: string;
  readonly accounts: string;
  readonly labels: string;
  /** Shown under an account that must be reconnected, such as "Needs reauthorization". */
  readonly needsReauthorization?: string;
  readonly folderNames: MailDefaultFolderNames;
  readonly systemFolderNames: MailSystemFolderNames;
  /** The account list's search when nothing matches. */
  readonly noMatches?: string;
  readonly compose?: string;
}

/** Counts shown beside the inbox, drafts and unread views; an absent count shows nothing. */
export interface MailboxSidebarCounts {
  /** Unread messages in the inbox. */
  readonly inbox?: number;
  readonly drafts?: number;
  readonly unread?: number;
}

export interface MailboxFolderGroup {
  readonly accountId: string;
  readonly accountLabel: string;
  readonly folders: readonly MailFolder[];
}

export interface MailboxSidebarProps {
  readonly accounts: readonly MailAccountView[];
  readonly accountId: string;
  readonly folderId?: string;
  readonly folderAccountId?: string;
  readonly folders: readonly MailFolder[];
  readonly accountFolderGroups: readonly MailboxFolderGroup[];
  readonly labelId?: string;
  readonly customLabels: readonly MailLabel[];
  readonly labels: MailboxSidebarLabels;
  readonly onAccountChange: (accountId: string) => void;
  readonly onFolderChange: (
    folderId?: string,
    folderAccountId?: string,
  ) => void;
  readonly onLabelChange: (labelId?: string) => void;
  readonly onSmartViewChange: (view: MailboxSmartView) => void;
  readonly smartView: MailboxSmartView;
  readonly counts?: MailboxSidebarCounts;
  /** Shows the Compose button at the top of the sidebar. */
  readonly onCompose?: () => void;
  readonly composeDisabled?: boolean;
  /**
   * `pane` (the default) draws the workspace's own navigation column; `route` draws it in the application's route
   * sidebar, on the sidebar's colors and without a frame of its own.
   */
  readonly variant?: 'pane' | 'route';
  /** In the route sidebar's desktop icon mode: icons with their names as tooltips, without the account picker or headings. */
  readonly collapsed?: boolean;
  /** Marks the chosen view; the route sidebar shows none while another Mail page is open. Defaults to true. */
  readonly showSelection?: boolean;
}

const folderIcons: Readonly<Record<KnownMailFolderType, LucideIcon>> = {
  inbox: Inbox,
  sent: Send,
  drafts: FileText,
  trash: Trash2,
  junk: ShieldAlert,
  archive: Archive,
  custom: Folder,
};

/**
 * Starts a button's content where the rows of the application's sidebar menu start theirs, 3.5 units in; the button's
 * border takes a quarter unit of it.
 */
const ROUTE_ROW_INSET = 'ps-3.25';

export function MailboxSidebar({
  accounts,
  accountId,
  folderId,
  folderAccountId,
  folders,
  accountFolderGroups,
  labelId,
  customLabels,
  labels,
  onAccountChange,
  onFolderChange,
  onLabelChange,
  onSmartViewChange,
  smartView,
  counts,
  onCompose,
  composeDisabled,
  variant = 'pane',
  collapsed = false,
  showSelection = true,
}: MailboxSidebarProps): ReactElement {
  const route = variant === 'route';
  // Icons only, in the desktop icon mode of the route sidebar.
  const iconOnly = route && collapsed;
  const headingClassName = cn(
    'mt-6 text-xs font-medium text-muted-foreground',
    route ? 'px-3.5' : 'px-2.5',
    iconOnly && 'sr-only',
  );
  const accountLabelId = useId();
  const [collapsedAccountIds, setCollapsedAccountIds] = useState<
    ReadonlySet<string>
  >(() => new Set());
  const orderedFolders = getMailFolderDisplayItems(
    folders,
    labels.folderNames,
    labels.systemFolderNames,
  );
  const inboxFolderItem = orderedFolders.find(
    ({ folder }) => folder.type === 'inbox',
  );
  const otherFolderItems = orderedFolders.filter(
    ({ folder }) => folder.type !== 'inbox',
  );
  // The legend of the colors that mark each row's account in the all-accounts list.
  const accountMarks = useMemo(() => mailAccountMarks(accounts), [accounts]);
  const visibleAccountFolderGroups = accountFolderGroups.filter(
    (group) => !accountId || group.accountId === accountId,
  );

  // Each account's own folders, as icons named with their account, where the icon mode has no room for the account tree.
  const accountFolderIcons =
    iconOnly && !accountId
      ? visibleAccountFolderGroups.flatMap((group) =>
          getMailFolderDisplayItems(
            getMailFolderSections(
              group.accountId,
              group.folders,
              labels.folderNames,
            ).other,
            labels.folderNames,
            labels.systemFolderNames,
          ).map((item) => ({ ...item, group })),
        )
      : [];

  const renderFolderButton = (
    folder: MailFolder,
    ownerAccountId?: string,
    ownerAccountLabel?: string,
    displayName?: string,
    count?: number,
  ): ReactElement => {
    const Icon = folderIcons[folder.type as KnownMailFolderType] ?? Folder;
    const selected =
      (folderId === folder.providerFolderId &&
        folderAccountId === ownerAccountId) ||
      (folder.type === 'inbox' &&
        folderId === MAIL_VIRTUAL_FOLDER_IDS.inbox &&
        !folderAccountId &&
        (!ownerAccountId || ownerAccountId === accountId));
    return (
      <SidebarButton
        accountLabel={ownerAccountLabel}
        active={showSelection && selected}
        count={count}
        countTone={folder.type === 'inbox' ? 'danger' : 'muted'}
        iconOnly={iconOnly}
        // Under All accounts, an account's own folders sit indented below its row.
        nested={!accountId && Boolean(ownerAccountId)}
        route={route}
        icon={Icon}
        key={`${ownerAccountId ?? accountId}:${folder.id}`}
        label={displayName ?? folder.name}
        onClick={() => {
          if (selected) return;
          onSmartViewChange('all');
          onFolderChange(folder.providerFolderId, ownerAccountId);
        }}
      />
    );
  };

  return (
    <aside
      data-slot='mailbox-sidebar'
      data-variant={variant}
      className={cn(
        'flex min-h-0 flex-col',
        route
          ? cn('p-2', iconOnly && 'items-stretch px-2')
          : 'h-full overflow-y-auto border-r bg-muted/20 p-3',
      )}
    >
      {onCompose ? (
        iconOnly ? (
          <WithTooltip label={labels.compose ?? 'Compose'}>
            <Button
              aria-label={labels.compose ?? 'Compose'}
              className='mb-3 w-full'
              data-slot='mail-compose'
              disabled={composeDisabled}
              onClick={onCompose}
              size='icon'
              type='button'
            >
              <PenLine aria-hidden='true' />
            </Button>
          </WithTooltip>
        ) : (
          <Button
            className={cn('w-full', route ? 'mb-3' : 'mb-4')}
            data-slot='mail-compose'
            disabled={composeDisabled}
            onClick={onCompose}
            type='button'
          >
            <PenLine aria-hidden='true' />
            {labels.compose ?? 'Compose'}
          </Button>
        )
      ) : null}
      <div
        className={cn(
          'grid gap-2 text-xs font-medium text-muted-foreground',
          iconOnly && 'hidden',
        )}
      >
        <span id={accountLabelId}>{labels.account}</span>
        <MailSelect
          aria-labelledby={accountLabelId}
          className={cn('bg-background text-foreground')}
          emptyText={labels.noMatches}
          onValueChange={onAccountChange}
          options={[
            { value: '', label: labels.allAccounts },
            ...accounts.map((account) => ({
              value: account.id,
              label: account.address,
              description:
                account.status === 'reauthorizationRequired' ||
                account.status === 'revoked'
                  ? labels.needsReauthorization
                  : undefined,
            })),
          ]}
          searchable
          value={accountId}
        />
      </div>

      <nav
        aria-label={labels.folders}
        className={cn('space-y-1', iconOnly ? 'mt-0' : route ? 'mt-3' : 'mt-4')}
      >
        {inboxFolderItem
          ? renderFolderButton(
              inboxFolderItem.folder,
              accountId || undefined,
              undefined,
              inboxFolderItem.name,
              counts?.inbox,
            )
          : null}
        <SidebarButton
          active={
            showSelection && !folderId && !labelId && smartView === 'unread'
          }
          count={counts?.unread}
          iconOnly={iconOnly}
          route={route}
          icon={MailOpen}
          label={labels.unread}
          onClick={() => {
            onFolderChange(undefined);
            onLabelChange(undefined);
            onSmartViewChange('unread');
          }}
        />
        <SidebarButton
          active={
            showSelection && !folderId && !labelId && smartView === 'starred'
          }
          iconOnly={iconOnly}
          route={route}
          icon={Star}
          label={labels.starred}
          onClick={() => {
            onFolderChange(undefined);
            onLabelChange(undefined);
            onSmartViewChange('starred');
          }}
        />
      </nav>

      {accountId ? (
        accounts.length > 0 ? (
          <>
            <p className={headingClassName}>{labels.folders}</p>
            <nav aria-label={labels.folders} className='mt-2 space-y-1'>
              {otherFolderItems.map(({ folder, name }) =>
                renderFolderButton(
                  folder,
                  accountId,
                  undefined,
                  name,
                  folder.type === 'drafts' ? counts?.drafts : undefined,
                ),
              )}
              {visibleAccountFolderGroups.flatMap((group) =>
                getMailFolderDisplayItems(
                  group.folders,
                  labels.folderNames,
                  labels.systemFolderNames,
                ).map(({ folder, name }) =>
                  renderFolderButton(
                    folder,
                    group.accountId,
                    group.accountLabel,
                    name,
                  ),
                ),
              )}
            </nav>
          </>
        ) : null
      ) : (
        <>
          {otherFolderItems.length > 0 ? (
            <nav aria-label={labels.folders} className='mt-1 space-y-1'>
              {otherFolderItems.map(({ folder, name }) =>
                renderFolderButton(
                  folder,
                  undefined,
                  undefined,
                  name,
                  folder.type === 'drafts' ? counts?.drafts : undefined,
                ),
              )}
            </nav>
          ) : null}
          {iconOnly && accountFolderIcons.length > 0 ? (
            <nav aria-label={labels.accounts} className='mt-1 space-y-1'>
              {accountFolderIcons.map(({ group, folder, name }) =>
                renderFolderButton(
                  folder,
                  group.accountId,
                  group.accountLabel,
                  name,
                ),
              )}
            </nav>
          ) : null}
          {accounts.length > 0 && !iconOnly ? (
            <>
              <p className={headingClassName}>{labels.accounts}</p>
              <nav aria-label={labels.accounts} className='mt-2 space-y-1'>
                {visibleAccountFolderGroups.map((group) => {
                  const expanded = !collapsedAccountIds.has(group.accountId);
                  const Chevron = expanded ? ChevronDown : ChevronRight;
                  const mark = accountMarks.get(group.accountId);
                  return (
                    <div key={group.accountId}>
                      <Button
                        aria-expanded={expanded}
                        className={cn(
                          'w-full justify-between gap-2 text-left aria-expanded:bg-transparent aria-expanded:hover:bg-muted dark:aria-expanded:hover:bg-muted/50',
                          route && ROUTE_ROW_INSET,
                        )}
                        onClick={() =>
                          setCollapsedAccountIds((current) => {
                            const next = new Set(current);
                            if (next.has(group.accountId)) {
                              next.delete(group.accountId);
                            } else {
                              next.add(group.accountId);
                            }
                            return next;
                          })
                        }
                        type='button'
                        variant='ghost'
                      >
                        <Chevron
                          aria-hidden='true'
                          className='text-muted-foreground'
                        />
                        {mark ? <MailAccountDot mark={mark} /> : null}
                        <span
                          className='min-w-0 flex-1 truncate'
                          title={group.accountLabel}
                        >
                          {group.accountLabel}
                        </span>
                      </Button>
                      {expanded ? (
                        <div
                          aria-label={group.accountLabel}
                          className='ml-3 space-y-1 border-l pl-2'
                          role='group'
                        >
                          {getMailFolderDisplayItems(
                            group.folders,
                            labels.folderNames,
                            labels.systemFolderNames,
                          ).map(({ folder, name }) =>
                            renderFolderButton(
                              folder,
                              group.accountId,
                              group.accountLabel,
                              name,
                            ),
                          )}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </nav>
            </>
          ) : null}
        </>
      )}
      {customLabels.length > 0 ? (
        <>
          <p className={headingClassName}>{labels.labels}</p>
          <nav aria-label={labels.labels} className='mt-2 space-y-1'>
            {customLabels.map((label) => (
              <SidebarButton
                active={showSelection && labelId === label.id}
                iconOnly={iconOnly}
                route={route}
                color={label.color}
                key={label.id}
                label={label.name}
                onClick={() => {
                  onSmartViewChange('all');
                  onLabelChange(labelId === label.id ? undefined : label.id);
                }}
              />
            ))}
          </nav>
        </>
      ) : null}
    </aside>
  );
}

interface SidebarButtonProps {
  readonly accountLabel?: string;
  readonly active: boolean;
  readonly count?: number;
  readonly color?: MailLabel['color'];
  readonly icon?: LucideIcon;
  readonly label: string;
  readonly onClick: () => void;
  /** Drawn on the route sidebar's colors, in line with the application's menu. */
  readonly route?: boolean;
  /** Inside an indented group, which sets where its rows start. */
  readonly nested?: boolean;
  /** Only the icon, with the name as a tooltip; a count becomes a dot. */
  readonly iconOnly?: boolean;
  /** `danger` draws the count in red, for unread mail waiting in the inbox; otherwise it is muted. */
  readonly countTone?: 'danger' | 'muted';
}

function SidebarButton({
  accountLabel,
  active,
  count,
  color,
  icon: Icon,
  label,
  onClick,
  route = false,
  nested = false,
  iconOnly = false,
  countTone = 'muted',
}: SidebarButtonProps): ReactElement {
  const name = accountLabel ? `${label} — ${accountLabel}` : label;
  const button = (
    <Button
      aria-label={accountLabel || iconOnly ? name : undefined}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'w-full justify-start gap-2 text-left [&_svg]:text-muted-foreground',
        route &&
          'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground [&_svg]:text-sidebar-foreground/70',
        route && !nested && !iconOnly && ROUTE_ROW_INSET,
        iconOnly && 'relative justify-center px-0',
        active
          ? route
            ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground hover:bg-sidebar-accent'
            : 'bg-accent text-accent-foreground hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent'
          : 'font-normal',
      )}
      onClick={onClick}
      type='button'
      variant='ghost'
    >
      {color ? (
        <span className='flex size-4 shrink-0 items-center justify-center'>
          <MailLabelColorDot color={color} />
        </span>
      ) : Icon ? (
        <Icon aria-hidden='true' />
      ) : null}
      {iconOnly ? (
        count ? (
          <span
            aria-hidden='true'
            className='absolute top-1.5 right-1.5 size-1.5 rounded-full bg-destructive'
            data-slot='mail-folder-dot'
          />
        ) : null
      ) : (
        <>
          <span className='min-w-0 flex-1 truncate'>{label}</span>
          {count ? (
            <span
              className={cn(
                'flex h-4 min-w-4.5 shrink-0 items-center justify-center rounded-full px-1.5 text-[0.6875rem] font-semibold tabular-nums',
                countTone === 'danger'
                  ? 'bg-destructive/10 text-destructive dark:bg-destructive/20'
                  : 'bg-muted text-muted-foreground',
              )}
              data-slot='mail-folder-count'
              data-tone={countTone}
            >
              {count > 999 ? '999+' : count}
            </span>
          ) : null}
        </>
      )}
    </Button>
  );
  return iconOnly ? <WithTooltip label={name}>{button}</WithTooltip> : button;
}

/** Names an icon-only control beside it on hover and focus. */
function WithTooltip({
  label,
  children,
}: {
  readonly label: string;
  readonly children: ReactElement;
}): ReactNode {
  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent side='right'>{label}</TooltipContent>
    </Tooltip>
  );
}
