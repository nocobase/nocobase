import type { ApprovalFieldView, VisibleAccess } from './views.js';
/** Presentation rules shared by approval forms and the designer. */

export const FIELD_WIDGETS = [
  'text',
  'textarea',
  'number',
  'money',
  'percent',
  'date',
  'datetime',
  'select',
  'toggle',
  'phone',
  'email',
  'url',
  'json',
  'file',
  'files',
  'subtable',
  'multiSelect',
  'time',
] as const;
export type FieldWidget = (typeof FIELD_WIDGETS)[number];

/** Presentation hints for a field; everything left out is inferred. */
export interface FieldsFileEntry {
  readonly widget?: FieldWidget;
  /** Digits after the decimal point, for `number`, `money` and `percent`. */
  readonly decimals?: number;
  /** An ISO 4217 code, for `money`. */
  readonly currency?: string;
  /** Someone looked at the inferred name and widget and kept them. */
  readonly confirmed?: boolean;
}

export const FIELD_TEXT = [
  'field',
  'help',
  'placeholder',
  'unit',
  'trueLabel',
  'falseLabel',
] as const;
export type FieldPresentationText = Partial<
  Record<'placeholder' | 'unit' | 'trueLabel' | 'falseLabel', string>
>;
export const fieldTextKey = (
  key: (typeof FIELD_TEXT)[number],
  path: string,
): string => `${key}.${path}`;

export const fieldTitleKey = (name: string): string => `field.${name}`;
export const fieldHelpKey = (name: string): string => `help.${name}`;
export const fieldOptionKey = (name: string, value: string): string =>
  `option.${name}.${value}`;

export interface FieldRelationView {
  readonly kind: 'business' | 'person';
  readonly targetKey: string;
  readonly labelField?: string;
  readonly multiple: boolean;
  readonly filterPaths?: readonly string[];
  readonly selectAll?: boolean;
  readonly addRows?: boolean;
}

export interface FieldReadDisplay {
  readonly readComponent?: 'text' | 'badges';
  readonly optionColors?: Readonly<Record<string, string>>;
  readonly grouping?: boolean | undefined;
}

export interface FieldColumnView
  extends FieldPresentationText, FieldReadDisplay {
  readonly name: string;
  readonly type: string;
  readonly title?: string | undefined;
  readonly widget?: FieldWidget | undefined;
  readonly values?: readonly string[] | undefined;
  readonly labels?: Readonly<Record<string, string>> | undefined;
  readonly decimals?: number | undefined;
  readonly currency?: string | undefined;
  readonly readOnly?: boolean | undefined;
  readonly relation?: FieldRelationView | undefined;
  readonly columns?: readonly FieldColumnView[] | undefined;
  readonly from?: string | undefined;
  readonly editOnNewRow?: boolean | undefined;
  readonly defaultValue?: unknown;
}

/** Field metadata from the form fields in `model.json`. */
export interface FieldFacts extends FieldReadDisplay {
  readonly name: string;
  readonly type: string;
  /** Fallback title from the schema. */
  readonly title?: string | undefined;
  /** Fallback help text from the schema. */
  readonly description?: string | undefined;
  /** An enum's values. */
  readonly values?: readonly string[] | undefined;
  readonly scale?: number | undefined;
  readonly defaultValue?: unknown;
  readonly columns?: readonly FieldColumnView[] | undefined;
  readonly relation?: FieldRelationView | undefined;
  readonly readOnly?: boolean | undefined;
  /** Listed in the model’s required fields. */
  readonly required?: boolean | undefined;
}

export type TitleSource = 'locale' | 'schema' | 'name';
export type WidgetSource = 'file' | 'type' | 'name';

export interface FieldDisplay extends FieldPresentationText {
  readonly title: string;
  readonly titleFrom: TitleSource;
  readonly widget: FieldWidget;
  readonly widgetFrom: WidgetSource;
  readonly decimals?: number;
  readonly currency?: string;
  readonly help?: string;
  /** An option's text by its value, for the values that have one. */
  readonly labels?: Readonly<Record<string, string>>;
  /** Inferred from the field's name and not confirmed yet. */
  readonly review: boolean;
}

/** A text of the package, or undefined where no locale has it. */
export type FieldText = (key: string) => string | undefined;

const NUMBER_TYPES = new Set([
  'integer',
  'number',
  'bigInt',
  'float',
  'double',
  'decimal',
  'increments',
]);
const FRACTION_TYPES = new Set(['number', 'float', 'double', 'decimal']);

