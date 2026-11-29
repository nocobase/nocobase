/**
 * "Add model": the provider's models matching a search, each to tick (those the service offers already shown ticked
 * and disabled), and the typed id itself when the provider does not list it. "Add" appends the ticked ones, each with
 * the kind its id suggests.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { PlusIcon, SearchIcon } from 'lucide-react';
import { useState, type ReactElement } from 'react';

import type {
  ModelKind,
  ModelOption,
  ModelProviderOption,
  ProviderModel,
} from '../../../shared/models.js';
import { AgTag } from '../../components/ag-tag.js';
import { Button } from '../../components/ui/button.js';
import { Checkbox } from '../../components/ui/checkbox.js';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '../../components/ui/input-group.js';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '../../components/ui/popover.js';
import { Spinner } from '../../components/ui/spinner.js';
import { guessKind, toggleModel } from '../../online/model.js';

export function AddModelPopover({
  models,
  provider,
  listed,
  fetching,
  fetchError,
  onAdd,
}: {
  readonly models: readonly ModelOption[];
  readonly provider: ModelProviderOption | null;
  readonly listed: readonly ProviderModel[];
  readonly fetching: boolean;
  readonly fetchError: string | null;
  readonly onAdd: (models: ModelOption[]) => void;
}): ReactElement {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [picked, setPicked] = useState<ReadonlyMap<string, ModelKind>>(
    new Map(),
  );
  const offered = new Set(models.map((model) => model.value));
  const query = search.trim();
  const matches = listed.filter((model) =>
    model.id.toLowerCase().includes(query.toLowerCase()),
  );
  const typedIsNew =
    query.length > 0 &&
    !offered.has(query) &&
    !listed.some((model) => model.id === query);
  const toggle = (id: string, kind: ModelKind, on: boolean) =>
    setPicked((current) => {
      const next = new Map(current);
      if (on) next.set(id, kind);
      else next.delete(id);
      return next;
    });
  const add = () => {
    let next = [...models];
    for (const [id, kind] of picked)
      next = toggleModel(next, id, true, provider, kind);
    onAdd(next);
    setPicked(new Map());
    setSearch('');
    setOpen(false);
  };

  return (
    <Popover
      open={open}
      onOpenChange={(value: boolean) => {
        setOpen(value);
        if (!value) setPicked(new Map());
      }}
    >
      <PopoverTrigger
        render={<Button type='button' variant='outline' size='sm' />}
      >
        <PlusIcon data-icon='inline-start' />
        {t('services.models.add')}
      </PopoverTrigger>
      <PopoverContent align='end' className='w-[min(26rem,calc(100vw-2rem))] gap-0 p-0'>
        <div className='border-b p-2'>
          <InputGroup>
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput
              aria-label={t('services.models.search')}
              placeholder={t('services.models.search')}
              className='font-mono'
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== 'Enter') return;
                event.preventDefault();
                if (typedIsNew) toggle(query, guessKind(query, provider), true);
              }}
            />
          </InputGroup>
        </div>
        <div className='max-h-72 overflow-y-auto p-1'>
          {fetching ? (
            <p
              role='status'
              className='flex items-center gap-2 px-2 py-1.5 text-sm text-muted-foreground'
            >
              <Spinner />
              {t('services.models.fetching')}
            </p>
          ) : fetchError ? (
            <p role='alert' className='px-2 py-1.5 text-sm text-destructive'>
              {t('services.models.fetchFailed', { message: fetchError })}
            </p>
          ) : listed.length > 0 ? (
            <p className='px-2 py-1.5 text-xs text-muted-foreground'>
              {t('services.models.listed', { count: matches.length })}
            </p>
          ) : null}
          <ul aria-label={t('services.models.add')}>
            {typedIsNew ? (
              <ModelChoice
                id={query}
                kind={picked.get(query) ?? guessKind(query, provider)}
                checked={picked.has(query)}
                label={t('services.models.addManual', { id: query })}
                onToggle={(on) =>
                  toggle(query, guessKind(query, provider), on)
                }
              />
            ) : null}
            {matches.map((model) => (
              <ModelChoice
                key={model.id}
                id={model.id}
                kind={model.kind}
                added={offered.has(model.id)}
                checked={offered.has(model.id) || picked.has(model.id)}
                onToggle={(on) => toggle(model.id, model.kind, on)}
              />
            ))}
            {[...picked.keys()]
              .filter(
                (id) =>
                  id !== query &&
                  !listed.some((model) => model.id === id),
              )
              .map((id) => (
                <ModelChoice
                  key={id}
                  id={id}
                  kind={picked.get(id) ?? 'chat'}
                  checked
                  onToggle={(on) => toggle(id, picked.get(id) ?? 'chat', on)}
                />
              ))}
          </ul>
          {!fetching && matches.length === 0 && !typedIsNew && query ? (
            <p className='px-2 py-1.5 text-sm text-muted-foreground'>
              {t('services.models.noMatch')}
            </p>
          ) : null}
        </div>
        <div className='flex items-center justify-between border-t px-3 py-2'>
          <span className='text-xs text-muted-foreground'>
            {t('services.models.selected', { count: picked.size })}
          </span>
          <Button
            type='button'
            size='sm'
            disabled={picked.size === 0}
            onClick={add}
          >
            {t('services.models.confirmAdd')}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function ModelChoice({
  id,
  kind,
  checked,
  added = false,
  label,
  onToggle,
}: {
  readonly id: string;
  readonly kind: ModelKind;
  readonly checked: boolean;
  readonly added?: boolean;
  readonly label?: string;
  readonly onToggle: (on: boolean) => void;
}): ReactElement {
  const { t } = useTranslation();
  return (
    <li aria-label={id}>
      <label
        className={
          added
            ? 'flex items-center gap-2.5 rounded-md px-2 py-1.5 text-muted-foreground'
            : 'flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 hover:bg-muted/60'
        }
      >
        <Checkbox
          checked={checked}
          disabled={added}
          aria-label={id}
          onCheckedChange={(on: boolean) => onToggle(on)}
        />
        <span className='min-w-0 flex-1 truncate font-mono text-sm'>
          {label ?? id}
        </span>
        {added ? (
          <span className='text-xs'>{t('services.models.added')}</span>
        ) : (
          <AgTag tone='grey'>{t(`services.models.kinds.${kind}`)}</AgTag>
        )}
      </label>
    </li>
  );
}
