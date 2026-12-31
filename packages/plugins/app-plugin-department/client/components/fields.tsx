/**
 * The management pages' fields around the shared pickers (`DepartmentPickerDialog`, `DepartmentPeoplePicker`, with
 * their public props only). What only these pages decide — which departments cannot be chosen and why, "No parent
 * department", "Remove from this department only" as a destination, the names shown in a field — lives here, so swapping the
 * stand-ins for the shared components changes nothing below.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { cn } from 'cn';
import { Building2Icon, PlusIcon, UserIcon } from 'lucide-react';
import { useState, type ReactElement, type ReactNode } from 'react';

import { useDepartmentApi, useLoad, type MemberTarget } from '../lib/api.js';
import {
  useDepartmentNames,
  useDepartmentNameStore,
} from '../lib/department-names.js';
import { usePersonNames, usePersonNameStore } from '../lib/person-names.js';
import { DEPARTMENT_NAMESPACE } from '../namespace.js';
import { DepartmentPath } from './department-path.js';
import { DepartmentPeoplePicker } from './department-people-picker.js';
import { PersonLabel } from './person-label.js';
import {
  DepartmentPickerDialog,
  type DepartmentPickerItem,
} from './pickers.js';
import { Button } from './ui/button.js';

/** The active departments for the dialog, read when it opens. */
function useDialogDepartments(open: boolean) {
  const api = useDepartmentApi();
  const names = useDepartmentNameStore();
  return useLoad(
    async (): Promise<readonly DepartmentPickerItem[]> => {
      const tree = await api.tree();
      names.remember(tree.departments);
      return [...tree.departments]
        .sort((a, b) => a.sort - b.sort || a.name.localeCompare(b.name))
        .map(({ id, name, parentId }) => ({ id, name, parentId }));
    },
    'field-departments',
    { enabled: open },
  );
}

/** A field showing its value and opening a dialog; its button names the field through `labelledBy` or `label`. */
function Field({
  labelledBy,
  label,
  icon,
  disabled,
  invalid,
  onOpen,
  children,
}: {
  readonly labelledBy?: string;
  readonly label?: string;
  readonly icon: ReactNode;
  readonly disabled?: boolean;
  readonly invalid?: boolean;
  readonly onOpen: () => void;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <Button
      type='button'
      variant='outline'
      aria-haspopup='dialog'
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : label}
      aria-invalid={invalid || undefined}
      disabled={disabled}
      onClick={onOpen}
      className='h-auto min-h-9 w-full justify-between gap-2 px-2.5 py-1.5 text-start font-normal'
    >
      <span className='flex min-w-0 flex-1 flex-wrap items-center gap-1'>
        {children}
      </span>
      <span className='text-muted-foreground'>{icon}</span>
    </Button>
  );
}

function Chip({
  wrap,
  children,
}: {
  /** Wraps a long text instead of cutting off the end that tells it from another. */
  readonly wrap?: boolean;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <span
      className={cn(
        'inline-block max-w-full rounded-md bg-muted px-2 py-0.5 text-sm',
        wrap ? 'whitespace-normal' : 'truncate',
      )}
    >
      {children}
    </span>
  );
}

function Hint({ children }: { readonly children: ReactNode }): ReactElement {
  return <span className='truncate text-muted-foreground'>{children}</span>;
}

function Problem({ text }: { readonly text?: string }): ReactElement | null {
  return text ? (
    <p className='text-sm text-destructive' role='alert'>
      {text}
    </p>
  ) : null;
}

export interface DepartmentFieldProps {
  /** The id of the label element naming the field. */
  readonly labelledBy?: string;
  /** An accessible name when no visible label names the field. */
  readonly label?: string;
  readonly value: string | null;
  /** The path shown for the chosen department instead of its name; a long one wraps. */
  readonly valueLabel?: string;
  readonly onChange: (value: string | null) => void;
  /** Departments that cannot be chosen here, shown dimmed in the dialog with the reason. */
  readonly blocked?: Readonly<Record<string, string>>;
  /** A first row that clears the choice, such as "No parent department"; also the field's text when empty. */
  readonly noneLabel?: string;
  readonly placeholder?: string;
  readonly disabled?: boolean;
  /** A problem the page found, shown under the field. */
  readonly error?: string;
}

