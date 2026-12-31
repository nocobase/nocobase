import { useSwipeDismiss } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  Building2Icon,
  ChevronDownIcon,
  ChevronRightIcon,
  SearchIcon,
  XIcon,
} from 'lucide-react';
import { useMemo, useState, type ReactElement } from 'react';

import type { ParentDepartment } from '../../../shared/contracts.js';
import { Loading } from '../../components/loading.js';
import { Button } from '../../components/ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog.js';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '../../components/ui/input-group.js';
import { RadioGroup, RadioGroupItem } from '../../components/ui/radio-group.js';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '../../components/ui/tooltip.js';
import { usePhoneSheet } from '../../hooks/use-mobile.js';
import type { Loaded } from '../../lib/api.js';
import { buildTree, filterTree, type TreeNode } from '../../lib/picker-tree.js';
import { USER_SYNC_NAMESPACE } from '../../namespace.js';

/** The department synced departments go below. Empty means the top level. */
export function ParentDepartmentField({
  id,
  value,
  departments,
  disabled,
  invalid,
  onChange,
}: {
  readonly id: string;
  readonly value: string | null;
  readonly departments: Loaded<readonly ParentDepartment[]>;
  readonly disabled: boolean;
  readonly invalid: boolean;
  readonly onChange: (value: string | null) => void;
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const [open, setOpen] = useState(false);
  const chosen = departments.data?.find((item) => item.id === value);
  return (
    <div className='flex gap-2'>
      <Button
        id={id}
        type='button'
        variant='outline'
        aria-haspopup='dialog'
        aria-labelledby={`${id}-label ${id}`}
        aria-describedby={`${id}-hint`}
        aria-invalid={invalid || undefined}
        disabled={disabled}
        onClick={() => setOpen(true)}
        className='h-auto min-h-8 min-w-0 flex-1 justify-between gap-2 px-2.5 py-1 font-normal'
      >
        <span
          className={
            chosen
              ? 'min-w-0 text-start wrap-anywhere whitespace-normal'
              : 'min-w-0 truncate text-muted-foreground'
          }
        >
          {chosen?.name ??
            t(
              value && departments.data
                ? 'parent.missing'
                : value && departments.loading
                  ? 'common.loading'
                  : 'parent.choose',
            )}
        </span>
        <Building2Icon className='text-muted-foreground' />
      </Button>
      {value && !disabled ? (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type='button'
                variant='ghost'
                size='icon'
                aria-label={t('parent.clear')}
                onClick={() => onChange(null)}
              />
            }
          >
            <XIcon />
          </TooltipTrigger>
          <TooltipContent>{t('parent.clear')}</TooltipContent>
        </Tooltip>
      ) : null}
      {open ? (
        <ParentDepartmentDialog
          value={value}
          departments={departments}
          onClose={() => setOpen(false)}
          onConfirm={(next) => {
            setOpen(false);
            onChange(next);
          }}
        />
      ) : null}
    </div>
  );
}

