import { useToaster } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { cn } from 'cn';
import { CheckIcon, ChevronDownIcon, PlusIcon, XIcon } from 'lucide-react';
import { useState, type ReactElement, type ReactNode } from 'react';

import { useIsMobile } from '../hooks/use-mobile.js';
import { useDepartmentWorkspace } from '../hooks/use-department-workspace.js';
import { useDepartmentApi, useLoad, type JobTitle } from '../lib/api.js';
import { describeError } from '../lib/errors.js';
import { DEPARTMENT_NAMESPACE } from '../namespace.js';
import { Button } from './ui/button.js';
import { Input } from './ui/input.js';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover.js';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from './ui/sheet.js';
import { Spinner } from './ui/spinner.js';

export interface JobTitleValue {
  readonly id: string;
  readonly name: string;
  readonly enabled: boolean;
}

/**
 * The job title of one assignment: a clearable choice among the job titles, where disabled job titles are shown but
 * cannot be chosen (an assignment that already has one keeps it), and typing a new name offers to create it.
 */
export function JobTitleSelect({
  value,
  onChange,
  canCreate,
  invalid,
  'aria-label': label,
}: {
  readonly value: JobTitleValue | null;
  readonly onChange: (value: JobTitleValue | null) => void;
  readonly canCreate: boolean;
  readonly invalid?: boolean;
  readonly 'aria-label'?: string;
}): ReactElement {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  const api = useDepartmentApi();
  const { editors } = useDepartmentWorkspace();
  const toaster = useToaster();
  const mobile = useIsMobile();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [creating, setCreating] = useState(false);
  const search = text.trim();
  const list = useLoad(
    () => api.jobTitles({ page: 1, pageSize: 50, search: search || undefined }),
    `job-title-select#${search}`,
    { enabled: open },
  );
  const jobTitles = list.data?.data ?? [];
  const exact = jobTitles.find(
    (jobTitle) => jobTitle.name.toLowerCase() === search.toLowerCase(),
  );
  const choose = (jobTitle: JobTitle | JobTitleValue | null) => {
    onChange(
      jobTitle
        ? { id: jobTitle.id, name: jobTitle.name, enabled: jobTitle.enabled }
        : null,
    );
    setOpen(false);
    setText('');
  };
  /** The job title named `name`, read now rather than from a list that may still be loading or out of date. */
  const findByName = async (name: string) => {
    const found = await api.jobTitles({ page: 1, pageSize: 50, search: name });
    return found.data.find(
      (jobTitle) => jobTitle.name.toLowerCase() === name.toLowerCase(),
    );
  };
  /** Chooses an existing job title, refusing a disabled one, which new assignments cannot use. */
  const chooseExisting = (jobTitle: JobTitle, announce: boolean) => {
    if (!jobTitle.enabled) {
      toaster.show({
        type: 'error',
        title: t('errors.JOB_TITLE_DISABLED', { name: jobTitle.name }),
      });
      return;
    }
    choose(jobTitle);
    if (announce)
      toaster.show({
        type: 'info',
        title: t('jobTitle.existingChosen', { name: jobTitle.name }),
      });
  };
  // Enter or the create button: an existing job title of that name is chosen, otherwise it is created. When someone
  // else created it meanwhile, the name is looked up again and that job title is chosen.
  const create = async () => {
    const name = search;
    if (!name || creating) return;
    if (exact && list.data && !list.loading) {
      chooseExisting(exact, false);
      return;
    }
    setCreating(true);
    try {
      choose(await api.createJobTitle(name));
      // The field shows the new job title, so only a workspace with something of its own to say reports it.
      const added = editors?.addedMessage?.('jobTitle');
      if (added) toaster.show({ type: 'success', title: added });
    } catch (failure) {
      const described = describeError(failure);
      const existing =
        described.reason === 'JOB_TITLE_NAME_TAKEN'
          ? await findByName(name).catch(() => undefined)
          : undefined;
      if (existing) chooseExisting(existing, true);
      else
        toaster.show({
          type: 'error',
          title: t(described.key, { ...described.values, name }),
        });
    } finally {
      setCreating(false);
    }
  };
  const field = (
    <span className='flex min-w-0 flex-1 items-center gap-1'>
      {value ? (
        <span className='inline-flex min-w-0 items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-sm'>
          <span className='truncate'>{value.name}</span>
          {!value.enabled ? (
            <span className='text-xs text-muted-foreground'>
              ({t('jobTitle.disabledSuffix')})
            </span>
          ) : null}
        </span>
      ) : (
        <span className='text-muted-foreground'>{t('jobTitle.choose')}</span>
      )}
    </span>
  );
  const options: ReactNode = (
    <div className='flex min-h-0 flex-col gap-2'>
      <div className='flex gap-2'>
        <Input
          autoFocus={!mobile}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' || !search) return;
            event.preventDefault();
            if (canCreate) void create();
            else if (exact) chooseExisting(exact, false);
          }}
          placeholder={
            canCreate ? t('jobTitle.searchOrCreate') : t('jobTitle.search')
          }
          aria-label={t('jobTitle.search')}
        />
        {value ? (
          <Button
            variant='ghost'
            className='shrink-0'
            onClick={() => choose(null)}
          >
            {t('jobTitle.clear')}
          </Button>
        ) : null}
      </div>
      {/* ui-component-exception: listbox of a combobox popover; the UI Library has no combobox with inline create */}
      <div
        role='listbox'
        aria-label={t('jobTitle.list')}
        className='max-h-64 overflow-y-auto max-md:max-h-none'
      >
        {list.loading && !list.data ? (
          <div className='flex justify-center p-3'>
            <Spinner />
          </div>
        ) : null}
        {jobTitles.map((jobTitle) => (
          <Button
            variant='ghost'
            key={jobTitle.id}
            role='option'
            aria-selected={value?.id === jobTitle.id}
            aria-disabled={!jobTitle.enabled || undefined}
            disabled={!jobTitle.enabled}
            onClick={() => choose(jobTitle)}
            className='flex min-h-9 w-full items-center justify-start gap-2 rounded-md px-2 text-start text-sm font-normal hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50'
          >
            <span className='truncate'>{jobTitle.name}</span>
            {!jobTitle.enabled ? (
              <span className='text-xs text-muted-foreground'>
                {t('jobTitle.disabledSuffix')}
              </span>
            ) : null}
            {value?.id === jobTitle.id ? (
              <CheckIcon className='ms-auto size-4 text-primary' />
            ) : null}
          </Button>
        ))}
        {list.data && jobTitles.length === 0 && !(canCreate && search) ? (
          <p className='p-3 text-center text-sm text-muted-foreground'>
            {t('jobTitle.noMatches')}
          </p>
        ) : null}
      </div>
      {canCreate && search && !exact ? (
        <Button
          variant='outline'
          className='justify-start'
          disabled={creating}
          onClick={() => void create()}
        >
          {creating ? <Spinner /> : <PlusIcon />}
          {t('jobTitle.createInline', { name: search })}
        </Button>
      ) : null}
    </div>
  );
  const trigger = (
    <Button
      type='button'
      variant='outline'
      aria-label={label}
      aria-invalid={invalid || undefined}
      className='h-9 w-full justify-between gap-2 px-2.5 font-normal'
      onClick={mobile ? () => setOpen(true) : undefined}
    >
      {field}
      {value ? null : <ChevronDownIcon className='text-muted-foreground' />}
    </Button>
  );
  if (mobile)
    return (
      <>
        {trigger}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetContent side='bottom' className='max-h-[85dvh] rounded-t-xl'>
            <SheetHeader>
              <SheetTitle>{t('jobTitle.choose')}</SheetTitle>
            </SheetHeader>
            <div className='min-h-0 overflow-y-auto px-4 pb-4'>{options}</div>
          </SheetContent>
        </Sheet>
      </>
    );
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type='button'
            variant='outline'
            aria-label={label}
            aria-invalid={invalid || undefined}
            className={cn(
              'h-9 w-full justify-between gap-2 px-2.5 font-normal',
            )}
          />
        }
      >
        {field}
        {value ? (
          <XIcon
            className='text-muted-foreground'
            aria-hidden
            onClick={(event) => {
              event.stopPropagation();
              choose(null);
            }}
          />
        ) : (
          <ChevronDownIcon className='text-muted-foreground' />
        )}
      </PopoverTrigger>
      <PopoverContent align='start' className='w-72 p-2'>
        {options}
      </PopoverContent>
    </Popover>
  );
}
