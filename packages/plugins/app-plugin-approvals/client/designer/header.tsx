/**
 * The top of a version's page (ui.md 5.3): the approval's mark and name, the version shown with its state and a menu
 * to switch versions, what the page lets this person do, the category, and the page's actions; under it, the note on
 * a locked version. Approvals Pro fills the same places with its editors and actions.
 */
import { cn } from 'cn';
import { Check, ChevronDown, Lock, TriangleAlert } from 'lucide-react';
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
import { useApprovalFlowsTranslation } from '../lib/i18n.js';
import { versionStatusLabel } from './version-status.js';
import type { ApprovalVersionView } from '../../shared/management-views.js';

export interface DesignerHeaderLayoutProps {
  readonly icon: ReactNode;
  readonly title: ReactNode;
  /** Beside the title: the version, and what the page lets this person do. */
  readonly badges?: ReactNode;
  /** Under the title, such as the category. Without it the title is centered on the icon. */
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
    <header
      className={cn(
        'flex flex-wrap gap-x-4 gap-y-3',
        meta ? 'items-start' : 'items-center',
      )}
    >
      {icon}
      <div className='min-w-0 flex-1'>
        <div className='flex flex-wrap items-center gap-2'>
          {title}
          {badges}
        </div>
        {meta ? (
          <div className='mt-1 flex min-h-6 flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground'>
            {meta}
          </div>
        ) : null}
      </div>
      {actions ? (
        <div className='flex flex-wrap items-center justify-end gap-2 max-md:w-full'>
          {actions}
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
    <h1 className='truncate py-0.5 text-2xl font-semibold tracking-tight max-md:text-xl'>
      {children}
    </h1>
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
            variant='outline'
            size='sm'
            aria-label={t('admin.review.switch')}
            className='h-7 gap-1.5 rounded-full px-2.5 text-xs font-medium'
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
        <span>V{versionNo}</span>
        <span className='text-muted-foreground'>—</span>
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
        <ChevronDown aria-hidden className='size-3.5 text-muted-foreground' />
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
      className={cn(
        'flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border px-3 py-1.5 text-xs',
        warning
          ? 'border-(--status-warning)/30 bg-(--status-warning-background)/60 text-foreground'
          : 'border-border/70 bg-muted/50 text-muted-foreground',
      )}
    >
      {warning ? (
        <TriangleAlert
          aria-hidden
          className='size-3.5 shrink-0 text-(--status-warning)'
        />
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
