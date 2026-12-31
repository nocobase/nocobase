/**
 * The parts around a key's permission table: the quick settings above it and, under it, what no key may hold.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { ChevronDownIcon, LockIcon } from 'lucide-react';
import { useId, useState, type ReactElement } from 'react';

import { Button } from '#components/ui/button';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#components/ui/select';
import { AUTHORIZATION_NAMESPACE } from '../../shared.js';
import type { KeyHiddenObject } from './key-permission-editor.js';

/** Templates in a menu, then the quick settings a host offers. */
export function KeyQuickBar({
  templates,
  template,
  onTemplate,
  everything,
  readOnly,
  clear,
}: {
  readonly templates?:
    readonly { readonly id: string; readonly title: string }[] | undefined;
  readonly template?: string | undefined;
  readonly onTemplate?: ((id: string) => void) | undefined;
  readonly everything?: (() => void) | undefined;
  readonly readOnly?: (() => void) | undefined;
  readonly clear?: (() => void) | undefined;
}): ReactElement {
  const { t } = useTranslation(AUTHORIZATION_NAMESPACE);
  const buttons = [
    {
      key: 'readOnly',
      label: t('settings.keyPermissions.readOnly'),
      run: readOnly,
    },
    {
      key: 'everything',
      label: t('settings.keyPermissions.everything'),
      run: everything,
    },
    { key: 'clear', label: t('settings.keyPermissions.clear'), run: clear },
  ].filter((button) => button.run);
  return (
    <div
      data-slot='key-quick-settings'
      className='flex min-w-0 flex-wrap items-center gap-2'
    >
      {templates?.length && onTemplate ? (
        <Select
          items={templates.map((entry) => ({
            value: entry.id,
            label: entry.title,
          }))}
          value={template || null}
          onValueChange={(next: string | null) => {
            if (next) onTemplate(next);
          }}
        >
          <SelectTrigger
            size='sm'
            aria-label={t('settings.keyPermissions.template')}
            className='min-w-48'
          >
            <SelectValue placeholder={t('settings.keyPermissions.template')} />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {templates.map((entry) => (
                <SelectItem key={entry.id} value={entry.id}>
                  {entry.title}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      ) : null}
      {buttons.length ? (
        <div
          role='group'
          aria-label={t('settings.keyPermissions.quick')}
          className='flex min-w-0 flex-wrap items-center gap-2 sm:ml-auto'
        >
          <span className='text-xs text-muted-foreground'>
            {t('settings.keyPermissions.quick')}
          </span>
          {buttons.map((button) => (
            <Button
              key={button.key}
              type='button'
              size='sm'
              variant='outline'
              onClick={button.run}
            >
              {button.label}
            </Button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/**
 * What a key never holds, folded under its table: every page access, and the actions only a person may take, by
 * object, so the person giving the key knows they were left out rather than missing.
 */
export function KeyHiddenPermissions({
  hidden,
  includePages = true,
  summary,
}: {
  readonly hidden: readonly KeyHiddenObject[];
  /** Whether to include the "Page access" locked chip (true for API keys; false for action-only targets like Agents). */
  readonly includePages?: boolean;
  /** Optional custom summary line overriding the default key-permissions wording. */
  readonly summary?: string;
}): ReactElement | null {
  const { t } = useTranslation(AUTHORIZATION_NAMESPACE);
  const [open, setOpen] = useState(false);
  const id = useId();
  if (!includePages && hidden.length === 0) return null;
  if (hidden.length === 0) {
    return (
      <p
        data-slot='key-hidden-permissions'
        className='flex min-w-0 items-center gap-1.5 rounded-lg border border-dashed px-3 py-2 text-xs text-muted-foreground'
      >
        <LockIcon aria-hidden className='size-3 shrink-0' />
        <span>{summary ?? t('settings.keyPermissions.hiddenPagesOnly')}</span>
      </p>
    );
  }
  return (
    <section
      data-slot='key-hidden-permissions'
      className='grid min-w-0 gap-2 rounded-lg border border-dashed px-3 py-2 text-xs text-muted-foreground'
    >
      <button
        type='button'
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((current) => !current)}
        className='flex min-w-0 items-start justify-between gap-2 text-left'
      >
        <span className='inline-flex min-w-0 items-start gap-1.5'>
          <LockIcon aria-hidden className='mt-0.5 size-3 shrink-0' />
          <span>
            {summary ??
              (hidden.length
                ? t('settings.keyPermissions.hiddenSummary', {
                    count: hidden.length,
                  })
                : t('settings.keyPermissions.hiddenPagesOnly'))}
          </span>
        </span>
        <span className='inline-flex shrink-0 items-center gap-0.5 text-primary'>
          {open
            ? t('settings.keyPermissions.hiddenHide')
            : t('settings.keyPermissions.hiddenShow')}
          <ChevronDownIcon
            aria-hidden
            className={open ? 'size-3 rotate-180' : 'size-3'}
          />
        </span>
      </button>
      {open ? (
        <ul id={id} className='flex min-w-0 flex-wrap gap-1.5'>
          {hidden.map((item) => (
            <li
              key={item.label}
              className='inline-flex min-w-0 items-center gap-1 rounded-full bg-muted px-2 leading-5'
            >
              <LockIcon aria-hidden className='size-3 shrink-0' />
              <span className='min-w-0'>
                <span className='font-medium text-foreground'>
                  {item.label}
                </span>
                {' · '}
                {item.actions.join(', ')}
              </span>
            </li>
          ))}
          {includePages ? (
            <li className='inline-flex min-w-0 items-center gap-1 rounded-full bg-muted px-2 leading-5'>
              <LockIcon aria-hidden className='size-3 shrink-0' />
              {t('settings.keyPermissions.hiddenPages')}
            </li>
          ) : null}
        </ul>
      ) : null}
    </section>
  );
}
