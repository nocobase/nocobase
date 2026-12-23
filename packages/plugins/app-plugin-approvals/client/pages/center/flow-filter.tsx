/**
 * The approval filter of a list's toolbar: a button naming the chosen approval ("All approvals" when none) that opens
 * the approvals of the list with a search over their names; "All approvals" stays first while searching. A count shows only where the server gives one (`count > 0`:
 * what waits in "Waiting for me", what is unread in "Copied to me"); handled and started lists carry no totals.
 * An approval a link names but the list does not hold shows by its name from the approvals the viewer may start, or
 * as "Selected approval", never by its key.
 */
import { Check, ChevronDown, Search } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { cn } from 'cn';

import { Badge } from '#components/ui/badge';
import { Button } from '#components/ui/button';
import { Input } from '#components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '#components/ui/popover';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import { useStartableFlows } from './use-flow-options.js';

export interface ApprovalFlowOption {
  readonly key: string;
  readonly label: string;
  /** What waits or is unread in this approval; 0 shows nothing. */
  readonly count?: number;
}

export interface ApprovalFlowFilterProps {
  readonly options: readonly ApprovalFlowOption[];
  /** The chosen approval's key, `''` for all. */
  readonly value: string;
  readonly onValueChange: (value: string) => void;
  /** Draws the counts as something waiting on the viewer. */
  readonly attention?: boolean;
  /** The options are still loading, so a chosen approval missing from them may yet arrive. */
  readonly loading?: boolean;
}

export function ApprovalFlowFilter({
  options,
  value,
  onValueChange,
  attention = false,
  loading = false,
}: ApprovalFlowFilterProps): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const [open, setOpen] = useState(false);
  const [needle, setNeedle] = useState('');
  // A link can name an approval the list no longer holds; it still shows, so the filter is never lost, by its name
  // where the viewer may start it, otherwise by a translated stand-in: a key is not something to read.
  const missing =
    Boolean(value) && !options.some((option) => option.key === value);
  const { flows } = useStartableFlows({ enabled: missing && !loading });
  const all = missing
    ? [
        ...options,
        {
          key: value,
          label:
            flows?.find((flow) => flow.key === value)?.name ??
            t('center.filters.selectedApproval'),
        },
      ]
    : options;
  const selected = all.find((option) => option.key === value);
  const query = needle.trim().toLocaleLowerCase();
  const shown = query
    ? all.filter((option) => option.label.toLocaleLowerCase().includes(query))
    : all;
  const choose = (next: string): void => {
    setOpen(false);
    setNeedle('');
    if (next !== value) onValueChange(next);
  };
  const allLabel = t('center.filters.allApprovals');
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setNeedle('');
      }}
    >
      <PopoverTrigger
        render={
          <Button
            variant='outline'
            className='max-w-56 shrink-0 justify-between font-normal'
            aria-label={`${t('center.filters.approval')}: ${selected?.label ?? allLabel}`}
          />
        }
      >
        <span className='truncate'>{selected?.label ?? allLabel}</span>
        <Count count={selected?.count} attention={attention} />
        <ChevronDown data-icon='inline-end' aria-hidden />
      </PopoverTrigger>
      <PopoverContent align='start' className='w-64 gap-1 p-1.5'>
        <div className='relative p-0.5'>
          <Search
            aria-hidden
            className='pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground'
          />
          <Input
            type='search'
            autoFocus
            className='h-8 pl-8'
            value={needle}
            placeholder={t('center.filters.searchApprovals')}
            aria-label={t('center.filters.searchApprovals')}
            onChange={(event) => setNeedle(event.target.value)}
          />
        </div>
        <ul
          role='listbox'
          aria-label={t('center.filters.approval')}
          className='flex max-h-72 flex-col gap-0.5 overflow-y-auto'
        >
          {/* Always first, searching or not, so a filter can be cleared from any search. */}
          <Option
            label={allLabel}
            selected={!value}
            onSelect={() => choose('')}
          />
          {shown.map((option) => (
            <Option
              key={option.key}
              label={option.label}
              count={option.count}
              attention={attention}
              selected={option.key === value}
              onSelect={() => choose(option.key)}
            />
          ))}
          {query && !shown.length ? (
            <li className='px-2 py-1.5 text-sm text-muted-foreground'>
              {t('center.list.noMatches')}
            </li>
          ) : null}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

function Option({
  label,
  count,
  attention = false,
  selected,
  onSelect,
}: {
  label: string;
  count?: number | undefined;
  attention?: boolean;
  selected: boolean;
  onSelect: () => void;
}): ReactElement {
  return (
    <li
      role='option'
      aria-selected={selected}
      tabIndex={0}
      className={cn(
        'flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm outline-none hover:bg-accent focus-visible:bg-accent',
        selected && 'bg-accent font-medium text-accent-foreground',
      )}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelect();
        }
      }}
    >
      <span className='min-w-0 flex-1 truncate'>{label}</span>
      <Count count={count} attention={attention} />
      <Check
        aria-hidden
        className={cn('size-4 shrink-0', !selected && 'invisible')}
      />
    </li>
  );
}

function Count({
  count,
  attention,
}: {
  count: number | undefined;
  attention: boolean;
}): ReactElement | null {
  return count ? (
    <Badge
      variant={attention ? 'destructive' : 'secondary'}
      className='shrink-0 tabular-nums'
    >
      {count}
    </Badge>
  ) : null;
}
