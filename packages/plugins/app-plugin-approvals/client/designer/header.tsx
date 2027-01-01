/**
 * The top of a version's page (ui.md 5.3): the approval's name with its save indicator on the first row beside the page
 * actions, and the version switcher, category and lightweight status on the second row; under it, the note on a locked
 * version. Approvals Pro fills the same layout with its editors and actions.
 */
import { cn } from 'cn';
import {
  Check,
  ChevronDown,
  Cloud,
  CloudAlert,
  Loader,
  Lock,
  TriangleAlert,
} from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';

import { Badge } from '#components/ui/badge';
import { Button } from '#components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '#components/ui/dropdown-menu';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '#components/ui/tooltip';
import { useApprovalFlowsTranslation } from '../lib/i18n.js';
import { versionStatusLabel } from './version-status.js';
import type { ApprovalVersionView } from '../../shared/management-views.js';

export interface DesignerHeaderLayoutProps {
  readonly icon?: ReactNode;
  readonly title: ReactNode;
  /** Optional inline badges beside the title. */
  readonly badges?: ReactNode;
  /** Under the title: the version switcher, category and lightweight status. */
  readonly meta?: ReactNode;
  readonly actions?: ReactNode;
}

export function DesignerHeaderLayout({
  icon,
  title,
  badges,
  meta,
  actions,
}: DesignerHeaderLayoutProps): ReactElement {
  return (
    <header className='grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1.5 md:gap-x-4'>
      <div className='flex min-w-0 items-center gap-3'>
        {icon}
        <div className='flex min-w-0 flex-1 items-center gap-1.5'>
          {title}
          {badges}
        </div>
      </div>
      {actions ? (
        <div className='flex shrink-0 flex-wrap items-center justify-end gap-1.5 pt-0.5 md:gap-2'>
          {actions}
        </div>
      ) : null}
      {meta ? (
        <div className='col-span-2 flex min-h-6 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground'>
          {meta}
        </div>
      ) : null}
    </header>
  );
}

/** The approval's name as the page's heading. */
export function DesignerTitle({
  children,
}: {
  readonly children: ReactNode;
}): ReactElement {
  return (
    <h1 className='font-heading truncate py-0.5 text-2xl font-semibold tracking-[-0.035em] max-md:text-xl'>
      {children}
    </h1>
  );
}

export interface SaveStateIndicatorProps {
  /** Saved shows a quiet cloud icon with a tooltip; other states expand inline on wider screens. */
  readonly state: 'saved' | 'saving' | 'unsaved' | 'failed';
  readonly label: string;
}

/**
 * Lightweight save status beside the approval title. Keeps one stable `aria-live` container across transitions so
 * assistive technology announces every change, and collapses expanded text to an icon with a tooltip on narrow phones
 * so the title stays readable beside the primary action.
 */
export function SaveStateIndicator({
  state,
  label,
}: SaveStateIndicatorProps): ReactElement {
  const quiet = state === 'saved';
  const Icon =
    state === 'saving' ? Loader : state === 'saved' ? Cloud : CloudAlert;
  const toneClass =
    state === 'failed'
      ? 'text-destructive'
      : state === 'unsaved'
        ? 'text-(--status-warning)'
        : quiet
          ? 'text-muted-foreground/60 hover:text-muted-foreground'
          : 'text-muted-foreground';

  return (
    <span aria-live='polite' className='inline-flex shrink-0 items-center'>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger
            render={
              <span
                tabIndex={0}
                className={cn(
                  'inline-flex h-6 shrink-0 items-center justify-center rounded-md transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none',
                  quiet ? 'w-6' : 'gap-1 whitespace-nowrap text-xs max-sm:w-6',
                  toneClass,
                )}
              />
            }
          >
            <Icon
              aria-hidden
              className={cn('size-3.5', state === 'saving' && 'animate-spin')}
            />
            <span className={quiet ? 'sr-only' : 'max-sm:sr-only'}>
              {label}
            </span>
          </TooltipTrigger>
          <TooltipContent side='bottom'>{label}</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </span>
  );
}

export interface VersionSwitcherProps {
  readonly versions: readonly ApprovalVersionView[];
  readonly selected: ApprovalVersionView | undefined;
  /** The version shown, which the menu checks. */
  readonly versionNo: number;
  readonly frozen: boolean;
  readonly approvalEnabled: boolean;
  readonly onSelect: (no: number) => void;
  /** Where a version came from, under it in the menu. */
  readonly source?: (version: ApprovalVersionView) => ReactNode;
}