const MONEY =
  /(?:^|_)(?:amount|price|cost|total|fee|fees|money|budget|salary|payment|subtotal)$/i;
const PERCENT = /(?:^|_)(?:rate|ratio|percent|percentage|pct)$/i;
const PHONE = /(?:^|_)(?:phone|mobile|tel|telephone|cellphone)$/i;
const EMAIL = /(?:^|_)(?:email|mail)$/i;
const URL_NAME = /(?:^|_)(?:url|link|website|homepage)$/i;
const LONG_TEXT =
  /(?:^|_)(?:remark|remarks|note|notes|description|comment|comments|reason|memo|content)$/i;

/** The widget a field gets when `model.json` names none, and whether its type or its name chose it. */
export function inferWidget(facts: FieldFacts): {
  widget: FieldWidget;
  from: WidgetSource;
} {
  const { type, name } = facts;
  if (facts.values?.length) return { widget: 'select', from: 'type' };
  if (type === 'boolean') return { widget: 'toggle', from: 'type' };
  if (type === 'time') return { widget: 'time', from: 'type' };
  if (type === 'localDatetime') return { widget: 'datetime', from: 'type' };
  if (type === 'date') return { widget: 'date', from: 'type' };
  if (type === 'datetime' || type === 'datetimeTz' || type === 'timestamp')
    return { widget: 'datetime', from: 'type' };
  if (type === 'json') return { widget: 'json', from: 'type' };
  if (type === 'text') return { widget: 'textarea', from: 'type' };
  if (NUMBER_TYPES.has(type)) {
    if (FRACTION_TYPES.has(type) && MONEY.test(name))
      return { widget: 'money', from: 'name' };
    if (PERCENT.test(name)) return { widget: 'percent', from: 'name' };
    return { widget: 'number', from: 'type' };
  }
  if (type === 'string' || type === 'char') {
    if (PHONE.test(name)) return { widget: 'phone', from: 'name' };
    if (EMAIL.test(name)) return { widget: 'email', from: 'name' };
    if (URL_NAME.test(name)) return { widget: 'url', from: 'name' };
    if (LONG_TEXT.test(name)) return { widget: 'textarea', from: 'name' };
  }
  return { widget: 'text', from: 'type' };
}

/** The widgets a field of this type can use: the inferred one first. */
export function widgetsFor(facts: FieldFacts): FieldWidget[] {
  const inferred = inferWidget(facts).widget;
  const { type } = facts;
  let fit: FieldWidget[];
  if (facts.values?.length) fit = ['select', 'multiSelect', 'text'];
  else if (type === 'boolean') fit = ['toggle'];
  else if (type === 'time') fit = ['time'];
  else if (type === 'localDatetime') fit = ['datetime'];
  else if (type === 'date') fit = ['date'];
  else if (type === 'datetime' || type === 'datetimeTz' || type === 'timestamp')
    fit = ['datetime', 'date'];
  else if (type === 'json') fit = ['json', 'file', 'files', 'subtable'];
  else if (NUMBER_TYPES.has(type))
    fit = FRACTION_TYPES.has(type)
      ? ['number', 'money', 'percent']
      : ['number', 'percent'];
  else if (
    type === 'string' ||
    type === 'char' ||
    type === 'text' ||
    type === 'uuid'
  )
    fit = ['text', 'textarea', 'phone', 'email', 'url', 'date', 'datetime'];
  else fit = ['text'];
  return [inferred, ...fit.filter((widget) => widget !== inferred)];
}

