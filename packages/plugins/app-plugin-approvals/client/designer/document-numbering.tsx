/**
 * The document number of the approval display (ui.md 5.8), shared by the Approvals Pro designer and the community
 * version page: the format with placeholders to insert, what is wrong with it as it is typed, and an example with when
 * its sequence restarts. The example is worked out here and takes no number.
 */
import { Plus } from 'lucide-react';
import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
} from 'react';

import { Button } from '#components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '#components/ui/card';
import { Input } from '#components/ui/input';
import { useApprovalFlowsTranslation } from '../lib/i18n.js';
import {
  browserTimeZone,
  numberingPlaceholder as placeholder,
  numberingProblemText,
  SAMPLE_DATE,
  sampleDocumentNo,
} from '../lib/numbering.js';
import {
  DEFAULT_SEQUENCE,
  NUMBERING_DATES,
  parseNumbering,
} from '../../shared/definition.js';

/** Where to insert at `cursor`: after the placeholder it is in, which stays whole. */
function insertAt(format: string, cursor: number): number {
  for (const { index, 0: token } of format.matchAll(/\{\{[^{}]*\}\}/g))
    if (index < cursor && cursor < index + token.length)
      return index + token.length;
  return cursor;
}

export function DocumentNumbering({
  value,
  timeZone = browserTimeZone(),
  canDesign,
  onChange,
}: {
  readonly value: string;
  /** The zone the application works out the dates in. */
  readonly timeZone?: string | undefined;
  readonly canDesign: boolean;
  /** An invalid format is kept in the draft too, where the check stops the version from being used. */
  readonly onChange: (value: string) => void;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState<string>();
  /** Where the cursor was last, since inserting works from a button; the end before the field was entered. */
  const cursor = useRef<number>(undefined);
  /** Where the cursor goes once an inserted placeholder is shown. */
  const caret = useRef<number>(undefined);
  const shown = editing ?? value;
  const { numbering, problem } = shown
    ? parseNumbering(shown)
    : { numbering: undefined, problem: undefined };

  useLayoutEffect(() => {
    if (caret.current === undefined) return;
    input.current?.focus();
    input.current?.setSelectionRange(caret.current, caret.current);
    cursor.current = caret.current;
    caret.current = undefined;
  }, [shown]);

  const commit = (next: string) => {
    setEditing(undefined);
    if (next.trim() !== value) onChange(next.trim());
  };
  const insert = (name: string) => {
    const token = placeholder(name);
    // Only adds: a date someone typed is never replaced, nor is selected text.
    const at = insertAt(shown, cursor.current ?? shown.length);
    caret.current = at + token.length;
    // Written to the draft when the field is left, like typed text.
    setEditing(shown.slice(0, at) + token + shown.slice(at));
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h3>{t('admin.display.numbering.title')}</h3>
        </CardTitle>
        <CardDescription>{t('admin.display.numbering.hint')}</CardDescription>
      </CardHeader>
      <CardContent className='grid gap-3'>
        {canDesign ? (
          <>
            <Input
              ref={input}
              aria-label={t('admin.display.numbering.title')}
              aria-invalid={problem ? true : undefined}
              aria-describedby={shown ? id : undefined}
              value={shown}
              placeholder={`CG-${placeholder('YYYYMM')}-${placeholder(DEFAULT_SEQUENCE)}`}
              autoComplete='off'
              spellCheck={false}
              onChange={(event) => setEditing(event.target.value)}
              onSelect={(event) => {
                cursor.current =
                  event.currentTarget.selectionEnd ?? shown.length;
              }}
              onBlur={() => commit(shown)}
            />
            <div className='flex flex-wrap items-center gap-1.5'>
              <span className='text-xs text-muted-foreground'>
                {t('admin.display.insertLabel')}
              </span>
              {NUMBERING_DATES.map((date) => (
                <Button
                  key={date}
                  size='xs'
                  variant='outline'
                  disabled={shown.includes(placeholder(date))}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => insert(date)}
                >
                  <Plus aria-hidden />
                  {t(`admin.display.numbering.date.${date}`)}
                </Button>
              ))}
              <Button
                size='xs'
                variant='outline'
                disabled={/\{\{0+\}\}/.test(shown)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => insert(DEFAULT_SEQUENCE)}
              >
                <Plus aria-hidden />
                {t('admin.display.numbering.sequence')}
              </Button>
            </div>
            <p className='text-xs text-muted-foreground'>
              {t('admin.display.numbering.dateHint', {
                date: placeholder(SAMPLE_DATE),
              })}
            </p>
          </>
        ) : shown ? (
          <p className='rounded-lg border px-3 py-2 text-sm break-all'>
            {shown}
          </p>
        ) : null}
        {problem ? (
          <p id={id} role='alert' className='text-sm text-destructive'>
            {numberingProblemText(t, problem)}
          </p>
        ) : numbering ? (
          <div id={id} className='grid gap-1'>
            <p className='text-sm break-all'>
              <span className='text-muted-foreground'>
                {t('admin.display.example')}
              </span>{' '}
              {sampleDocumentNo(shown, timeZone)}
            </p>
            <p className='text-xs text-muted-foreground'>
              {t(`admin.display.numbering.reset.${numbering.reset}`)}
              {numbering.reset === 'never'
                ? null
                : ' ' + t('admin.display.numbering.timeZone', { timeZone })}
            </p>
          </div>
        ) : (
          <p className='text-sm text-muted-foreground'>
            {t('admin.display.numbering.off')}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
