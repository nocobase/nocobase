import { useTranslation } from '@nocobase/i18n/client';
import { ListFilterIcon, PlusIcon, XIcon } from 'lucide-react';
import { useId, useState, type ReactElement } from 'react';

import { Button } from '#components/ui/button';
import { Input } from '#components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '#components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#components/ui/select';

/** The operators the table's own filter offers; a field names the ones it accepts. */
export type DataTableConditionOp =
  'eq' | 'ne' | 'contains' | 'gte' | 'lte' | 'empty' | 'notEmpty';

export interface DataTableConditionField {
  readonly id: string;
  /** The column's translated name. */
  readonly label: string;
  /** How a value is entered: free text, one of `options`, a number, or a calendar day (`YYYY-MM-DD`). */
  readonly type: 'text' | 'enum' | 'number' | 'date';
  readonly ops: readonly DataTableConditionOp[];
  /** The choices of an `enum` field, with their translated names. */
  readonly options?: readonly {
    readonly value: string;
    readonly label: string;
  }[];
}

/** One applied condition; `value` is empty for `empty` and `notEmpty`. */
export interface DataTableCondition {
  readonly field: string;
  readonly op: DataTableConditionOp;
  readonly value: string | number;
}

/**
 * The table's own filter: temporary conditions for this visit, all of which a row must meet. The host keeps them (in
 * the URL, for example) and sends them to its list; the table shows the Filter button and one removable tag per
 * condition.
 */
export interface DataTableConditions {
  readonly fields: readonly DataTableConditionField[];
  readonly value: readonly DataTableCondition[];
  readonly onChange: (conditions: readonly DataTableCondition[]) => void;
  /** Most conditions at once. */
  readonly max?: number;
}

const noValue = (op: DataTableConditionOp) =>
  op === 'empty' || op === 'notEmpty';

function useOpLabel(): (op: DataTableConditionOp) => string {
  const { t } = useTranslation();
  const defaults: Record<DataTableConditionOp, string> = {
    eq: 'is',
    ne: 'is not',
    contains: 'contains',
    gte: 'is at least',
    lte: 'is at most',
    empty: 'is empty',
    notEmpty: 'is not empty',
  };
  return (op) => t(`dataTable.ops.${op}`, { defaultValue: defaults[op] });
}

/** A condition as its tag reads it: "Status is In use". */
function useConditionText(
  fields: readonly DataTableConditionField[],
): (condition: DataTableCondition) => string {
  const opLabel = useOpLabel();
  return (condition) => {
    const field = fields.find((item) => item.id === condition.field);
    const value = noValue(condition.op)
      ? ''
      : ` ${
          field?.options?.find((option) => option.value === condition.value)
            ?.label ?? String(condition.value)
        }`;
    return `${field?.label ?? condition.field} ${opLabel(condition.op)}${value}`;
  };
}

