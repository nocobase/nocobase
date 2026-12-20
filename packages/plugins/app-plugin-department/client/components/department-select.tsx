/**
 * A form field for choosing one department, or several with `multiple`. It shows each chosen department's path and
 * opens the "Choose a department" dialog. Only the departments the business source offers the signed-in person can
 * be chosen; their ancestors stay visible, dimmed, so the tree keeps its shape. With `defaultToPrimary`, an empty
 * field starts with the person's primary department when the source offers it. The server checks the choice again
 * with `departmentSourcesToken.assertSelectable()`.
 */
import { cn } from 'cn';
import { Building2Icon, XIcon } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';

import { useDepartmentDirectory } from '../lib/directory-context.js';
import { useDepartmentTranslation } from '../lib/i18n.js';
import { useDepartmentOptions } from '../hooks/use-department-data.js';
import { DepartmentName } from './department-name.js';
import { DepartmentPickerDialog } from './department-picker-dialog.js';
import { Button } from './ui/button.js';

export interface DepartmentSelectProps {
  readonly value?: string | readonly string[] | null;
  readonly onChange?: (value: string | string[] | null) => void;
  readonly multiple?: boolean;
  /** The business department source key registered on the server; `any` (every active department) by default. */
  readonly source?: string;
  /** Start an empty field with the signed-in person's primary department when the source offers it. */
  readonly defaultToPrimary?: boolean;
  readonly disabled?: boolean;
  readonly placeholder?: string;
  /** The accessible name of the field, when no visible label points at it. */
  readonly 'aria-label'?: string;
  readonly id?: string;
  readonly className?: string;
}

function toIds(value: DepartmentSelectProps['value']): readonly string[] {
  if (value === undefined || value === null || value === '') return [];
  return typeof value === 'string' ? [value] : value;
}

export function DepartmentSelect({
  value,
  onChange,
  multiple = false,
  source = 'any',
  defaultToPrimary = false,
  disabled = false,
  placeholder,
  id,
  className,
  'aria-label': ariaLabel,
}: DepartmentSelectProps): ReactElement {
  const { t } = useDepartmentTranslation();
  const directory = useDepartmentDirectory();
  const [open, setOpen] = useState(false);
  const ids = toIds(value);
  const options = useDepartmentOptions(
    source,
    open || defaultToPrimary || ids.length > 0,
  );
  const byId = useMemo(
    () => new Map((options.data ?? []).map((item) => [item.id, item])),
    [options.data],
  );

  const emit = (next: readonly string[]) =>
    onChange?.(multiple ? [...next] : (next[0] ?? null));

  // Fill an empty field once with the primary department, if the source lets the person choose it.
  const defaulted = useRef(false);
  useEffect(() => {
    if (!defaultToPrimary || defaulted.current || ids.length > 0) return;
    if (!options.data) return;
    defaulted.current = true;
    let active = true;
    directory.myDepartments().then(
      (mine) => {
        const primary = mine.find((item) => item.isPrimary);
        if (active && primary && byId.get(primary.id)?.selectable)
          emit([primary.id]);
      },
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [defaultToPrimary, options.data]); // oxlint-disable-line react-hooks/exhaustive-deps

  const label = ariaLabel ?? placeholder ?? t('select.placeholder');
  return (
    <div
      className={cn(
        'flex min-h-8 w-full min-w-0 items-center gap-1 rounded-lg border border-input bg-transparent py-0.5 ps-1 pe-0.5 text-sm max-sm:min-h-11 dark:bg-input/30',
        disabled && 'opacity-50',
        className,
      )}
    >
      <div className='flex min-w-0 flex-1 flex-wrap items-center gap-1'>
        {ids.length === 0 ? (
          <Button
            id={id}
            variant='ghost'
            disabled={disabled}
            className='min-w-0 flex-1 justify-start px-1.5 font-normal text-muted-foreground hover:bg-transparent max-sm:text-base'
            onClick={() => setOpen(true)}
          >
            {placeholder ?? t('select.placeholder')}
          </Button>
        ) : (
          ids.map((departmentId) => {
            const option = byId.get(departmentId);
            return (
              <span
                key={departmentId}
                className='inline-flex max-w-full min-w-0 items-center gap-0.5 rounded-md bg-muted ps-2 text-sm'
              >
                <span className='truncate'>
                  {option ? (
                    option.path
                  ) : (
                    <DepartmentName id={departmentId} mode='path' />
                  )}
                </span>
                {!disabled && (
                  <Button
                    variant='ghost'
                    size='icon-xs'
                    aria-label={t('select.remove', {
                      name: option?.path ?? departmentId,
                    })}
                    onClick={() =>
                      emit(ids.filter((item) => item !== departmentId))
                    }
                  >
                    <XIcon />
                  </Button>
                )}
              </span>
            );
          })
        )}
      </div>
      <Button
        variant='ghost'
        size='icon-sm'
        disabled={disabled}
        aria-label={label}
        aria-haspopup='dialog'
        className='text-muted-foreground max-sm:size-10'
        onClick={() => setOpen(true)}
      >
        <Building2Icon />
      </Button>
      <DepartmentPickerDialog
        open={open}
        onOpenChange={setOpen}
        departments={options.data}
        failed={options.failed}
        onRetry={options.reload}
        value={ids}
        multiple={multiple}
        title={placeholder ?? t('select.title')}
        onConfirm={emit}
      />
    </div>
  );
}