/** One department. Cancelling the dialog leaves the field as it was. */
export function DepartmentField({
  labelledBy,
  label,
  value,
  valueLabel,
  onChange,
  blocked,
  noneLabel,
  placeholder,
  disabled,
  error,
}: DepartmentFieldProps): ReactElement {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  const [open, setOpen] = useState(false);
  const departments = useDialogDepartments(open);
  const names = useDepartmentNames(value ? [value] : []);
  return (
    <div className='space-y-1'>
      <Field
        labelledBy={labelledBy}
        label={label}
        icon={<Building2Icon className='size-4' />}
        disabled={disabled}
        invalid={!!error}
        onOpen={() => setOpen(true)}
      >
        {value ? (
          valueLabel ? (
            <Chip wrap>
              <DepartmentPath path={valueLabel} />
            </Chip>
          ) : (
            <Chip>{names[value]?.name ?? value}</Chip>
          )
        ) : (
          <Hint>
            {noneLabel ?? placeholder ?? t('picker.chooseDepartment')}
          </Hint>
        )}
      </Field>
      <Problem text={error} />
      <DepartmentPickerDialog
        open={open}
        onOpenChange={setOpen}
        departments={departments.data}
        failed={!!departments.error}
        onRetry={departments.reload}
        value={value ? [value] : []}
        disabledReasons={blocked}
        noneLabel={noneLabel}
        onConfirm={(ids) => onChange(ids[0] ?? null)}
      />
    </div>
  );
}

/** Where a member of a deleted department goes: another department, or out of the organization. */
export function TargetField({
  label,
  value,
  onChange,
  blocked,
  placeholder,
}: {
  readonly label: string;
  readonly value: MemberTarget | undefined;
  readonly onChange: (value: MemberTarget) => void;
  readonly blocked: Readonly<Record<string, string>>;
  readonly placeholder?: string;
}): ReactElement {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  const [open, setOpen] = useState(false);
  const departments = useDialogDepartments(open);
  const departmentId = value && value !== 'leave' ? value.departmentId : null;
  const names = useDepartmentNames(departmentId ? [departmentId] : []);
  return (
    <>
      <Field
        label={label}
        icon={<Building2Icon className='size-4' />}
        onOpen={() => setOpen(true)}
      >
        {value === 'leave' ? (
          <Chip>{t('remove.leave')}</Chip>
        ) : departmentId ? (
          <Chip>{names[departmentId]?.name ?? departmentId}</Chip>
        ) : (
          <Hint>{placeholder ?? t('remove.choose')}</Hint>
        )}
      </Field>
      <DepartmentPickerDialog
        open={open}
        onOpenChange={setOpen}
        title={label}
        departments={departments.data}
        failed={!!departments.error}
        onRetry={departments.reload}
        // "Remove from this department only" is the dialog's no-department row; it shows checked only when chosen.
        value={
          departmentId ? [departmentId] : value === 'leave' ? [] : ['$none']
        }
        disabledReasons={blocked}
        noneLabel={t('remove.leave')}
        onConfirm={(ids) =>
          onChange(ids[0] ? { departmentId: ids[0] } : 'leave')
        }
      />
    </>
  );
}

/** "Add department" for a member: the dialog opens at once and a row is added only once a department is chosen. */
export function AddDepartmentButton({
  blocked,
  onAdd,
}: {
  readonly blocked: Readonly<Record<string, string>>;
  readonly onAdd: (departmentId: string) => void;
}): ReactElement {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  const [open, setOpen] = useState(false);
  const departments = useDialogDepartments(open);
  return (
    <>
      <Button
        variant='ghost'
        size='sm'
        aria-haspopup='dialog'
        onClick={() => setOpen(true)}
      >
        <PlusIcon />
        {t('member.addDepartment')}
      </Button>
      <DepartmentPickerDialog
        open={open}
        onOpenChange={setOpen}
        departments={departments.data}
        failed={!!departments.error}
        onRetry={departments.reload}
        value={[]}
        disabledReasons={blocked}
        onConfirm={(ids) => {
          if (ids[0]) onAdd(ids[0]);
        }}
      />
    </>
  );
}

/** People for a field, shown by name and username, with those already in `departmentId` kept out of the choice. */
export function PeopleField({
  labelledBy,
  value,
  onChange,
  departmentId,
  disabledUserIds,
  placeholder,
  error,
}: {
  readonly labelledBy: string;
  readonly value: readonly string[];
  readonly onChange: (value: string[]) => void;
  readonly departmentId?: string;
  readonly disabledUserIds?: Readonly<Record<string, string>>;
  readonly placeholder?: string;
  readonly error?: string;
}): ReactElement {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  const [open, setOpen] = useState(false);
  const names = usePersonNames(value);
  const store = usePersonNameStore();
  return (
    <div className='space-y-1'>
      <Field
        labelledBy={labelledBy}
        icon={<UserIcon className='size-4' />}
        invalid={!!error}
        onOpen={() => setOpen(true)}
      >
        {value.length ? (
          value.map((userId) => (
            <Chip key={userId} wrap>
              <PersonLabel person={names[userId] ?? { name: userId }} />
            </Chip>
          ))
        ) : (
          <Hint>{placeholder ?? t('people.placeholder')}</Hint>
        )}
      </Field>
      <Problem text={error} />
      <DepartmentPeoplePicker
        data='management'
        open={open}
        onOpenChange={setOpen}
        value={value}
        departmentId={departmentId}
        disabledUserIds={disabledUserIds}
        onChange={(ids, people) => {
          store.remember(people);
          onChange(ids);
        }}
      />
    </div>
  );
}
