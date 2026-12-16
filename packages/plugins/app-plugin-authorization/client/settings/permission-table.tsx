/**
 * The building blocks of the role editor's tables, for extension tabs such as Multi-portal and Multi-app: the same
 * three-column table as Business operations (object, View with its record scope, other operations), the people-only
 * lock and the struck-through chip of a lapsed grant. Load them with `loadPermissionTable()` from
 * `@nocobase/app-plugin-authorization/client/settings`.
 */
import { UserRoundIcon } from 'lucide-react';
import { useState, type ReactElement, type ReactNode } from 'react';
import { cn } from 'cn';
import { Button } from '#components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '#components/ui/tooltip';

const ROW =
  'grid min-w-0 grid-cols-1 gap-x-4 gap-y-2 px-3 py-2.5 @min-[44rem]/permission-table:grid-cols-[minmax(10rem,14rem)_minmax(10rem,16rem)_minmax(0,1fr)]';

/** A table of objects with their View and other operations, as the role editor draws Business operations. */
export function PermissionTable({
  columns,
  children,
  empty,
  className,
}: {
  /** The three column titles, such as Business object, View · record scope and Other operations. */
  readonly columns: readonly [ReactNode, ReactNode, ReactNode];
  readonly children?: ReactNode;
  /** Shown instead of the rows when there are none. */
  readonly empty?: ReactNode;
  readonly className?: string;
}): ReactElement {
  const rows = Array.isArray(children)
    ? children.length > 0
    : Boolean(children);
  return (
    <TooltipProvider>
      <div
        data-slot='permission-table'
        className={cn(
          '@container/permission-table min-w-0 overflow-hidden rounded-lg border',
          className,
        )}
      >
        <div
          aria-hidden
          className={cn(
            ROW,
            'hidden bg-muted/40 py-2 text-xs font-medium text-muted-foreground @min-[44rem]/permission-table:grid',
          )}
        >
          <span>{columns[0]}</span>
          <span>{columns[1]}</span>
          <span>{columns[2]}</span>
        </div>
        {rows ? (
          children
        ) : (
          <p className='border-t px-3 py-6 text-center text-sm text-muted-foreground'>
            {empty}
          </p>
        )}
      </div>
    </TooltipProvider>
  );
}

/** One object of a `PermissionTable`. */
export function PermissionTableRow({
  title,
  description,
  view,
  operations,
  footer,
}: {
  readonly title: ReactNode;
  /** A line under the title, such as where the object is used. */
  readonly description?: ReactNode;
  /** The View action and its record scope. */
  readonly view?: ReactNode;
  readonly operations?: ReactNode;
  /** Lines across the row, such as a warning or the rules in effect. */
  readonly footer?: ReactNode;
}): ReactElement {
  return (
    <section data-slot='permission-table-row' className={cn(ROW, 'border-t')}>
      <div className='grid min-w-0 content-start gap-0.5'>
        <h3 className='text-sm font-semibold break-words'>{title}</h3>
        {description && (
          <div className='text-xs break-words text-muted-foreground'>
            {description}
          </div>
        )}
      </div>
      <div className='min-w-0'>{view}</div>
      <div className='flex min-w-0 flex-wrap gap-x-5 gap-y-2'>{operations}</div>
      {footer && (
        <div className='col-span-full grid min-w-0 gap-1.5'>{footer}</div>
      )}
    </section>
  );
}

/** The icon of an action only a person may take, with a tooltip showing the label and reason. */
export function HumanOnlyTag({
  label,
  title,
}: {
  readonly label: string;
  readonly title?: string;
}): ReactElement {
  const [open, setOpen] = useState(false);
  const hasDetail = Boolean(title) && title !== label;
  return (
    <Tooltip open={open} onOpenChange={setOpen}>
      <TooltipTrigger
        render={
          <button
            type='button'
            data-slot='permission-human-only'
            aria-label={label}
            onClick={() => setOpen((shown) => !shown)}
            className='-ml-0.5 inline-flex size-5 shrink-0 cursor-help items-center justify-center rounded text-muted-foreground/80 transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring'
          />
        }
      >
        <UserRoundIcon aria-hidden className='size-3.5' />
      </TooltipTrigger>
      <TooltipContent
        className={hasDetail ? 'flex-col items-start gap-0.5' : undefined}
      >
        <span className={hasDetail ? 'font-medium' : undefined}>{label}</span>
        {hasDetail && <span className='opacity-90'>{title}</span>}
      </TooltipContent>
    </Tooltip>
  );
}

/** A grant that names something no longer declared: struck through, tagged and removable. */
export function LapsedGrantChip({
  label,
  tag,
  removeLabel,
  onRemove,
}: {
  readonly label: ReactNode;
  /** The tag, such as "Lapsed". */
  readonly tag: string;
  readonly removeLabel?: string;
  /** Absent when the grant cannot be removed here, such as a read-only role. */
  readonly onRemove?: (() => void) | undefined;
}): ReactElement {
  return (
    <span
      data-slot='permission-lapsed-grant'
      className='inline-flex min-w-0 flex-wrap items-center gap-1.5 rounded-md border border-dashed border-amber-500/50 bg-background px-2 py-1 text-sm'
    >
      <span className='min-w-0 break-words text-muted-foreground line-through'>
        {label}
      </span>
      <span className='rounded bg-amber-500/10 px-1.5 text-xs leading-5 text-amber-800 dark:text-amber-300'>
        {tag}
      </span>
      {onRemove && removeLabel && (
        <Button
          type='button'
          variant='link'
          size='xs'
          className='h-auto p-0 text-xs'
          onClick={onRemove}
        >
          {removeLabel}
        </Button>
      )}
    </span>
  );
}
