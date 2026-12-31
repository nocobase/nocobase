import { useTranslation } from '@nocobase/i18n/client';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactElement,
} from 'react';

import { Button } from '#components/ui/button';
import { Input } from '#components/ui/input';
import { API_KEYS_NAMESPACE } from '../namespace.js';

export interface KeyOption {
  readonly id: string;
  readonly title: string;
  readonly description?: string;
}

/** One page of options, with how many match in all. */
export interface KeyOptionPage {
  readonly items: readonly KeyOption[];
  readonly total: number;
}

interface Listed {
  /** The search the list is for, so a stale list is never shown for a new one. */
  readonly query: string;
  readonly items: readonly KeyOption[];
  readonly total: number;
  readonly page: number;
  /** How many options the first page answered; a shorter page is the last one. */
  readonly size: number;
}

/** Appends `next` to `items`, listing an option that moved between pages once. */
function merge(
  items: readonly KeyOption[],
  next: readonly KeyOption[],
): readonly KeyOption[] {
  const seen = new Set(items.map((option) => option.id));
  return [...items, ...next.filter((option) => !seen.has(option.id))];
}

/**
 * Searches keys and picks one by its key id; shows the chosen one with a way to change it. A search that answers a
 * page and a total lists further pages on request; one that answers a plain list shows it whole. When the last page
 * leaves a gap, because keys were added while paging, the pages listed so far are read again so the list can always
 * be loaded to its end.
 */
