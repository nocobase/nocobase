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
}

/**
 * Searches keys and picks one by its key id; shows the chosen one with a way to change it. A search that answers a
 * page and a total lists further pages on request; one that answers a plain list shows it whole.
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
      setMoreFor(undefined);
      fetchPage(term, 1).then(
        (found) => {
          if (!active || id !== request.current) return;
          setFailure(undefined);
          setListed({ query: term, page: 1, ...found });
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
    setMoreFor(term);
    setFailure(undefined);
    fetchPage(term, page).then(
      (found) => {
        if (id !== request.current) return;
        setListed((current) => {
          if (!current || current.query !== term) return current;
          // An option that moved to a later page while paging is listed once.
          const seen = new Set(current.items.map((option) => option.id));
          return {
            query: term,
            page,
            total: found.total,
            items: [
              ...current.items,
              ...found.items.filter((option) => !seen.has(option.id)),
            ],
          };
        });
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