function Choice({
  label,
  value,
  items,
  onChange,
}: {
  readonly label: string;
  readonly value: string;
  readonly items: readonly { readonly value: string; readonly label: string }[];
  readonly onChange: (value: string) => void;
}): ReactElement {
  return (
    <Select
      items={[...items]}
      value={value}
      onValueChange={(next) => {
        if (next !== null) onChange(next);
      }}
    >
      <SelectTrigger aria-label={label} className='w-full'>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function initial(field: DataTableConditionField): DataTableCondition {
  const op = field.ops[0] ?? 'eq';
  return {
    field: field.id,
    op,
    value:
      field.type === 'enum'
        ? (field.options?.[0]?.value ?? '')
        : field.type === 'number'
          ? 0
          : '',
  };
}

/**
 * The Filter button and the applied conditions' tags. The button opens a small form — field, condition, value — that
 * adds one condition; each tag removes its own.
 */
export function DataTableConditionFilter({
  conditions,
  compact = false,
}: {
  readonly conditions: DataTableConditions;
  /** On a phone the button shows only its icon. */
  readonly compact?: boolean;
}): ReactElement | null {
  const { t } = useTranslation();
  const id = useId();
  const opLabel = useOpLabel();
  const text = useConditionText(conditions.fields);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DataTableCondition>();
  if (!conditions.fields.length) return null;
  const current = draft ?? initial(conditions.fields[0]);
  const field =
    conditions.fields.find((item) => item.id === current.field) ??
    conditions.fields[0];
  const full = conditions.value.length >= (conditions.max ?? 10);
  const complete =
    noValue(current.op) ||
    (typeof current.value === 'number'
      ? Number.isFinite(current.value)
      : current.value.trim() !== '');
  const title = t('dataTable.filter', { defaultValue: 'Filter' });
  const add = () => {
    if (!complete || full) return;
    conditions.onChange([
      ...conditions.value,
      {
        ...current,
        value: noValue(current.op)
          ? ''
          : typeof current.value === 'string'
            ? current.value.trim()
            : current.value,
      },
    ]);
    setDraft(undefined);
    setOpen(false);
  };
  return (
    <>
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setDraft(undefined);
        }}
      >
        <PopoverTrigger
          render={
            <Button
              variant='outline'
              size={compact ? 'icon' : 'default'}
              className='shrink-0'
              aria-label={compact ? title : undefined}
              disabled={full}
            />
          }
        >
          <ListFilterIcon />
          {compact ? null : title}
        </PopoverTrigger>
        <PopoverContent
          align='start'
          className='w-80 max-w-[calc(100vw-2rem)]'
          data-slot='data-table-condition-form'
        >
          <form
            className='flex flex-col gap-2'
            onSubmit={(event) => {
              event.preventDefault();
              add();
            }}
          >
            <Choice
              label={t('dataTable.conditionField', { defaultValue: 'Field' })}
              value={field.id}
              items={conditions.fields.map((item) => ({
                value: item.id,
                label: item.label,
              }))}
              onChange={(next) =>
                setDraft(
                  initial(
                    conditions.fields.find((item) => item.id === next) ?? field,
                  ),
                )
              }
            />
            <Choice
              label={t('dataTable.conditionOp', { defaultValue: 'Condition' })}
              value={current.op}
              items={field.ops.map((op) => ({ value: op, label: opLabel(op) }))}
              onChange={(op) =>
                setDraft({ ...current, op: op as DataTableConditionOp })
              }
            />
            {noValue(current.op) ? null : field.type === 'enum' ? (
              <Choice
                label={t('dataTable.conditionValue', { defaultValue: 'Value' })}
                value={String(current.value)}
                items={field.options ?? []}
                onChange={(value) => setDraft({ ...current, value })}
              />
            ) : (
              <Input
                id={`${id}-value`}
                type={
                  field.type === 'number'
                    ? 'number'
                    : field.type === 'date'
                      ? 'date'
                      : 'text'
                }
                aria-label={t('dataTable.conditionValue', {
                  defaultValue: 'Value',
                })}
                maxLength={200}
                value={String(current.value)}
                onChange={(event) =>
                  setDraft({
                    ...current,
                    value:
                      field.type === 'number'
                        ? Number(event.target.value)
                        : event.target.value,
                  })
                }
              />
            )}
            <Button type='submit' size='sm' disabled={!complete}>
              <PlusIcon />
              {t('dataTable.addCondition', { defaultValue: 'Add filter' })}
            </Button>
          </form>
        </PopoverContent>
      </Popover>
      {conditions.value.map((condition, index) => {
        const label = text(condition);
        return (
          <span
            // Conditions have no identity of their own; the position is stable until one is removed.
            // eslint-disable-next-line @eslint-react/no-array-index-key
            key={index}
            data-slot='data-table-condition'
            className='inline-flex h-7 max-w-full items-center gap-1 rounded-md bg-primary/10 pr-1 pl-2 text-xs font-medium text-primary'
          >
            <span className='truncate'>{label}</span>
            <Button
              variant='ghost'
              size='icon-xs'
              className='size-5 rounded-sm hover:bg-primary/15 hover:text-primary'
              aria-label={t('dataTable.removeCondition', {
                condition: label,
                defaultValue: 'Remove {{condition}}',
              })}
              onClick={() =>
                conditions.onChange(
                  conditions.value.filter((_, at) => at !== index),
                )
              }
            >
              <XIcon className='size-3.5' aria-hidden='true' />
            </Button>
          </span>
        );
      })}
    </>
  );
}
