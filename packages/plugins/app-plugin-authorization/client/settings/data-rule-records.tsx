import { useEffect, useState, type ReactElement } from 'react';
import { useTranslation } from '@nocobase/i18n/client';
import { Button } from '#components/ui/button';
import { Checkbox } from '#components/ui/checkbox';
import { AUTHORIZATION_NAMESPACE } from '../../shared.js';
import { useAuthorizationClient } from '../use-authorization-client.js';
import type { AuthorizationRecordOption } from '../authorization-client.js';
import { SettingsError, SettingsLoading } from './shared.js';

export function RuleRecords({
  path,
  collection,
  ids,
  disabled,
  onChange,
}: {
  path: string;
  collection: string;
  ids: readonly string[];
  disabled: boolean;
  onChange: (ids: readonly string[]) => void;
}): ReactElement {
  const client = useAuthorizationClient();
  const { t } = useTranslation(AUTHORIZATION_NAMESPACE);
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [items, setItems] = useState<readonly AuthorizationRecordOption[]>([]);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>();
  useEffect(() => {
    let active = true;
    void client.listRecords(path, collection, page).then(
      (records) => {
        if (!active) return;
        setItems((old) => (page === 1 ? records : [...old, ...records]));
        setMore(records.length === 100);
        setLoading(false);
      },
      (next: unknown) => {
        if (active) {
          setError(next);
          setLoading(false);
        }
      },
    );
    return () => {
      active = false;
    };
  }, [client, path, collection, page, attempt]);
  const selected = new Set(ids);
  const choices = new Map(items.map((item) => [item.id, item.label]));
  for (const id of ids) if (!choices.has(id)) choices.set(id, id);
  return (
    <div className='grid min-w-0 gap-2'>
      <p className='text-xs text-muted-foreground'>
        {t('settings.defaultAccess.records', { count: ids.length })}
      </p>
      <div className='max-h-44 space-y-1 overflow-auto rounded-md border p-2'>
        {[...choices].map(([id, label]) => (
          <label
            key={id}
            className='flex min-h-8 cursor-pointer items-center gap-2 text-sm'
          >
            <Checkbox
              disabled={disabled}
              checked={selected.has(id)}
              onCheckedChange={(checked) =>
                onChange(
                  checked ? [...ids, id] : ids.filter((value) => value !== id),
                )
              }
            />
            <span className='truncate'>{label}</span>
          </label>
        ))}
        {!loading && !error && !choices.size && (
          <p className='text-sm text-muted-foreground'>
            {t('settings.noRecords')}
          </p>
        )}
        {loading ? (
          <SettingsLoading />
        ) : error ? (
          <SettingsError
            error={error}
            retry={() => {
              setError(undefined);
              setLoading(true);
              setAttempt((n) => n + 1);
            }}
          />
        ) : more ? (
          <Button
            type='button'
            variant='ghost'
            onClick={() => {
              setLoading(true);
              setPage((n) => n + 1);
            }}
          >
            {t('settings.moreRecords')}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
