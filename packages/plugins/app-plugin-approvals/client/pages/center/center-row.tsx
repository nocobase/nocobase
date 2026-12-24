/** One line of an approval center list: a task, a copy or a document of one's own, all drawn alike. */
import { cn } from 'cn';
import { FileCheck } from 'lucide-react';
import { Children, createElement, type ReactElement } from 'react';

import { StatusBadge } from '#components/status-badge';
import { Badge } from '#components/ui/badge';
import { Checkbox } from '#components/ui/checkbox';
import type { TaskTime } from '#extensions/nocobase-task-center-ui/index';
import { approvalIcon } from '#lib/approval-icons';
import { formatPeople, formatShownValue, formatValue } from '#lib/format';
import { useApprovalFlowsTranslation, type Translate } from '#lib/i18n';
import { documentStatusKey } from '../../../shared/document-status.js';
import type { CenterRowData } from './row-data.js';

/** The business fields the approval is configured to summarize, on one line; whose it is stands before them. */
function summaryLine(t: Translate, row: CenterRowData): string {
  const { document } = row;
  const parts: string[] = [];
  const add = (label: string, value: string): void => {
    if (value) parts.push(t('center.list.field', { label, value }));
  };
  if (!row.mine && document.initiator)
    add(t('center.list.applicant'), formatPeople(t, [document.initiator]).text);
  for (const [name, value] of Object.entries(document.summary)) {
    if (value === null || value === undefined || value === '') continue;
    const display = document.summaryDisplay?.[name];
    add(
      document.summaryTitles[name] ?? name,
      display ? formatShownValue(t, display, value) : formatValue(t, value),
    );
  }
  if (!parts.length && document.currentNodeName)
    add(t('center.info.current'), document.currentNodeName);
  return parts.join(' · ');
}

export function CenterRow({
  row,
  selected,
  time,
  batch,
  onOpen,
  onPreload,
}: {
  row: CenterRowData;
  selected: boolean;
  time: (value: string) => TaskTime;
  /** In batch mode, whether the row is checked. */
  batch?: { readonly checked: boolean; readonly onToggle: () => void };
  onOpen: () => void;
  onPreload: () => void;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const { document } = row;
  const summary = summaryLine(t, row);
  const when = row.time ? time(row.time) : undefined;
  return (
    <li
      data-row={row.key}
      data-document={document.id}
      className={cn(
        'group relative flex items-start gap-2.5 px-3.5 py-3 transition-colors hover:bg-accent/30',
        selected && 'bg-accent/45 hover:bg-accent/45',
        batch?.checked && !selected && 'bg-primary/5',
      )}
      onPointerOver={onPreload}
      onFocusCapture={onPreload}
    >
      {selected ? (
        <span
          aria-hidden
          className='absolute inset-y-0 left-0 w-[3px] bg-primary'
        />
      ) : null}
      {batch ? (
        <Checkbox
          className='relative z-10 mt-0.5'
          checked={batch.checked}
          disabled={!row.batch}
          aria-label={document.title}
          title={row.batch ? undefined : t('center.batch.needsDocument')}
          onCheckedChange={batch.onToggle}
        />
      ) : null}
      <div className='flex min-w-0 flex-1 flex-col gap-1'>
        <div className='flex items-center gap-2'>
          {row.unread ? (
            <span
              role='img'
              aria-label={t('center.list.unread')}
              className='size-1.5 shrink-0 rounded-full bg-primary'
            />
          ) : null}
          {/* The title's target covers the whole row; the checkbox stands above it. */}
          <button
            type='button'
            className={cn(
              'min-w-0 flex-1 truncate text-left text-sm outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset',
              selected || row.unread ? 'font-semibold' : 'font-medium',
            )}
            aria-current={selected ? 'true' : undefined}
            onClick={onOpen}
          >
            {document.title}
          </button>
          {row.status ? (
            <Badge
              variant={row.status.alert ? 'destructive' : 'secondary'}
              className='rounded-md px-1.5 text-[11px]'
            >
              {row.status.label}
            </Badge>
          ) : row.overdue ? (
            <Badge
              variant='destructive'
              className='rounded-md px-1.5 text-[11px]'
            >
              {t('center.statusTabs.overdue')}
            </Badge>
          ) : document.pluginDraft ? (
            <Badge
              variant='secondary'
              className='rounded-md px-1.5 text-[11px]'
            >
              {t('center.list.toSubmit')}
            </Badge>
          ) : (
            <StatusBadge
              status={documentStatusKey(document)}
              className='rounded-md px-1.5 text-[11px]'
            />
          )}
        </div>
        {summary ? (
          <p
            className='truncate text-xs text-muted-foreground'
            data-slot='approval-row-summary'
          >
            {summary}
          </p>
        ) : null}
        {/* One line: every part is as high as the approval's tag and centered in it. */}
        <div className='grid h-5 grid-cols-[9.5rem_minmax(0,1fr)_auto] items-center gap-2 text-[11px] leading-5 text-muted-foreground'>
          <span className='flex min-w-0'>
            <span className='inline-flex h-5 max-w-full items-center gap-1 rounded bg-muted px-1.5'>
              {createElement(approvalIcon(document.icon) ?? FileCheck, {
                className: 'size-3 shrink-0',
                'aria-hidden': true,
              })}
              <span className='truncate'>{document.name}</span>
            </span>
          </span>
          <span className='flex min-w-0 items-center gap-1'>
            {/* The number keeps its width; whom the task is handled for gives way. A monospaced font would sit higher than its
                neighbors. */}
            <span className='max-w-full shrink-0 truncate tabular-nums'>
              #{document.id}
            </span>
            {row.actingFor ? (
              <span className='truncate text-primary'>
                · {t('center.list.actingFor', { name: row.actingFor })}
              </span>
            ) : null}
            {Children.toArray(row.badges)}
          </span>
          {when ? (
            <time
              dateTime={row.time ?? undefined}
              className='shrink-0 whitespace-nowrap tabular-nums'
            >
              {when.relative}
            </time>
          ) : null}
        </div>
      </div>
    </li>
  );
}