/** Mounted for each opening, so it starts from the field's value and an empty search. */
function ParentDepartmentDialog({
  value,
  departments,
  onClose,
  onConfirm,
}: {
  readonly value: string | null;
  readonly departments: Loaded<readonly ParentDepartment[]>;
  readonly onClose: () => void;
  readonly onConfirm: (value: string) => void;
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const { data, error, reload } = departments;
  const docked = usePhoneSheet();
  const swipeRef = useSwipeDismiss({
    side: docked ? 'bottom' : undefined,
    onDismiss: onClose,
  });
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState(
    data?.some((item) => item.id === value && !item.disabledReason)
      ? value
      : null,
  );
  const nodes = useMemo(
    () => buildTree(filterTree(data ?? [], search)),
    [data, search],
  );
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        ref={swipeRef}
        // No field is focused, so a phone's keyboard does not cover the list.
        initialFocus={false}
        className='flex max-h-[min(48rem,calc(100dvh-2rem))] flex-col gap-4 overflow-hidden max-sm:inset-x-0 max-sm:top-12 max-sm:bottom-0 max-sm:max-h-none max-sm:max-w-none max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-b-none'
      >
        <DialogHeader>
          <DialogTitle>{t('parent.title')}</DialogTitle>
        </DialogHeader>
        <InputGroup>
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            type='search'
            value={search}
            aria-label={t('parent.search')}
            placeholder={t('parent.search')}
            onChange={(event) => setSearch(event.target.value)}
          />
        </InputGroup>
        <div className='min-h-0 flex-1 overflow-y-auto rounded-lg border p-1 sm:min-h-64'>
          {error && !data ? (
            <div
              role='alert'
              className='flex flex-col items-center gap-3 p-6 text-sm text-muted-foreground'
            >
              {t('parent.failed')}
              <Button variant='outline' onClick={reload}>
                {t('listFeedback.retry')}
              </Button>
            </div>
          ) : !data ? (
            <Loading className='py-8' />
          ) : nodes.length === 0 ? (
            <p className='p-6 text-center text-sm text-muted-foreground'>
              {t(search.trim() ? 'parent.noMatch' : 'parent.empty')}
            </p>
          ) : (
            <RadioGroup
              aria-label={t('parent.title')}
              value={draft}
              onValueChange={(next) => setDraft(next as string)}
              className='gap-0.5'
            >
              <DepartmentRows nodes={nodes} expandAll={!!search.trim()} />
            </RadioGroup>
          )}
        </div>
        <DialogFooter className='max-sm:flex-row max-sm:justify-end'>
          <Button variant='outline' onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button
            disabled={!draft}
            onClick={() => {
              if (draft) onConfirm(draft);
            }}
          >
            {t('common.confirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DepartmentRows({
  nodes,
  expandAll,
}: {
  readonly nodes: readonly TreeNode<ParentDepartment>[];
  /** While searching, so no match stays hidden. */
  readonly expandAll: boolean;
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const [folded, setFolded] = useState<ReadonlySet<string>>(new Set());
  const toggle = (id: string) =>
    setFolded((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const row = ({
    item,
    depth,
    children,
  }: TreeNode<ParentDepartment>): ReactElement => {
    const open = expandAll || !folded.has(item.id);
    return (
      <li key={item.id}>
        <div
          className='flex min-h-9 items-center gap-1 rounded-md pe-2'
          // Deep trees stay readable on a phone.
          style={{ paddingInlineStart: `min(${depth * 1.25}rem, 35%)` }}
        >
          {children.length ? (
            <Button
              variant='ghost'
              size='icon-sm'
              className='text-muted-foreground'
              aria-label={t(open ? 'parent.collapse' : 'parent.expand', {
                name: item.name,
              })}
              aria-expanded={open}
              disabled={expandAll}
              onClick={() => toggle(item.id)}
            >
              {open ? <ChevronDownIcon /> : <ChevronRightIcon />}
            </Button>
          ) : (
            <span className='size-7 shrink-0' aria-hidden='true' />
          )}
          <label
            className={
              item.disabledReason
                ? 'flex min-w-0 flex-1 cursor-not-allowed items-center gap-2 py-1 text-sm text-muted-foreground'
                : 'flex min-w-0 flex-1 cursor-pointer items-center gap-2 py-1 text-sm'
            }
          >
            <RadioGroupItem value={item.id} disabled={!!item.disabledReason} />
            <span className='min-w-0'>
              <span className='wrap-anywhere'>{item.name}</span>
              {item.disabledReason ? (
                <span className='block text-xs'>
                  {t(`parent.${item.disabledReason}`)}
                </span>
              ) : null}
            </span>
          </label>
        </div>
        {open && children.length ? <ul>{children.map(row)}</ul> : null}
      </li>
    );
  };
  return <ul className='grid gap-0.5'>{nodes.map(row)}</ul>;
}