export function KeyOptionPicker({
  value,
  onChange,
  search,
  resolve,
  label,
}: {
  readonly value: string;
  readonly onChange: (id: string | undefined) => void;
  readonly search: (
    query: string,
    page: number,
  ) => Promise<readonly KeyOption[] | KeyOptionPage>;
  /** The option chosen, by its id, however far down the list it is. */
  readonly resolve?: (id: string) => Promise<KeyOption | undefined>;
  readonly label: string;
}): ReactElement {
  const { t } = useTranslation(API_KEYS_NAMESPACE);
  const [query, setQuery] = useState('');
  const term = query.trim();
  const [listed, setListed] = useState<Listed>();
  // A failure and a next page being loaded belong to the search they were for.
  const [failure, setFailure] = useState<{
    readonly query: string;
    readonly more: boolean;
  }>();
  const [moreFor, setMoreFor] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  const [chosen, setChosen] = useState<KeyOption>();
  // A new search drops the list at once: coming back to an earlier one waits for its first page again.
  const [listedFor, setListedFor] = useState(term);
  if (listedFor !== term) {
    setListedFor(term);
    setListed(undefined);
    setMoreFor(undefined);
  }
  // Only the latest request may change the list.
  const request = useRef(0);
  const failed = failure?.query === term ? failure : undefined;
  const loadingMore = moreFor === term;

  const fetchPage = useCallback(
    async (text: string, page: number): Promise<KeyOptionPage> => {
      const found = await search(text, page);
      return 'items' in found ? found : { items: found, total: found.length };
    },
    [search],
  );

  useEffect(() => {
    if (value) return;
    const id = ++request.current;
    let active = true;
    // Searching waits for a pause in typing, so each keystroke does not send a request.
    const timer = setTimeout(() => {
      // This first page outdates any next page still on its way, which can no longer clear its own loading state.
      setMoreFor(undefined);
      fetchPage(term, 1).then(
        (found) => {
          if (!active || id !== request.current) return;
          setFailure(undefined);
          setListed({
            query: term,
            page: 1,
            size: found.items.length,
            ...found,
          });
        },
        () => {
          if (!active || id !== request.current) return;
          setFailure({ query: term, more: false });
        },
      );
    }, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [fetchPage, term, value, attempt]);

  const loadMore = (): void => {
    if (!listed || listed.query !== term || loadingMore) return;
    const id = ++request.current;
    const page = listed.page + 1;
    const { size } = listed;
    const load = async (): Promise<Listed | undefined> => {
      const next = await fetchPage(term, page);
      const items = merge(listed.items, next.items);
      if (next.items.length >= size && next.items.length > 0)
        return { query: term, page, size, total: next.total, items };
      if (items.length >= next.total)
        return { query: term, page, size, total: items.length, items };
      // The last page left a gap: read the listed pages again, in order, for a list without one.
      let fresh: readonly KeyOption[] = [];
      for (let number = 1; number <= page; number++) {
        if (id !== request.current) return undefined;
        const again = await fetchPage(term, number);
        fresh = merge(fresh, again.items);
        if (again.items.length < size || again.items.length === 0)
          return {
            query: term,
            page: number,
            size,
            total: fresh.length,
            items: fresh,
          };
        if (number === page)
          return { query: term, page, size, total: again.total, items: fresh };
      }
      return undefined;
    };
    setMoreFor(term);
    setFailure(undefined);
    load().then(
      (next) => {
        if (id !== request.current || !next) return;
        setListed(next);
        setMoreFor(undefined);
      },
      () => {
        if (id !== request.current) return;
        setFailure({ query: term, more: true });
        setMoreFor(undefined);
      },
    );
  };

  // The option chosen is named even when no search lists it, such as one opened from a link or set by default.
  useEffect(() => {
    if (!value || !resolve) return;
    let active = true;
    resolve(value).then(
      (found) => {
        if (active && found) setChosen(found);
      },
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [value, resolve]);

  if (value) {
    const named = chosen?.id === value ? chosen : undefined;
    return (
      <div className='flex flex-wrap items-center gap-2 text-sm'>
        <span className='text-muted-foreground'>{label}</span>
        <span className='font-medium'>{named?.title ?? value}</span>
        {named?.description ? (
          <span className='text-muted-foreground'>{named.description}</span>
        ) : null}
        <Button
          type='button'
          size='sm'
          variant='outline'
          onClick={() => onChange(undefined)}
        >
          {t('check.change')}
        </Button>
      </div>
    );
  }
  const current = listed?.query === term ? listed : undefined;
  return (
    <div className='grid max-w-md gap-2'>
      <Input
        value={query}
        placeholder={t('check.search')}
        aria-label={label}
        onChange={(event) => setQuery(event.target.value)}
      />
      {failed ? (
        <p
          role='alert'
          className='flex flex-wrap items-center gap-2 px-2 text-sm text-destructive'
        >
          {t('common.loadFailed')}
          <Button
            type='button'
            size='sm'
            variant='ghost'
            onClick={() => {
              if (failed.more) loadMore();
              else {
                setFailure(undefined);
                setAttempt((n) => n + 1);
              }
            }}
          >
            {t('common.retry')}
          </Button>
        </p>
      ) : null}
      <ul className='grid max-h-72 gap-1 overflow-y-auto'>
        {(current?.items ?? []).map((option) => (
          <li key={option.id}>
            <button
              type='button'
              className='w-full rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted'
              onClick={() => {
                setChosen(option);
                onChange(option.id);
              }}
            >
              <span className='font-medium'>{option.title}</span>
              {option.description ? (
                <span className='ml-2 text-muted-foreground'>
                  {option.description}
                </span>
              ) : null}
            </button>
          </li>
        ))}
        {current && current.items.length === 0 ? (
          <li className='px-2 text-sm text-muted-foreground'>
            {t('check.none')}
          </li>
        ) : null}
        {current && current.items.length < current.total ? (
          <li className='border-t pt-1'>
            <Button
              type='button'
              variant='ghost'
              size='sm'
              className='w-full'
              disabled={loadingMore}
              onClick={loadMore}
            >
              {loadingMore
                ? t('check.loading')
                : t('check.loadMore', {
                    shown: current.items.length,
                    total: current.total,
                  })}
            </Button>
          </li>
        ) : null}
      </ul>
    </div>
  );
}
