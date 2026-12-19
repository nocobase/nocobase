import type { useTranslation } from '@nocobase/i18n/client';

import {
  CURRENT_USER,
  boundDay,
  takesNoValue,
  type TableSource,
  type TableViewFilter,
} from '../../../shared/table-views.js';
import type { TableViewColumnSpec } from './table-views.js';

type Translate = ReturnType<typeof useTranslation>['t'];

/** A condition's value as people read it: an option's name, a relative range, "Me", or a day. */
export function describeValue(
  source: TableSource,
  columns: readonly TableViewColumnSpec<unknown>[],
  filter: TableViewFilter,
  t: Translate,
  locale: string,
): string {
  const field = source.fields[filter.field];
  if (takesNoValue(filter.op)) return '';
  if (filter.op === 'within')
    return typeof filter.value === 'number'
      ? t('tableViews.ranges.lastDays', { count: filter.value })
      : t(`tableViews.ranges.${filter.value}`);
  if (field?.type === 'enum')
    return (
      columns
        .find((column) => column.id === filter.field)
        ?.options?.find((option) => option.value === filter.value)?.label ??
      String(filter.value)
    );
  if (field?.type === 'user' && filter.value === CURRENT_USER)
    return t('tableViews.me');
  if (
    field?.type === 'date' ||
    field?.type === 'datetime' ||
    field?.type === 'datetimeTz'
  ) {
    const day = boundDay(field.type, filter.value);
    if (day)
      return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(
        new Date(day.year, day.month - 1, day.day),
      );
  }
  return String(filter.value);
}

/** A whole condition, such as "Status is In use" or "Purchased on this month". */
export function describeFilter(
  source: TableSource,
  columns: readonly TableViewColumnSpec<unknown>[],
  filter: TableViewFilter,
  t: Translate,
  locale: string,
): string {
  const name =
    columns.find((column) => column.id === filter.field)?.label ?? filter.field;
  const value = describeValue(source, columns, filter, t, locale);
  return [name, t(`tableViews.ops.${filter.op}`), value]
    .filter(Boolean)
    .join(' ');
}
