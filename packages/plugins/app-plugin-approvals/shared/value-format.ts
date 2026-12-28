type Translate = (key: string) => string;

/**
 * A time in the reader's language, as the task center shows it: `Dec 23, 08:49 AM` this year, with the year otherwise;
 * the title holds the full date and time. Without a `locale` it follows the browser's (or the server's) own.
 */
export function formatTime(
  value: string | null | undefined,
  locale?: string,
  now: Date = new Date(),
): { text: string; title: string } {
  if (!value) return { text: '', title: '' };
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return { text: value, title: value };
  const text = new Intl.DateTimeFormat(locale, {
    ...(date.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }),
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
  const title = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'medium',
  }).format(date);
  return { text, title };
}

/** A calendar day in the reader's language; it belongs to no time zone, so it never moves to another day. */
function formatDay(value: string, locale?: string): string {
  const day = value.slice(0, 10);
  const date = new Date(`${day}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return day;
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(date);
}

/** A field value as read-only text. */
export function formatValue(t: Translate, value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean')
    return value ? t('center.values.yes') : t('center.values.no');
  if (Array.isArray(value))
    return value
      .map((item) => formatValue(t, item))
      .join(t('center.people.separator'));
  if (typeof value === 'object') return JSON.stringify(value);
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'bigint')
    return value.toString();
  return '—';
}

const NUMERIC = new Set([
  'integer',
  'bigInt',
  'float',
  'double',
  'decimal',
  'number',
]);

/** Groups the integer part of a plain decimal string, keeping its fraction as written (`1234.50` → `1,234.50`). */
function groupDecimal(text: string): string {
  const match = /^(-?)(\d+)(\.\d+)?$/.exec(text);
  if (!match) return text;
  const [, sign = '', whole = '', fraction = ''] = match;
  return `${sign}${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}${fraction}`;
}

/**
 * A field's value as read-only text by its type: grouped numbers, and dates and times in `locale`; everything else as
 * `formatValue`.
 */
export function formatFieldValue(
  t: Translate,
  type: string,
  value: unknown,
  locale?: string,
): string {
  if (NUMERIC.has(type)) {
    if (typeof value === 'number' && Number.isFinite(value))
      return groupDecimal(String(value));
    if (typeof value === 'string') return groupDecimal(value);
  }
  if (
    // A local date and time carries no zone, so it reads as the same wall clock everywhere.
    ['datetime', 'timestamp', 'localDatetime'].includes(type) &&
    typeof value === 'string'
  ) {
    const text = formatTime(value, locale).text;
    if (text) return text;
  }
  if (type === 'date' && typeof value === 'string')
    return formatDay(value, locale);
  return formatValue(t, value);
}

const CURRENCY_SYMBOLS: Readonly<Record<string, string>> = {
  CNY: '¥',
  USD: '$',
  EUR: '€',
  JPY: '¥',
  GBP: '£',
  HKD: 'HK$',
};

/** The sign a money field shows before its value. */
export const currencySymbol = (code: string | undefined): string =>
  code ? (CURRENCY_SYMBOLS[code] ?? `${code} `) : '';

/** A number at `decimals` digits, grouped: `48000` at 2 → `48,000.00`; text that is not a number as written. */
export function formatNumber(
  value: unknown,
  decimals?: number,
  grouping = true,
): string | undefined {
  const text =
    typeof value === 'number' || typeof value === 'bigint'
      ? String(value)
      : typeof value === 'string'
        ? value.trim()
        : undefined;
  if (text === undefined || !/^-?\d+(\.\d+)?$/.test(text)) return undefined;
  let fixed = text;
  if (decimals !== undefined) {
    const [whole = '0', fraction = ''] = text.replace('-', '').split('.');
    const padded = (fraction + '0'.repeat(decimals)).slice(0, decimals);
    const rounding = fraction.length > decimals;
    fixed = rounding
      ? Number(text).toFixed(decimals)
      : `${text.startsWith('-') ? '-' : ''}${whole}${decimals ? `.${padded}` : ''}`;
  }
  return grouping ? groupDecimal(fixed) : fixed;
}

/** A field's value as read-only text by how it is shown: option texts, money, percentages; else by its type. */
export function formatShownValue(
  t: Translate,
  field: {
    readonly interface: string;
    readonly widget?: string;
    readonly decimals?: number;
    readonly grouping?: boolean;
    readonly currency?: string;
    readonly unit?: string;
    readonly trueLabel?: string;
    readonly falseLabel?: string;
    readonly options?: { readonly labels?: Readonly<Record<string, string>> };
  },
  value: unknown,
  locale?: string,
): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') {
    const label = value ? field.trueLabel : field.falseLabel;
    if (label) return label;
  }
  const labels = field.options?.labels;
  if (field.widget === 'multiSelect' && Array.isArray(value))
    return (
      value
        .map((option) =>
          typeof option === 'string' ? (labels?.[option] ?? option) : '',
        )
        .join(t('center.people.separator')) || '—'
    );
  if (labels && typeof value === 'string' && labels[value] !== undefined)
    return labels[value];
  if (
    field.widget === 'money' ||
    field.widget === 'percent' ||
    field.widget === 'number'
  ) {
    const number = formatNumber(
      field.widget === 'percent' && typeof value === 'number'
        ? value * 100
        : value,
      field.decimals,
      field.grouping,
    );
    if (number !== undefined) {
      const shown =
        field.widget === 'money'
          ? `${currencySymbol(field.currency)}${number}`
          : field.widget === 'percent'
            ? `${number}%`
            : number;
      return field.unit ? `${shown} ${field.unit}` : shown;
    }
  }
  return formatFieldValue(t, field.interface, value, locale);
}
