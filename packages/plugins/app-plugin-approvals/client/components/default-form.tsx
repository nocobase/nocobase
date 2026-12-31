import { createUuid, RequiredMark } from '@nocobase/app-client';
import {
  NEW_ROW_ID,
  REMOVED_ROW,
  ROW_STATE,
} from '../../shared/definition/field-model.js';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ApprovalFormContext } from './form-context.js';
import { PersonPicker } from './person-picker.js';
import { useApprovalApi } from '#hooks/use-approval-api';
/**
 * The form a node shows when the approval has no page of its own (package.md 6.3): one control per field the server
 * returned, in its order, editable where the permission is `edit` or `req`, otherwise read-only text.
 */
import { cn } from 'cn';
import {
  createContext,
  useContext,
  useId,
  useState,
  type ReactElement,
} from 'react';

import { Button } from '#components/ui/button';
import { asRecord } from '#lib/document-history';
import { DateControl } from './date-control.js';
import { TimeControl } from './time-control.js';
import { AttachmentField } from './attachment-field.js';
import type { AttachmentTarget } from '#lib/api';
import { Checkbox } from '#components/ui/checkbox';
import {
  Field,
  FieldError,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from '#components/ui/field';
import { Input } from '#components/ui/input';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '#components/ui/input-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#components/ui/select';
import { Spinner } from '#components/ui/spinner';
import { Switch } from '#components/ui/switch';
import { Textarea } from '#components/ui/textarea';
import { currencySymbol, formatShownValue, isWideView } from '#lib/format';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import { isEditable, type FormErrors, type FormValues } from '#lib/form-values';
import type { ApprovalFieldView } from '../../shared/views.js';
import { valueAtPath } from '../../shared/definition/field-model.js';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '#components/ui/alert-dialog';

const FormValuesContext = createContext<FormValues>({});

const NUMBER_TYPES = new Set([
  'integer',
  'bigInt',
  'float',
  'double',
  'decimal',
  'number',
]);

function scalarText(value: unknown): string {
  if (typeof value === 'string') return value;
  if (
    typeof value === 'number' ||
    typeof value === 'bigint' ||
    typeof value === 'boolean'
  )
    return value.toString();
  return JSON.stringify(value) ?? '';
}

function toInput(field: ApprovalFieldView, value: unknown): string {
  if (value === null || value === undefined) return '';
  if (field.widget === 'percent' && typeof value === 'number')
    return String(Number((value * 100).toPrecision(15)));
  if (field.interface === 'date' && typeof value === 'string')
    return value.slice(0, 10);
  if (
    (field.interface === 'datetime' || field.interface === 'timestamp') &&
    typeof value === 'string'
  ) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
    return local.toISOString().slice(0, 16);
  }
  return scalarText(value);
}

function fromInput(field: ApprovalFieldView, raw: string): unknown {
  if (raw === '') return null;
  if (
    field.interface === 'bigInt' ||
    (field.interface === 'decimal' && field.widget !== 'percent')
  )
    return raw;
  if (NUMBER_TYPES.has(field.interface)) {
    const number = Number(raw);
    if (Number.isNaN(number)) return raw;
    return field.widget === 'percent' ? number / 100 : number;
  }
  if (field.interface === 'datetime' || field.interface === 'timestamp')
    return new Date(raw).toISOString();
  return raw;
}

