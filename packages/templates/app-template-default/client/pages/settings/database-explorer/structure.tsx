import { copyText, useToaster } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { cn } from 'cn';
import { Check, ChevronDown, Copy } from 'lucide-react';
import {
  useEffect,
  useId,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { Button } from '#components/ui/button';

export type Translate = ReturnType<typeof useTranslation>['t'];

/** How a tag reads: a plain property, or one that changes how the row behaves (key, uniqueness, a caveat). */
export type TagTone = 'plain' | 'key' | 'caution';

/**
 * A short property beside a name or type, such as `Unique` or `Length 32`. Drawn
 * smaller and quieter than a status badge: these describe a structure, not a state.
 */
export function Tag({
  children,
  tone = 'plain',
  mono = false,
  title,
}: {
  children: ReactNode;
  tone?: TagTone;
  /** Database text, such as a type or a default expression. */
  mono?: boolean;
  title?: string;
}): ReactElement {
  return (
    <span
      title={title}
      className={cn(
        'inline-flex max-w-full items-center rounded-sm border px-1.5 text-xs leading-5 wrap-anywhere',
        mono && 'font-mono',
        tone === 'plain' && 'bg-muted/50 text-muted-foreground',
        // The tones of the shared status labels, so a key or a caveat reads the same as elsewhere.
        tone === 'key' &&
          'border-transparent bg-primary/8 text-primary dark:bg-primary/15',
        tone === 'caution' &&
          'border-transparent bg-(--status-warning-background) text-(--status-warning)',
      )}
    >
      {children}
    </span>
  );
}

/** A titled group of structure items, such as the indexes, with how many it holds. */
export function Section({
  title,
  count,
  action,
  children,
}: {
  title: string;
  count?: number;
  /** A control in the heading row, such as the copy button of a view's SQL. */
  action?: ReactNode;
  children: ReactNode;
}): ReactElement {
  const { t } = useTranslation();
  const id = useId();
  return (
    <section aria-labelledby={id} className='border-t first:border-t-0'>
      <div className='flex min-h-10 items-center justify-between gap-3 bg-muted/40 px-4 py-2'>
        <h3 id={id} className='text-xs font-semibold'>
          {title}
        </h3>
        {count === undefined ? null : (
          <span className='text-xs text-muted-foreground'>
            {t('databaseExplorer.itemCount', { count })}
          </span>
        )}
        {action}
      </div>
      {children}
    </section>
  );
}

/** The items of a `Section`, divided by rules. */
export function ItemList({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}): ReactElement {
  return (
    <ul aria-label={label} className='divide-y'>
      {children}
    </ul>
  );
}

/**
 * One structure item: its name and tags, then its definition. The definition
 * sits at the end of the line while there is room and wraps below the name in
 * a narrow panel, so neither is ever cut off.
 */
export function Item({
  name,
  tags,
  detail,
}: {
  name: ReactNode;
  tags?: ReactNode;
  detail?: ReactNode;
}): ReactElement {
  return (
    <li className='flex flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-2.5'>
      <span className='flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1'>
        <span className='min-w-0 font-mono text-sm font-medium wrap-anywhere'>
          {name}
        </span>
        {tags}
      </span>
      {detail ? (
        <span className='ml-auto min-w-0 text-right font-mono text-xs text-muted-foreground wrap-anywhere'>
          {detail}
        </span>
      ) : null}
    </li>
  );
}

/** Lines of SQL that show before the block folds. */
const FOLDED_LINES = 12;

/**
 * Read-only SQL, such as a view's definition, with a copy button. A long
 * statement folds to its first lines and scrolls; the person unfolds it in
 * place. Whitespace is kept as the database returned it.
 */
export function SqlSection({
  title,
  sql,
}: {
  title: string;
  sql: string;
}): ReactElement {
  const { t } = useTranslation();
  const toaster = useToaster();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const foldable = sql.split('\n').length > FOLDED_LINES;
  const id = useId();
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);
  const copy = (): void => {
    const failed = () =>
      toaster.show({
        type: 'error',
        title: t('databaseExplorer.sql.copyFailed'),
      });
    copyText(sql)
      .then((success) => {
        if (!success) return failed();
        setCopied(true);
        toaster.show({
          type: 'success',
          title: t('databaseExplorer.sql.copied'),
        });
      })
      .catch(failed);
  };
  return (
    <Section
      title={title}
      action={
        <Button variant='outline' size='xs' onClick={copy}>
          {copied ? <Check aria-hidden='true' /> : <Copy aria-hidden='true' />}
          {t('databaseExplorer.sql.copy')}
        </Button>
      }
    >
      <div className='p-4'>
        <pre
          id={id}
          // A folded block scrolls on its own, so it takes a Tab stop to be scrolled with the keyboard.
          tabIndex={0}
          aria-label={title}
          className={cn(
            'overflow-auto rounded-md border bg-muted/30 p-3 font-mono text-xs leading-relaxed whitespace-pre outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
            !open && 'max-h-64',
          )}
        >
          <code>{sql}</code>
        </pre>
        {foldable ? (
          <Button
            variant='ghost'
            size='xs'
            className='mt-2'
            aria-expanded={open}
            aria-controls={id}
            onClick={() => setOpen((value) => !value)}
          >
            <ChevronDown
              aria-hidden='true'
              className={cn('transition-transform', open && 'rotate-180')}
            />
            {t(`databaseExplorer.sql.${open ? 'collapse' : 'expand'}`)}
          </Button>
        ) : null}
      </div>
    </Section>
  );
}