/** Localized display metadata, with the model as a fallback. */
export function fieldDisplay(
  facts: FieldFacts,
  entry: FieldsFileEntry | undefined,
  text: FieldText,
): FieldDisplay {
  const { name } = facts;
  const localized = text(fieldTitleKey(name));
  const [title, titleFrom]: [string, TitleSource] = localized
    ? [localized, 'locale']
    : facts.title?.trim()
      ? [facts.title.trim(), 'schema']
      : [name, 'name'];
  const inferred = inferWidget(facts);
  const fits = widgetsFor(facts);
  const [widget, widgetFrom]: [FieldWidget, WidgetSource] =
    entry?.widget && fits.includes(entry.widget)
      ? [entry.widget, 'file']
      : [inferred.widget, inferred.from];
  const numeric =
    widget === 'number' || widget === 'money' || widget === 'percent';
  const decimals = numeric
    ? (entry?.decimals ??
      (FRACTION_TYPES.has(facts.type) ? facts.scale : undefined))
    : undefined;
  const help = text(fieldHelpKey(name)) || facts.description?.trim();
  const labels: Record<string, string> = {};
  for (const value of facts.values ?? []) {
    const label = text(fieldOptionKey(name, value));
    if (label) labels[value] = label;
  }
  return {
    ...Object.fromEntries(
      FIELD_TEXT.slice(2).flatMap((key) => {
        const value = text(fieldTextKey(key, name));
        return value ? [[key, value]] : [];
      }),
    ),
    title,
    titleFrom,
    widget,
    widgetFrom,
    ...(decimals !== undefined ? { decimals } : {}),
    ...(widget === 'money' ? { currency: entry?.currency ?? 'CNY' } : {}),
    ...(help ? { help } : {}),
    ...(Object.keys(labels).length ? { labels } : {}),
    review:
      !entry?.confirmed && (titleFrom === 'name' || widgetFrom === 'name'),
  };
}

export function orderFields<T extends { readonly name: string }>(
  fields: readonly T[],
  order?: readonly string[],
): readonly T[] {
  if (!order?.length) return fields;
  const ranks = new Map(order.map((name, index) => [name, index]));
  return [...fields].sort(
    (a, b) =>
      (ranks.get(a.name) ?? order.length) - (ranks.get(b.name) ?? order.length),
  );
}

function viewDisplay(shown: FieldDisplay) {
  const {
    widget,
    decimals,
    currency,
    help,
    placeholder,
    unit,
    trueLabel,
    falseLabel,
  } = shown;
  return {
    widget,
    ...(decimals === undefined ? {} : { decimals }),
    ...(currency ? { currency } : {}),
    ...(help ? { help } : {}),
    ...(placeholder ? { placeholder } : {}),
    ...(unit ? { unit } : {}),
    ...(trueLabel ? { trueLabel } : {}),
    ...(falseLabel ? { falseLabel } : {}),
  };
}

/** The views of `access`, in the collection's field order, named and shown as `display` says. */
export function fieldViews(
  access: ReadonlyMap<string, VisibleAccess>,
  fields: readonly FieldFacts[],
  display?: (field: FieldFacts) => FieldDisplay,
  order?: readonly string[],
): ApprovalFieldView[] {
  const byName = new Map(fields.map((field) => [field.name, field]));
  const ordered = [
    ...orderFields(fields, order)
      .map((field) => field.name)
      .filter((name) => access.has(name)),
    ...[...access.keys()].filter((name) => !byName.has(name)),
  ];
  function presentColumns(
    columns: readonly FieldColumnView[],
    path: string,
  ): FieldColumnView[] {
    return columns.map((column) => {
      const name = `${path}.${column.name}`;
      const shown = display?.({ ...column, name });
      return {
        ...column,
        ...(shown
          ? {
              ...viewDisplay(shown),
              title: shown.titleFrom === 'name' ? column.name : shown.title,
              ...(shown.labels ? { labels: shown.labels } : {}),
            }
          : {}),
        ...(column.columns
          ? { columns: presentColumns(column.columns, name) }
          : {}),
      };
    });
  }
  return ordered.map((name) => {
    const field = byName.get(name);
    const values = field?.values;
    const shown = field && display ? display(field) : undefined;
    return {
      name,
      title: shown?.title ?? field?.title ?? name,
      interface: field?.type ?? 'string',
      ...(field?.defaultValue === undefined
        ? {}
        : { defaultValue: field.defaultValue }),
      ...(field?.columns
        ? { columns: presentColumns(field.columns, name) }
        : {}),
      ...(field?.required ? { nullable: false as const } : {}),
      ...(field?.relation ? { relation: field.relation } : {}),
      ...(field?.grouping === undefined ? {} : { grouping: field.grouping }),
      ...(field?.readComponent ? { readComponent: field.readComponent } : {}),
      ...(field?.optionColors ? { optionColors: field.optionColors } : {}),
      permission: field?.readOnly ? 'read' : access.get(name)!,
      ...(shown ? viewDisplay(shown) : {}),
      ...(values
        ? {
            options: {
              values,
              ...(shown?.labels ? { labels: shown.labels } : {}),
            },
          }
        : {}),
    };
  });
}
