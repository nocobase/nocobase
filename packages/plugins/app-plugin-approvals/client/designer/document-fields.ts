import {
  FIELD_INTERFACES,
  compileField,
  toMany,
  type DocumentField,
  type FieldInterface,
} from '../../shared/definition.js';
import { fieldOptionKey } from '../../shared/definition.js';
import { modelDisplayEntry, modelFields } from '../../shared/definition.js';
import {
  fieldDisplay,
  fieldTitleKey,
  type FieldDisplay,
  type FieldText,
} from '../../shared/definition.js';

import type { PackageMessage } from '../lib/package-text.js';

/** The columns of a field's row: its name, kind, how it shows, whether it is required, and an action. */
export const FIELD_COLUMNS =
  'grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,8rem)_2rem] items-center gap-x-2 px-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1.2fr)_4.25rem_2rem]';

/** How far a nested field's name is indented under its field. */
export const CHILD_FIELD_INDENT = 'ms-3 md:ms-5';

/** The fields of a list that have a name; anything else in `model.json` is left out. */
export const validFields = (items: readonly DocumentField[]): DocumentField[] =>
  items.filter((item) => typeof item?.name === 'string');

/** The options of a choice field as the package names them in the reader's language, else in English, else their values. */
export function fieldOptionLabels(
  message: PackageMessage,
  field: DocumentField,
  path: string,
): string[] {
  return (field.values ?? []).map(
    (value) => message(fieldOptionKey(path, value)) || value,
  );
}

export function fieldInterface(field: DocumentField): FieldInterface {
  if (field.interface) return field.interface;
  if (field.target === 'users') return 'user';
  if (field.target === 'files') return 'file';
  if (toMany(field.type)) return 'subtable';
  if (field.target || field.fields) return 'record';
  for (const kind of Object.keys(FIELD_INTERFACES) as FieldInterface[]) {
    if (kind === 'text' && field.type === 'text') continue;
    if ((FIELD_INTERFACES[kind] as readonly string[]).includes(field.type))
      return kind;
  }
  return field.type === 'uuid' ? 'text' : 'json';
}

export const fieldKinds = Object.keys(FIELD_INTERFACES) as FieldInterface[];

export function newDocumentField(
  name: string,
  kind: FieldInterface,
): DocumentField {
  const type = FIELD_INTERFACES[kind][0];
  return {
    name,
    type,
    interface: kind,
    ...(kind === 'user'
      ? { target: 'users' }
      : kind === 'file'
        ? { target: 'files' }
        : kind === 'subtable'
          ? { fields: [] }
          : kind === 'select' || kind === 'multiSelect'
            ? { values: [] }
            : {}),
  };
}

export function showDocumentField(
  field: DocumentField,
  path: string,
  text: FieldText,
): FieldDisplay {
  const schema = compileField(field);
  const facts = modelFields({
    type: 'object',
    properties: { [field.name]: schema },
    additionalProperties: false,
  })[0];
  return fieldDisplay(
    { ...facts, name: path },
    modelDisplayEntry(schema),
    text,
  );
}

/** The form control is independent of the field's semantic type. */
/**
 * A field's title as the field list shows it: its text in the package's locale files, in the interface's language or
 * English (`text`, the designer's `packageText`), else the title it carries, else its name.
 */
export function documentFieldTitle(
  text: (key: string) => string,
  field: { readonly name: string; readonly ui?: { readonly title?: string } },
  path: string = field.name,
): string {
  const key = fieldTitleKey(path);
  const shown = text(key);
  return (shown !== key && shown) || field.ui?.title || field.name;
}

export function fieldWidgetLabel(field: DocumentField, path: string): string {
  if (field.target === 'users') return 'admin.fieldDesigner.personPicker';
  if (field.target && field.target !== 'files')
    return 'admin.fieldDesigner.recordPicker';
  return `admin.fields.widget.${showDocumentField(field, path, () => undefined).widget}`;
}

export function fieldAt(
  fields: readonly DocumentField[],
  path: string,
): DocumentField | undefined {
  const [name, ...rest] = path.split('.');
  const field = fields.find((entry) => entry?.name === name);
  return rest.length
    ? fieldAt(Array.isArray(field?.fields) ? field.fields : [], rest.join('.'))
    : field;
}

export function updateFields(
  fields: readonly DocumentField[],
  parent: string,
  edit: (siblings: readonly DocumentField[]) => readonly DocumentField[],
): readonly DocumentField[] {
  if (!parent) return edit(fields);
  const [name, ...rest] = parent.split('.');
  return fields.map((field) =>
    field.name === name && (field.fields || field.target)
      ? {
          ...field,
          fields: updateFields(field.fields ?? [], rest.join('.'), edit),
        }
      : field,
  );
}

export function problemFieldPath(
  fields: readonly DocumentField[],
  pointer?: string,
): string | undefined {
  const path: string[] = [];
  const segments = pointer?.split('/').slice(1) ?? [];
  let siblings = fields;
  while (segments[0] === 'fields' && /^\d+$/.test(segments[1] ?? '')) {
    const field = siblings[Number(segments[1])];
    if (typeof field?.name !== 'string') break;
    path.push(field.name);
    siblings = Array.isArray(field.fields) ? field.fields : [];
    segments.splice(0, 2);
  }
  return path.length ? path.join('.') : undefined;
}

const fieldGroups = [
  ['text', 'textarea', 'phone', 'email', 'url'],
  ['integer', 'decimal', 'money', 'percent'],
  ['select', 'multiSelect', 'boolean'],
  ['date', 'datetime', 'time'],
  ['user', 'record', 'subtable', 'file'],
  ['json'],
] as const;

export { fieldGroups };

const examples: Record<FieldInterface, unknown> = {
  text: 'Example',
  textarea: 'First line\nSecond line',
  phone: '+44 20 1234 5678',
  email: 'person@example.com',
  url: 'https://example.com',
  integer: 12,
  decimal: '12.50',
  money: '1234.50',
  percent: 0.15,
  select: 'standard',
  multiSelect: ['standard'],
  boolean: true,
  date: '2026-12-09',
  datetime: '2026-12-09T10:00:00Z',
  time: '10:00:00',
  user: { id: '42', name: 'Alex' },
  record: { id: '42', name: 'Example' },
  subtable: [{ id: '42' }],
  file: { fileId: '42', filename: 'invoice.pdf' },
  json: { count: 3 },
};

export function fieldExample(field: DocumentField): unknown {
  if (field.defaultValue !== undefined) return field.defaultValue;
  if (field.values?.length)
    return field.interface === 'multiSelect'
      ? field.values.slice(0, 1)
      : field.values[0];
  const example = examples[fieldInterface(field)];
  return field.target && toMany(field.type) && !Array.isArray(example)
    ? [example]
    : example;
}
