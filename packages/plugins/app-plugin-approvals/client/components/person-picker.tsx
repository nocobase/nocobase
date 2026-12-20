import { useQuery } from '@tanstack/react-query';
import { cn } from 'cn';
import { Check } from 'lucide-react';
import { useEffect, useState, type ReactElement, type ReactNode } from 'react';

import { Button } from '#components/ui/button';
import { Input } from '#components/ui/input';
import { Spinner } from '#components/ui/spinner';
import { useApprovalApi } from '#hooks/use-approval-api';
import type { PersonRef } from '#lib/api';
import { useApprovalFlowsTranslation } from '#lib/i18n';

/**
 * What tells a person apart from others with the same name: the account name for callers who may already see accounts,
 * otherwise the user ID every caller already receives. Each namesake can be chosen; the person choosing checks the ID.
 * The email, department and account stay hidden from callers who may not see them.
 */
const personHint = (
  person: PersonRef,
  t: ReturnType<typeof useApprovalFlowsTranslation>['t'],
): string | undefined =>
  person.username ??
  (person.ambiguous ? t('center.picker.userId', { id: person.id }) : undefined);

/** Where a picker finds people other than the people lookup, such as an extension's own candidates. */
export interface PersonSource {
  /** Distinguishes this source's cached results. */
  readonly key: string;
  readonly find: (q: string) => Promise<PersonRef[]>;
  /** Lists nobody until a name is typed. */
  readonly needsText?: boolean;
}

export interface PersonPickerProps {
  value: readonly PersonRef[];
  onChange: (people: PersonRef[]) => void;
  multiple?: boolean;
  exclude?: readonly string[];
  id?: string;
  approvalKey?: string | undefined;
  /** Disabled people too, marked as such. */
  withDisabled?: boolean;
  /** Searches here instead of the people lookup. */
  source?: PersonSource;
  /** What an extension shows beside a person in the list, such as a badge. */
  marker?: (person: PersonRef) => ReactNode;
  /** What an extension says about a chosen person, above the list. */
  notice?: (person: PersonRef) => ReactNode;
}

/** Picks one or several people by name (transfer, fields, and extensions' own pickers). */
export function PersonPicker({
  value,
  onChange,
  multiple = false,
  exclude = [],
  id,
  approvalKey,
  withDisabled = false,
  source,
  marker,
  notice,
}: PersonPickerProps): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const api = useApprovalApi();
  const [text, setText] = useState('');
  const [q, setQ] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setQ(text.trim()), 250);
    return () => clearTimeout(timer);
  }, [text]);
  const searching = !source?.needsText || q !== '';
  const { data, isFetching, isError } = useQuery({
    queryKey: [
      'approvalFlows',
      source?.key ?? 'people',
      q,
      withDisabled,
      approvalKey,
    ],
    queryFn: (): Promise<PersonRef[]> =>
      source
        ? source.find(q)
        : api.people(q || undefined, withDisabled, approvalKey),
    enabled: searching,
    staleTime: 30_000,
  });
  const people = (data ?? []).filter((person) => !exclude.includes(person.id));
  // A chosen person as the latest results know them: someone who has meanwhile become a namesake shows their ID too.
  const latest = (person: PersonRef): PersonRef =>
    people.find((entry) => entry.id === person.id) ?? person;
  const selected = new Set(value.map((person) => person.id));
  const toggle = (person: PersonRef) => {
    if (!multiple) return onChange([person]);
    onChange(
      selected.has(person.id)
        ? value.filter((entry) => entry.id !== person.id)
        : [...value, person],
    );
  };
  return (
    <div className='space-y-2'>
      <Input
        id={id}
        value={text}
        placeholder={t('center.picker.search')}
        onChange={(event) => setText(event.target.value)}
      />
      {notice
        ? value.map((person) => {
            const said = notice(person);
            return said ? (
              <p
                key={`notice-${person.id}`}
                className='rounded-md bg-(--status-warning-background) px-2.5 py-1.5 text-xs text-(--status-warning)'
                data-slot='approval-picked-notice'
              >
                {said}
              </p>
            ) : null;
          })
        : null}
      {value
        .map(latest)
        .filter((person) => person.ambiguous)
        .map((person) => (
          <p
            key={person.id}
            className='rounded-md bg-(--status-warning-background) px-2.5 py-1.5 text-xs text-(--status-warning)'
            data-slot='approval-picked-namesake'
          >
            {t('center.picker.namesakeNotice', { name: person.nickname })}
          </p>
        ))}
      {value.length ? (
        <p className='text-xs text-muted-foreground'>
          {t('center.picker.selected', {
            names: value
              .map((person) => {
                const hint = personHint(latest(person), t);
                return hint
                  ? t('center.picker.withUsername', {
                      name: person.nickname,
                      username: hint,
                    })
                  : person.nickname;
              })
              .join(t('center.people.separator')),
          })}
        </p>
      ) : null}
      <div
        role='group'
        aria-label={t('admin.fieldDesigner.personPicker')}
        className='max-h-48 overflow-y-auto rounded-md border'
      >
        {!searching ? (
          <p className='p-3 text-sm text-muted-foreground'>
            {t('center.picker.typeToSearch')}
          </p>
        ) : isFetching && !data ? (
          <div className='flex justify-center p-3'>
            <Spinner />
          </div>
        ) : isError ? (
          <p className='p-3 text-sm text-destructive'>
            {t('center.picker.failed')}
          </p>
        ) : people.length === 0 ? (
          <p className='p-3 text-sm text-muted-foreground'>
            {t('center.picker.none')}
          </p>
        ) : (
          people.map((person) => (
            <Button
              key={person.id}
              type='button'
              variant='ghost'
              aria-pressed={selected.has(person.id)}
              className={cn(
                'h-auto w-full justify-between rounded-none px-3 py-2 text-left font-normal whitespace-normal',
                selected.has(person.id) && 'bg-muted',
              )}
              onClick={() => toggle(person)}
            >
              <span className='flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5'>
                {person.nickname}
                {personHint(person, t) ? (
                  <>
                    {' '}
                    <span className='ml-1 text-xs text-muted-foreground'>
                      {personHint(person, t)}
                    </span>
                  </>
                ) : null}
                {person.ambiguous && !person.username ? (
                  <span className='text-xs text-muted-foreground'>
                    {t('center.picker.namesakeTag')}
                  </span>
                ) : null}
                {marker?.(person)}
                {person.disabled ? (
                  <span className='text-xs text-muted-foreground'>
                    {t('center.picker.disabled')}
                  </span>
                ) : null}
              </span>
              {selected.has(person.id) ? (
                <Check aria-hidden className='size-4' />
              ) : null}
            </Button>
          ))
        )}
      </div>
    </div>
  );
}