function Control({
  id,
  field,
  value,
  invalid,
  onChange,
}: {
  id: string;
  field: ApprovalFieldView;
  value: unknown;
  invalid: boolean;
  onChange: (value: unknown) => void;
}): ReactElement {
  const labels = field.options?.labels;
  const optionText = (option: string) => labels?.[option] ?? option;
  if (field.widget === 'multiSelect') {
    const selected: unknown[] = Array.isArray(value) ? value : [];
    return (
      <div id={id} className='grid gap-2'>
        {field.options?.values?.map((option) => (
          <label key={option} className='flex items-center gap-2'>
            <Checkbox
              checked={selected.includes(option)}
              onCheckedChange={(checked) =>
                onChange(
                  checked
                    ? [...selected, option]
                    : selected.filter((value) => value !== option),
                )
              }
            />
            {optionText(option)}
          </label>
        ))}
      </div>
    );
  }
  if (field.options?.values?.length && field.widget !== 'text')
    return (
      <Select
        value={value === undefined || value === null ? null : scalarText(value)}
        onValueChange={(next) => onChange(next)}
      >
        <SelectTrigger id={id} aria-invalid={invalid} className='w-full'>
          <SelectValue>
            {(selected: unknown) =>
              selected === null || selected === undefined
                ? null
                : optionText(scalarText(selected))
            }
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {field.options.values.map((option) => (
            <SelectItem key={option} value={option}>
              {optionText(option)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  if (field.widget === 'money' || field.widget === 'percent') {
    const money = field.widget === 'money';
    return (
      <InputGroup>
        {money ? (
          <InputGroupAddon>
            {currencySymbol(field.currency).trim()}
          </InputGroupAddon>
        ) : null}
        <InputGroupInput
          id={id}
          type='number'
          step='any'
          inputMode='decimal'
          aria-invalid={invalid}
          placeholder={field.placeholder}
          className={money ? 'text-right tabular-nums' : 'tabular-nums'}
          value={toInput(field, value)}
          onChange={(event) => onChange(fromInput(field, event.target.value))}
        />
        {field.unit || !money ? (
          <InputGroupAddon align='inline-end'>
            {money ? field.unit : field.unit ? '% ' + field.unit : '%'}
          </InputGroupAddon>
        ) : null}
      </InputGroup>
    );
  }
  if (field.interface === 'boolean')
    return (
      <div className='flex items-center gap-2'>
        <Switch
          id={id}
          aria-label={field.title}
          aria-invalid={invalid}
          checked={value === true}
          onCheckedChange={(checked) => onChange(checked === true)}
        />
        <span>
          {value === true
            ? field.trueLabel
            : value === false
              ? field.falseLabel
              : undefined}
        </span>
      </div>
    );
  if (field.widget === 'json')
    return (
      <JsonControl
        id={id}
        value={value}
        invalid={invalid}
        onChange={onChange}
      />
    );
  if (
    field.widget
      ? field.widget === 'textarea'
      : field.interface === 'text' || field.interface === 'json'
  )
    return (
      <Textarea
        id={id}
        aria-invalid={invalid}
        placeholder={field.placeholder}
        value={toInput(field, value)}
        onChange={(event) => onChange(fromInput(field, event.target.value))}
      />
    );
  if (
    ['date', 'datetime', 'localDatetime', 'timestamp'].includes(field.interface)
  )
    return (
      <DateControl
        id={id}
        value={toInput(field, value)}
        withTime={field.interface !== 'date'}
        invalid={invalid}
        placeholder={field.placeholder}
        onChange={(raw) => onChange(fromInput(field, raw))}
      />
    );
  if (field.interface === 'time')
    return (
      <TimeControl
        id={id}
        value={toInput(field, value)}
        invalid={invalid}
        placeholder={field.placeholder}
        onChange={(raw) => onChange(fromInput(field, raw))}
      />
    );
  const type = NUMBER_TYPES.has(field.interface)
    ? 'number'
    : field.widget === 'phone'
      ? 'tel'
      : field.widget === 'email'
        ? 'email'
        : field.widget === 'url'
          ? 'url'
          : 'text';
  const input = (
    <Input
      id={id}
      type={type}
      placeholder={field.placeholder}
      step={
        type === 'number' && field.interface !== 'integer' ? 'any' : undefined
      }
      aria-invalid={invalid}
      inputMode={field.interface === 'decimal' ? 'decimal' : undefined}
      value={toInput(field, value)}
      onChange={(event) => onChange(fromInput(field, event.target.value))}
    />
  );
  return field.unit ? (
    <div className='flex items-center gap-2'>
      {input}
      <span>{field.unit}</span>
    </div>
  ) : (
    input
  );
}

function JsonControl({
  id,
  value,
  invalid,
  onChange,
}: {
  id: string;
  value: unknown;
  invalid: boolean;
  onChange: (value: unknown) => void;
}): ReactElement {
  const [raw, setRaw] = useState(() =>
    value === null || value === undefined ? '' : JSON.stringify(value, null, 2),
  );
  const [shown, setShown] = useState(value);
  if (shown !== value) {
    setShown(value);
    setRaw(
      value === null || value === undefined
        ? ''
        : JSON.stringify(value, null, 2),
    );
  }
  return (
    <Textarea
      id={id}
      value={raw}
      aria-invalid={invalid}
      onChange={(event) => {
        const text = event.target.value;
        setRaw(text);
        let next: unknown = null;
        if (text.trim()) {
          try {
            next = JSON.parse(text) as unknown;
          } catch {
            next = text;
          }
        }
        setShown(next);
        onChange(next);
      }}
    />
  );
}

function relationRecords(value: unknown): Record<string, unknown>[] {
  return (Array.isArray(value) ? value : [value]).flatMap((entry) => {
    const record = asRecord(entry);
    return record ? [record] : [];
  });
}

function relationText(
  record: Record<string, unknown>,
  key: string,
  /** What the language puts between listed values. */
  separator: string,
  edits: readonly string[] = [],
  labelField?: string,
): string {
  if (labelField) {
    const label = scalarText(record[labelField]);
    if (label) return label;
  }
  const fields = Object.entries(record).filter(
    ([name]) => name !== key && !edits.includes(name),
  );
  return (
    fields
      .map(([, value]) => scalarText(value))
      .filter(Boolean)
      .join(separator) || scalarText(record[key])
  );
}

function BusinessRelationControl({
  id,
  field,
  columns = [],
  path,
  target,
  value,
  onChange,
}: {
  id: string;
  field: NonNullable<ApprovalFieldView['relation']>;
  columns?: ApprovalFieldView['columns'];
  path: string;
  target: AttachmentTarget;
  value: unknown;
  onChange: (value: unknown) => void;
}): ReactElement {
  const api = useApprovalApi();
  const { t } = useApprovalFlowsTranslation();
  const fallbackValues = useContext(FormValuesContext);
  const values = useContext(ApprovalFormContext)?.values ?? fallbackValues;
  const [entered, setEntered] = useState('');
  const [key, setKey] = useState('');
  const [open, setOpen] = useState(false);
  const [replacement, setReplacement] = useState<Record<string, unknown>>();
  const documentId = 'documentId' in target ? target.documentId : undefined;
  const taskId = 'documentId' in target ? target.taskId : undefined;
  const bindings = Object.fromEntries(
    (field.filterPaths ?? []).flatMap((path) => {
      const value = valueAtPath(values, path);
      return typeof value === 'string' ||
        typeof value === 'number' ||
        typeof value === 'boolean'
        ? [[path, value]]
        : [];
    }),
  );
  const scope = JSON.stringify(bindings);
  const [recordScopes, setRecordScopes] = useState(() => ({
    initial: scope,
    selected: new Map<string, string>(),
  }));
  const missingBindings =
    Object.keys(bindings).length < (field.filterPaths?.length ?? 0);
  const load = (find?: string, all?: boolean) =>
    api.relationOptions(
      target.approvalKey!,
      path,
      documentId,
      find,
      bindings,
      all,
      undefined,
      taskId,
    );
  const { data, isFetching, isError } = useQuery({
    queryKey: [
      'approvalFlows',
      'relation',
      target.approvalKey,
      documentId,
      taskId,
      path,
      key,
      bindings,
    ],
    queryFn: () => load(key || undefined),
    enabled: open,
  });
  const records = relationRecords(value);
  const recordKey = (record: Record<string, unknown>) =>
    String(record[field.targetKey] ?? record[NEW_ROW_ID]);
  const selected = new Set(records.map(recordKey));
  const earlierScope = records.filter(
    (record) =>
      record[field.targetKey] !== undefined &&
      (recordScopes.selected.get(recordKey(record)) ?? recordScopes.initial) !==
        scope,
  );
  const rememberScope = (choices: readonly Record<string, unknown>[]) => {
    setRecordScopes(({ initial, selected }) => {
      const next = new Map(selected);
      for (const record of choices) next.set(recordKey(record), scope);
      return { initial, selected: next };
    });
  };
  const editColumns = columns.filter((column) => !column.readOnly);
  const modified = editColumns.filter((column) => {
    const row = records[0];
    if (!row || !Object.hasOwn(row, column.name)) return false;
    return (
      JSON.stringify(row[column.name]) !==
      JSON.stringify(column.from ? row[column.from] : column.defaultValue)
    );
  });
  const addAll = useMutation({
    mutationFn: (requestedScope: string) =>
      load(undefined, true).then((matches) => ({ matches, requestedScope })),
    onSuccess: ({ matches, requestedScope }) => {
      if (requestedScope !== scope) return;
      const added = matches.filter(
        (record) => !selected.has(recordKey(record)),
      );
      rememberScope(matches);
      onChange([...records, ...added]);
    },
  });
  const replace = (record: Record<string, unknown>, keep: boolean) => {
    rememberScope([record]);
    onChange(
      keep
        ? {
            ...record,
            ...Object.fromEntries(
              modified.map(({ name }) => [name, records[0][name]]),
            ),
          }
        : record,
    );
    setReplacement(undefined);
    setOpen(false);
  };
  const choose = (record: Record<string, unknown>) => {
    if (field.multiple) {
      rememberScope([record]);
      onChange([...records, record]);
    } else if (modified.length) setReplacement(record);
    else replace(record, false);
  };
  return (
    <div className='grid gap-2'>
      {(!field.multiple || !columns.length) &&
        records.map((record) => (
          <Button
            type='button'
            variant='outline'
            key={String(record[field.targetKey])}
            onClick={() =>
              onChange(
                field.multiple
                  ? records.filter((entry) => entry !== record)
                  : null,
              )
            }
          >
            {relationText(
              record,
              field.targetKey,
              t('center.people.separator'),
              editColumns.map(({ name }) => name),
              field.labelField,
            )}{' '}
            ×
          </Button>
        ))}
      <div className='flex flex-wrap gap-2'>
        <Button
          id={id}
          type='button'
          variant='outline'
          disabled={addAll.isPending}
          onClick={() => setOpen(!open)}
          aria-expanded={open}
        >
          {t('center.picker.chooseRecord')}
        </Button>
        {field.selectAll ? (
          <Button
            type='button'
            variant='outline'
            disabled={addAll.isPending}
            onClick={() => addAll.mutate(scope)}
          >
            {t('center.picker.selectAll')}
          </Button>
        ) : null}
      </div>
      {earlierScope.length ? (
        <div className='grid justify-items-start gap-2'>
          <FieldDescription role='status'>
            {t('center.picker.scopeChanged')}
          </FieldDescription>
          <Button
            type='button'
            size='sm'
            variant='outline'
            onClick={() =>
              onChange(
                field.multiple
                  ? records.filter((record) => !earlierScope.includes(record))
                  : null,
              )
            }
          >
            {t('center.picker.removeEarlierSelection')}
          </Button>
        </div>
      ) : null}
      {addAll.isError ? (
        <FieldError>{t('center.picker.recordsFailed')}</FieldError>
      ) : null}
      {open ? (
        <>
          <div className='flex gap-2'>
            <Input
              aria-label={t('center.picker.recordKey')}
              value={entered}
              onChange={(event) => setEntered(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  setKey(entered.trim());
                }
              }}
            />
            <Button
              type='button'
              variant='outline'
              onClick={() => setKey(entered.trim())}
            >
              {t('center.picker.findRecord')}
            </Button>
          </div>
          {isFetching ? (
            <Spinner />
          ) : isError ? (
            <FieldError>{t('center.picker.recordsFailed')}</FieldError>
          ) : data?.length ? (
            <div className='grid max-h-48 gap-1 overflow-y-auto'>
              {data.map((record) => (
                <Button
                  type='button'
                  variant='ghost'
                  key={String(record[field.targetKey])}
                  disabled={
                    addAll.isPending ||
                    selected.has(String(record[field.targetKey]))
                  }
                  onClick={() => choose(record)}
                >
                  {relationText(
                    record,
                    field.targetKey,
                    t('center.people.separator'),
                    [],
                    field.labelField,
                  )}
                </Button>
              ))}
            </div>
          ) : (
            <span className='text-sm text-muted-foreground'>
              {t(
                missingBindings
                  ? 'center.picker.chooseDependency'
                  : 'center.picker.noRecords',
              )}
            </span>
          )}
        </>
      ) : null}
      <AlertDialog
        open={Boolean(replacement)}
        onOpenChange={(open) => {
          if (!open) setReplacement(undefined);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t('center.picker.replaceRecord')}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t('center.picker.replaceHint')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('admin.fields.close')}</AlertDialogCancel>
            <AlertDialogAction
              variant='outline'
              onClick={() => replacement && replace(replacement, true)}
            >
              {t('center.picker.keepEdits')}
            </AlertDialogAction>
            <AlertDialogAction
              onClick={() => replacement && replace(replacement, false)}
            >
              {t('center.picker.useNewValues')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function RelationControl({
  id,
  field,
  columns,
  path,
  target,
  value,
  onChange,
}: {
  id: string;
  field: NonNullable<ApprovalFieldView['relation']>;
  columns?: ApprovalFieldView['columns'];
  path: string;
  target: AttachmentTarget;
  value: unknown;
  onChange: (value: unknown) => void;
}): ReactElement {
  const api = useApprovalApi();
  const fallback = useContext(FormValuesContext);
  const current = useContext(ApprovalFormContext)?.values ?? fallback;
  if (field.kind === 'business')
    return (
      <BusinessRelationControl
        {...{ id, field, columns, path, target, value, onChange }}
      />
    );
  const documentId = 'documentId' in target ? target.documentId : undefined;
  const taskId = 'documentId' in target ? target.taskId : undefined;
  const bindings = Object.fromEntries(
    (field.filterPaths ?? []).map((key) => [key, valueAtPath(current, key)]),
  );
  const people = relationRecords(value).flatMap(({ id, nickname }) =>
    typeof id === 'string' && typeof nickname === 'string'
      ? [{ id, nickname }]
      : [],
  );
  return (
    <PersonPicker
      id={id}
      value={people}
      multiple={field.multiple}
      approvalKey={target.approvalKey}
      source={{
        key: JSON.stringify(['relation', path, documentId, taskId, bindings]),
        find: async (q) =>
          (
            await api.relationOptions(
              target.approvalKey!,
              path,
              documentId,
              undefined,
              bindings,
              false,
              q || undefined,
              taskId,
            )
          ).map((row) => ({
            id: String(row.id),
            nickname: String(row.nickname),
          })),
      }}
      onChange={(selected) =>
        onChange(field.multiple ? selected : (selected[0] ?? null))
      }
    />
  );
}

function Subtable({
  field,
  value,
  onChange,
  target,
  path,
}: {
  field: ApprovalFieldView;
  path: string;
  target?: AttachmentTarget | undefined;
  value: unknown;
  onChange?: ((value: unknown) => void) | undefined;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const id = useId();
  const many = field.relation?.multiple ?? field.widget === 'subtable';
  const rows =
    !many && !field.relation && onChange && !value
      ? [{}]
      : relationRecords(value);
  const replaceRow = (index: number, row: Record<string, unknown>) =>
    onChange?.(many ? rows.map((item, i) => (i === index ? row : item)) : row);
  const columns = field.columns ?? [];
  return (
    <div className='@container grid min-w-0 gap-2'>
      {rows.length ? (
        <div className='grid gap-2 @lg:block @lg:overflow-x-auto @lg:rounded-lg @lg:border'>
          <table className='block w-full text-left text-sm @lg:table'>
            {/* A plain table, since its rows stack as cards in a narrow form; its headings carry the table primitive's slots, so they take the shared heading style. */}
            <thead
              data-slot='table-header'
              className='sr-only border-b bg-hover @lg:not-sr-only @lg:table-header-group'
            >
              <tr>
                {columns.map((column) => (
                  <th
                    scope='col'
                    data-slot='table-head'
                    className='h-12 px-3 font-semibold text-foreground'
                    key={column.name}
                  >
                    {column.title ?? column.name}
                  </th>
                ))}
                {onChange && many ? (
                  <th data-slot='table-head'>
                    <span className='sr-only'>
                      {t('center.form.rowActions')}
                    </span>
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody className='grid gap-2 @lg:table-row-group'>
              {rows.map((row, index) => {
                const rowId =
                  row[field.relation?.targetKey ?? 'id'] ?? row[NEW_ROW_ID];
                const removed = row[REMOVED_ROW] === true;
                const newRow =
                  field.relation?.addRows &&
                  row[field.relation.targetKey] === undefined;
                const state = removed
                  ? 'removed'
                  : row[NEW_ROW_ID]
                    ? 'added'
                    : row[ROW_STATE];
                const key =
                  typeof rowId === 'string' || typeof rowId === 'number'
                    ? rowId
                    : 'new-' + index;
                return (
                  <tr
                    key={key}
                    className={cn(
                      'grid min-w-0 gap-2 rounded-md border p-2 @lg:table-row @lg:rounded-none @lg:border-x-0 @lg:border-t-0 @lg:p-0 @lg:last:border-b-0',
                      removed && 'text-muted-foreground line-through',
                    )}
                  >
                    {columns.map((column) => {
                      const editable =
                        !column.readOnly || (newRow && column.editOnNewRow);
                      const view: ApprovalFieldView = {
                        ...column,
                        title: column.title ?? column.name,
                        interface: column.type,
                        permission: editable ? 'edit' : 'read',
                        ...(column.values
                          ? {
                              options: {
                                values: column.values,
                                ...(column.labels
                                  ? { labels: column.labels }
                                  : {}),
                              },
                            }
                          : {}),
                      };
                      const current = Object.hasOwn(row, column.name)
                        ? row[column.name]
                        : column.from
                          ? row[column.from]
                          : column.defaultValue;
                      const labelId = `${id}-${index}-${column.name}`;
                      return (
                        <td
                          className='grid min-w-0 gap-1 break-words @lg:table-cell @lg:min-w-24 @lg:px-3 @lg:py-2'
                          key={column.name}
                        >
                          <span
                            aria-hidden
                            className='text-xs text-muted-foreground @lg:hidden'
                          >
                            {view.title}
                          </span>
                          {column === columns[0] &&
                          (state === 'added' ||
                            state === 'modified' ||
                            state === 'removed') ? (
                            <span className='block text-xs text-muted-foreground no-underline'>
                              {t(`center.form.rowState.${state}`)}
                            </span>
                          ) : null}
                          {onChange && editable && !removed ? (
                            <>
                              <label className='sr-only' htmlFor={labelId}>
                                {t('center.form.rowField', {
                                  name: view.title,
                                  row: index + 1,
                                })}
                              </label>
                              <FormControl
                                id={labelId}
                                field={view}
                                path={`${path}.${column.name}`}
                                target={target}
                                value={current}
                                invalid={false}
                                onChange={(next) =>
                                  replaceRow(index, {
                                    ...row,
                                    [column.name]: next,
                                  })
                                }
                              />
                            </>
                          ) : column.from &&
                            JSON.stringify(row[column.from]) !==
                              JSON.stringify(current) ? (
                            <div className='flex flex-wrap items-baseline gap-1.5'>
                              <span className='text-muted-foreground'>
                                <ShownValue
                                  field={view}
                                  value={row[column.from]}
                                  target={target}
                                />
                              </span>
                              <span aria-hidden>→</span>
                              <ShownValue
                                field={view}
                                value={current}
                                target={target}
                              />
                            </div>
                          ) : (
                            <ShownValue
                              field={view}
                              value={current}
                              target={target}
                            />
                          )}
                        </td>
                      );
                    })}
                    {onChange && many ? (
                      <td className='justify-self-end @lg:px-3 @lg:text-right'>
                        <Button
                          size='xs'
                          className='whitespace-nowrap'
                          variant='ghost'
                          onClick={() =>
                            field.relation?.addRows &&
                            row[field.relation.targetKey] !== undefined
                              ? replaceRow(index, {
                                  ...row,
                                  [REMOVED_ROW]: !removed,
                                })
                              : onChange(rows.filter((_, i) => i !== index))
                          }
                        >
                          {t(
                            removed
                              ? 'center.form.restoreRow'
                              : 'center.form.removeRow',
                          )}
                        </Button>
                      </td>
                    ) : null}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <span className='text-sm text-muted-foreground'>—</span>
      )}
      {onChange &&
      many &&
      (!field.relation || field.relation.addRows) &&
      columns.length ? (
        <Button
          size='sm'
          variant='outline'
          className='justify-self-start'
          onClick={() =>
            onChange([
              ...rows,
              field.relation ? { [NEW_ROW_ID]: createUuid() } : {},
            ])
          }
        >
          {t('center.form.addRow')}
        </Button>
      ) : null}
    </div>
  );
}
function FormControl({
  target,
  path,
  ...props
}: Parameters<typeof Control>[0] & {
  target?: AttachmentTarget | undefined;
  path: string;
}): ReactElement {
  if (props.field.columns?.length)
    return <RecordControl {...props} {...{ target, path }} />;
  if (props.field.relation && !target?.approvalKey)
    return (
      <Input
        id={props.id}
        disabled
        placeholder={props.field.placeholder ?? props.field.title}
      />
    );
  if (props.field.relation && target?.approvalKey)
    return (
      <RelationControl
        id={props.id}
        field={props.field.relation}
        columns={props.field.columns}
        path={path}
        target={target}
        value={props.value}
        onChange={props.onChange}
      />
    );
  if (props.field.widget === 'file' || props.field.widget === 'files')
    return (
      <AttachmentField
        id={props.id}
        target={target}
        value={props.value}
        multiple={props.field.widget === 'files'}
        onChange={props.onChange}
      />
    );
  return <Control {...props} />;
}

function RecordControl({
  id,
  field,
  value,
  target,
  path,
  onChange,
}: Omit<Parameters<typeof Control>[0], 'invalid' | 'onChange'> & {
  target?: AttachmentTarget | undefined;
  path: string;
  onChange?: ((value: unknown) => void) | undefined;
}): ReactElement {
  return (
    <>
      {field.relation && onChange ? (
        target?.approvalKey ? (
          <RelationControl
            id={id}
            field={field.relation}
            columns={field.columns}
            {...{ target, path, value, onChange }}
          />
        ) : (
          <Input id={id} disabled placeholder={field.title} />
        )
      ) : null}
      <Subtable {...{ field, value, target, onChange, path }} />
    </>
  );
}

/** A read-only value: phone numbers, e-mail addresses and links can be followed. */
function ShownValue({
  field,
  value,
  target,
}: {
  field: ApprovalFieldView;
  value: unknown;
  target?: AttachmentTarget | undefined;
}): ReactElement {
  const { t, i18n } = useApprovalFlowsTranslation();
  if (field.widget === 'file' || field.widget === 'files')
    return (
      <AttachmentField
        target={target}
        value={value}
        multiple={field.widget === 'files'}
      />
    );
  if (field.columns?.length)
    return (
      <Subtable field={field} value={value} path={field.name} target={target} />
    );
  if (field.relation)
    return (
      <>
        {relationRecords(value)
          .map((record) =>
            relationText(
              record,
              field.relation!.targetKey,
              t('center.people.separator'),
              [],
              field.relation!.labelField,
            ),
          )
          .join(t('center.people.separator')) || '—'}
      </>
    );
  if (field.readComponent === 'badges' && value != null && value !== '') {
    const choices = Array.isArray(value) ? value : [value];
    if (choices.length)
      return (
        <span className='inline-flex flex-wrap gap-1'>
          {choices.map((choice) => {
            const key = String(choice);
            const color = field.optionColors?.[key];
            return (
              <span
                key={key}
                className='inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs'
              >
                {color ? (
                  <span
                    aria-hidden
                    className='size-2 rounded-full'
                    style={{ backgroundColor: color }}
                  />
                ) : null}
                {field.options?.labels?.[key] ?? key}
              </span>
            );
          })}
        </span>
      );
  }
  const text = formatShownValue(t, field, value, i18n.language);
  if (typeof value === 'string' && value.trim()) {
    const href =
      field.widget === 'phone'
        ? `tel:${value.replace(/\s+/g, '')}`
        : field.widget === 'email'
          ? `mailto:${value}`
          : field.widget === 'url' && /^https?:\/\//i.test(value)
            ? value
            : undefined;
    if (href)
      return (
        <a
          href={href}
          className='text-primary underline-offset-4 hover:underline'
          {...(field.widget === 'url'
            ? { target: '_blank', rel: 'noreferrer' }
            : {})}
        >
          {text}
        </a>
      );
  }
  return <>{text}</>;
}

export interface FormFieldProps {
  readonly field: ApprovalFieldView;
  readonly value: unknown;
  readonly error?: string | undefined;
  /** Editable here: `edit` or `req`, and the form is not read-only. */
  readonly editable: boolean;
  /** Required: `req` in `permissions.json`. */
  readonly required: boolean;
  readonly className?: string | undefined;
  readonly attachmentTarget?: AttachmentTarget | undefined;
  readonly changed?: boolean | undefined;
  readonly onChange?: ((value: unknown) => void) | undefined;
}

/** One field as the default form shows it: its label, its control or its value, and its error. */
export function FormField({
  field,
  value,
  error,
  editable,
  required,
  className,
  attachmentTarget,
  changed,
  onChange,
}: FormFieldProps): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const canEdit = editable && Boolean(onChange);
  return (
    <Field
      data-invalid={error ? true : undefined}
      data-field={field.name}
      className={cn(
        className,
        changed && 'rounded-md bg-(--status-warning-background) p-2',
      )}
      data-approver-changed={changed || undefined}
    >
      <FieldLabel
        htmlFor={canEdit ? `approval-field-${field.name}` : undefined}
        className={canEdit ? undefined : 'font-normal text-muted-foreground'}
      >
        {canEdit && required ? (
          <span className='flex items-center gap-1'>
            {field.title}
            <RequiredMark />
          </span>
        ) : (
          field.title
        )}
        {changed ? (
          <span className='text-xs text-(--status-warning)'>
            {t('center.detail.changedByApprover')}
          </span>
        ) : null}
      </FieldLabel>
      {field.widget === 'file' || field.widget === 'files' ? (
        <AttachmentField
          id={`approval-field-${field.name}`}
          value={value}
          target={attachmentTarget}
          multiple={field.widget === 'files'}
          onChange={canEdit ? onChange : undefined}
        />
      ) : field.columns?.length ? (
        <RecordControl
          id={`approval-field-${field.name}`}
          path={field.name}
          target={attachmentTarget}
          field={field}
          value={value}
          onChange={canEdit ? onChange : undefined}
        />
      ) : canEdit ? (
        <FormControl
          target={attachmentTarget}
          path={field.name}
          id={`approval-field-${field.name}`}
          field={field}
          value={value}
          invalid={Boolean(error)}
          onChange={(next) => onChange?.(next)}
        />
      ) : (
        <div className='min-h-8 text-sm break-words whitespace-pre-wrap'>
          <ShownValue field={field} value={value} />
        </div>
      )}
      {field.help && canEdit ? (
        <FieldDescription>{field.help}</FieldDescription>
      ) : null}
      {error ? <FieldError>{error}</FieldError> : null}
    </Field>
  );
}

export function DefaultForm({
  fields,
  values,
  errors = {},
  readOnly = false,
  className,
  columns = 2,
  attachmentTarget,
  changedFields,
  onChange,
}: {
  fields: readonly ApprovalFieldView[];
  values: FormValues;
  errors?: FormErrors;
  readOnly?: boolean;
  className?: string | undefined;
  /** Two columns where the surrounding `@container/content` has room; long text keeps a whole row. */
  columns?: 1 | 2;
  attachmentTarget?: AttachmentTarget | undefined;
  changedFields?: ReadonlySet<string> | undefined;
  onChange?: ((name: string, value: unknown) => void) | undefined;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  if (fields.length === 0)
    return (
      <p className='text-sm text-muted-foreground'>
        {t('center.form.noFields')}
      </p>
    );
  return (
    <FormValuesContext.Provider value={values}>
      <FieldGroup
        className={cn(
          'gap-4',
          columns === 2 && 'grid gap-x-6 @[480px]/content:grid-cols-2',
          className,
        )}
      >
        {fields.map((field) => (
          <FormField
            key={field.name}
            className={
              columns === 2 && isWideView(field)
                ? '@[480px]/content:col-span-2'
                : undefined
            }
            field={field}
            attachmentTarget={attachmentTarget}
            changed={changedFields?.has(field.name)}
            value={values[field.name]}
            error={
              errors[field.name] ??
              Object.entries(errors).find(([path]) =>
                path.startsWith(field.name + '.'),
              )?.[1]
            }
            editable={!readOnly && isEditable(field)}
            required={field.permission === 'req'}
            onChange={
              onChange ? (value) => onChange(field.name, value) : undefined
            }
          />
        ))}
      </FieldGroup>
    </FormValuesContext.Provider>
  );
}
