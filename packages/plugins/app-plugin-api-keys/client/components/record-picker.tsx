import type { KeyScopeRecordsProps } from '@nocobase/app-plugin-authorization/client/settings';
import { useTranslation } from '@nocobase/i18n/client';
import { ChevronDownIcon } from 'lucide-react';
import { useCallback, useEffect, useState, type ReactElement } from 'react';

import { Checkbox } from '#components/ui/checkbox';
import { Input } from '#components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '#components/ui/popover';
import type { KeyScopeObject } from '../../shared/scopes.js';
import { useApiKeysApi } from '../lib/api.js';
import { API_KEYS_NAMESPACE } from '../namespace.js';

/**
 * The one record picker of a key, for both ways a key is limited to records: the records of a business (`business`),
 * all of them (`undefined`) or the ones picked, and the records a system key's data scope is set to (`scope`), only
 * ever the ones picked, from those the person giving the key can see through that action; the server checks every one
 * again when the key is saved. Read-only, it only says which.
 */
export function RecordPicker({
  business: givenBusiness,
  scope,
  value,
  onChange,
  readOnly = false,
  load: givenLoad,
  allowAll: givenAllowAll = true,
  id,
  invalid = false,
  describedBy,
}: {
  /** The business whose record source lists the records; not needed with `scope`. */
  readonly business?: string;
  /** A system key's data scope set to "Selected records": the records come from the scope's own listing. */
  readonly scope?: Omit<
    KeyScopeRecordsProps,
    'value' | 'onChange' | 'readOnly'
  >;
  readonly value: readonly string[] | undefined;
  readonly onChange?: (next: readonly string[] | undefined) => void;
  readonly readOnly?: boolean;
  /** Where the records come from, a page at a time; the business's record source, unpaged, by default. */
  readonly load?: (
    search: string | undefined,
    page: number,
  ) => Promise<{ records: KeyScopeObject[]; hasMore: boolean }>;
  /** Offers "All records"; off where only chosen records may be given. */
  readonly allowAll?: boolean;
  /** The id of the button that opens the picker. */
  readonly id?: string;
  /** Marks the picker as failing validation; `describedBy` names its error message. */
  readonly invalid?: boolean;
  readonly describedBy?: string;
}): ReactElement {
  const { t } = useTranslation(API_KEYS_NAMESPACE);
  const api = useApiKeysApi();
  const scopeResource = scope?.resource.id;
  const scopeAction = scope?.action;
  const scopeSlot = scope?.scope;
  const scopeLoad = useCallback(
    (search: string | undefined, page: number) =>
      api.scopeRecords({
        resource: scopeResource ?? '',
        action: scopeAction ?? '',
        scope: scopeSlot ?? '',
        page,
        ...(search ? { search } : {}),
      }),
    [api, scopeResource, scopeAction, scopeSlot],
  );
  const load = givenLoad ?? (scope ? scopeLoad : undefined);
  // A data scope is only ever limited to chosen records.
  const allowAll = scope ? false : givenAllowAll;
  const business =
    givenBusiness ??
    (scope ? `${scope.resource.id}.${scope.action}.${scope.scope}` : '');
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  // The pages loaded for one search: a page is added only once it arrives, so none is skipped or added twice. Opened
  // again or searched anew, the listing starts over from the first page.
  const [opened, setOpened] = useState(0);
  const query = `${String(opened)}:${search.trim()}`;
  const [listing, setListing] = useState<{
    readonly query: string;
    readonly records: readonly KeyScopeObject[];
    readonly pages: number;
    readonly hasMore: boolean;
  }>();
  const [loadingQuery, setLoadingQuery] = useState<string>();
  const current = listing?.query === query ? listing : undefined;
  const records = current?.records;
  const hasMore = current?.hasMore ?? false;
  const loading = loadingQuery === query;
  const fetchPage = useCallback(
    (text: string | undefined, page: number) =>
      (
        load ??
        (async (value: string | undefined) => ({
          records: await api.objects(business, value),
          hasMore: false,
        }))
      )(text, page),
    [api, business, load],
  );
  useEffect(() => {
    if (!open) return;
    let active = true;
    const timer = setTimeout(() => {
      setLoadingQuery(query);
      fetchPage(search.trim() || undefined, 1).then(
        (found) => {
          if (!active) return;
          setListing({
            query,
            records: found.records,
            pages: 1,
            hasMore: found.hasMore,
          });
          setLoadingQuery(undefined);
        },
        () => {
          if (!active) return;
          setListing({ query, records: [], pages: 0, hasMore: false });
          setLoadingQuery(undefined);
        },
      );
    }, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [fetchPage, search, open, query]);
  const more = (): void => {
    if (loading || !current?.hasMore) return;
    const asked = current;
    setLoadingQuery(query);
    fetchPage(search.trim() || undefined, asked.pages + 1).then(
      (found) => {
        setListing((latest) =>
          latest?.query === asked.query && latest.pages === asked.pages
            ? {
                query: asked.query,
                records: [...asked.records, ...found.records],
                pages: asked.pages + 1,
                hasMore: found.hasMore,
              }
            : latest,
        );
        setLoadingQuery(undefined);
      },
      () => setLoadingQuery(undefined),
    );
  };
  const label =
    value === undefined
      ? t('create.allRecords')
      : value.length
        ? t('create.selectedRecords', { count: value.length })
        : t('create.noneSelected');
  const trigger = (
    <span
      data-slot='api-key-records'
      className={
        value !== undefined && !value.length
          ? 'text-destructive'
          : 'text-foreground'
      }
    >
      {label}
    </span>
  );
  return (
    <span className='inline-flex min-w-0 flex-wrap items-center gap-1.5 text-xs text-muted-foreground'>
      {t('create.records')}
      {readOnly || !onChange ? (
        trigger
      ) : (
        <Popover
          open={open}
          onOpenChange={(next: boolean) => {
            // Each opening lists from the first page again.
            if (next) setOpened((count) => count + 1);
            setOpen(next);
          }}
        >
          <PopoverTrigger
            id={id}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            className='inline-flex items-center gap-0.5 rounded-full border bg-background px-2 leading-5 outline-none hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20'
          >
            {trigger}
            <ChevronDownIcon aria-hidden className='size-3' />
          </PopoverTrigger>
          <PopoverContent align='start' className='grid w-72 gap-2'>
            {allowAll ? (
              <label className='flex items-center gap-2 text-sm'>
                <Checkbox
                  checked={value === undefined}
                  onCheckedChange={(on: boolean) =>
                    onChange(on ? undefined : [])
                  }
                />
                {t('create.useAll')}
              </label>
            ) : null}
            <Input
              value={search}
              placeholder={t('create.searchRecords')}
              aria-label={t('create.searchRecords')}
              onChange={(event) => setSearch(event.target.value)}
            />
            <div className='grid max-h-56 gap-1 overflow-y-auto'>
              {records === undefined ? null : records.length === 0 ? (
                <p className='text-sm text-muted-foreground'>
                  {t('create.noRecords')}
                </p>
              ) : (
                records.map((record) => {
                  const picked = value?.includes(record.id) ?? false;
                  return (
                    <label
                      key={record.id}
                      className='flex min-w-0 items-start gap-2 text-sm'
                    >
                      <Checkbox
                        checked={picked}
                        onCheckedChange={(on: boolean) => {
                          const current = value ?? [];
                          onChange(
                            on
                              ? [...current, record.id]
                              : current.filter((id) => id !== record.id),
                          );
                        }}
                      />
                      <span className='min-w-0'>
                        <span className='block break-words'>
                          {record.title}
                        </span>
                        {record.description ? (
                          <span className='block text-xs text-muted-foreground'>
                            {record.description}
                          </span>
                        ) : null}
                      </span>
                    </label>
                  );
                })
              )}
              {hasMore ? (
                <button
                  type='button'
                  disabled={loading}
                  className='justify-self-start text-xs text-primary hover:underline disabled:opacity-50'
                  onClick={more}
                >
                  {t('create.moreRecords')}
                </button>
              ) : null}
            </div>
          </PopoverContent>
        </Popover>
      )}
    </span>
  );
}

/** `RecordPicker` for a system key's data scope, in the shape the permission table's `scopeRecords` passes. */
export function ScopeRecordPicker(props: KeyScopeRecordsProps): ReactElement {
  return (
    <RecordPicker
      scope={props}
      value={props.value}
      readOnly={props.readOnly}
      onChange={(next) => props.onChange(next ?? [])}
    />
  );
}