/** The version shown, with its state, and a menu of every version to switch to. */
export function VersionSwitcher({
  versions,
  selected,
  versionNo,
  frozen,
  approvalEnabled,
  onSelect,
  source,
}: VersionSwitcherProps): ReactElement | null {
  const { t } = useApprovalFlowsTranslation();
  if (!selected) return null;
  const sorted = [...versions].sort((a, b) => b.no - a.no);
  const status = versionStatusLabel(t, selected, approvalEnabled);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant='ghost'
            size='sm'
            aria-label={t('admin.review.switch')}
            className='-ms-1.5 h-6 gap-1.5 rounded-md px-1.5 text-xs font-normal text-foreground hover:bg-muted'
          />
        }
      >
        <span
          aria-hidden
          className={cn(
            'size-1.5 rounded-full',
            status.tone === 'active' && 'bg-(--status-success)',
            status.tone === 'draft' && 'bg-(--status-warning)',
            status.tone === 'frozen' && 'bg-muted-foreground/60',
          )}
        />
        <span className='font-medium tabular-nums'>V{versionNo}</span>
        <span
          className={cn(
            status.tone === 'active' && 'text-(--status-success)',
            status.tone === 'draft' && 'text-(--status-warning)',
            status.tone === 'frozen' && 'text-muted-foreground',
          )}
        >
          {status.label}
        </span>
        {frozen && status.tone !== 'frozen' ? (
          <Lock aria-hidden className='size-3 text-muted-foreground' />
        ) : null}
        <ChevronDown aria-hidden className='size-3 text-muted-foreground/80' />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align='start'
        className='w-80 max-w-[calc(100vw-2rem)]'
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t('admin.review.switch')}</DropdownMenuLabel>
          {sorted.map((version) => {
            const itemStatus = versionStatusLabel(t, version, approvalEnabled);
            const isCurrent = version.no === versionNo;
            return (
              <DropdownMenuItem
                key={version.id}
                onClick={() => {
                  if (!isCurrent) onSelect(version.no);
                }}
                className='flex flex-col items-stretch gap-1 py-2'
              >
                <div className='flex flex-wrap items-center justify-between gap-1'>
                  <div className='flex min-w-0 items-center gap-2'>
                    <span
                      className='font-medium tabular-nums'
                      title={t('admin.designerView.revision', {
                        revision: version.revision,
                      })}
                    >
                      V{version.no}
                    </span>
                    <Badge
                      variant={version.current ? 'secondary' : 'outline'}
                      className={cn(
                        'h-5 px-1.5 text-xs font-normal',
                        itemStatus.tone === 'active' &&
                          'bg-(--status-success-background) text-(--status-success)',
                        itemStatus.tone === 'draft' &&
                          'border-(--status-warning)/30 text-(--status-warning)',
                      )}
                    >
                      {itemStatus.label}
                    </Badge>
                    {version.frozen && version.current ? (
                      <Lock
                        aria-hidden
                        className='size-3 shrink-0 text-muted-foreground'
                      />
                    ) : null}
                  </div>
                  {isCurrent ? (
                    <Check
                      aria-hidden
                      className='size-3.5 shrink-0 text-primary'
                    />
                  ) : null}
                </div>
                {source?.(version)}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** The note on a version that cannot change, with what can be done about it. */
export function LockedNotice({
  warning = false,
  children,
  actions,
}: {
  /** The version also has problems. */
  readonly warning?: boolean;
  readonly children: ReactNode;
  readonly actions?: ReactNode;
}): ReactElement {
  return (
    <div
      role='status'
      className='flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-(--status-warning)/30 bg-(--status-warning-background) px-3 py-1.5 text-xs text-(--status-warning)'
    >
      {warning ? (
        <TriangleAlert aria-hidden className='size-3.5 shrink-0' />
      ) : (
        <Lock aria-hidden className='size-3.5 shrink-0' />
      )}
      <span className='min-w-0 flex-1 basis-56 leading-5'>{children}</span>
      {actions ? (
        <div className='flex shrink-0 flex-wrap items-center gap-3'>
          {actions}
        </div>
      ) : null}
    </div>
  );
}
