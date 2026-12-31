/** People and times as the pages show them (ui.md section 3.2). */
import type { ApprovalUserRef } from '../../shared/views.js';
import type { Translate } from './i18n.js';

/** How pages refer to a document: its number, or `#` and its id while it has none. */
export const documentReference = (document: {
  readonly id: string;
  readonly documentNo?: string | null;
}): string => document.documentNo ?? `#${document.id}`;

export function approvalFieldName(t: Translate, field: string): string {
  switch (field) {
    case 'name':
    case 'icon':
    case 'category':
    case 'description':
      return t(`admin.basic.${field}`);
    case 'summary':
      return t('admin.display.summaryTitle');
    case 'title':
    case 'localizedTitles':
      return t('admin.display.title');
    case 'numbering':
      return t('admin.display.numbering.title');
    case 'refKey':
      return t('admin.events.refKey');
    case 'startFormOrder':
      return t('admin.tabs.layout');
    default:
      return t('admin.tabs.basic');
  }
}

/** `A, B, C` and, past three, `A, B and 2 more`; the full list is the title. */
export function formatPeople(
  t: Translate,
  people: readonly (ApprovalUserRef | null | undefined)[],
): { text: string; title: string } {
  const names = people
    .filter((person): person is ApprovalUserRef => Boolean(person))
    .map((person) => person.nickname);
  const separator = t('center.people.separator');
  const title = names.join(separator);
  if (names.length <= 3) return { text: title, title };
  return {
    text: t('center.people.more', {
      names: names.slice(0, 2).join(separator),
      count: names.length - 2,
    }),
    title,
  };
}

export {
  formatTime,
  formatValue,
  formatFieldValue,
  currencySymbol,
  formatNumber,
  formatShownValue,
} from '../../shared/value-format.js';

/** Wide fields take the whole row of a two-column form. */
export const isWideField = (type: string): boolean =>
  type === 'text' || type === 'json' || type === 'richText';

/** A field takes the whole row by its widget, or by its type from a server that sends none. */
export const isWideView = (field: {
  readonly interface: string;
  readonly widget?: string;
}): boolean =>
  field.widget
    ? ['textarea', 'json', 'files', 'subtable'].includes(field.widget)
    : isWideField(field.interface);

/** How long something has waited since `since`: minutes, hours or days. */
/** Whether `since` lies more than `ms` before `now`. */
export function olderThan(
  since: string,
  ms: number,
  now: number = Date.now(),
): boolean {
  return now - new Date(since).getTime() > ms;
}

export function formatWaited(
  t: Translate,
  since: string,
  now: number = Date.now(),
): string {
  const minutes = Math.floor((now - new Date(since).getTime()) / 60_000);
  if (!Number.isFinite(minutes) || minutes < 1) return t('center.wait.now');
  if (minutes < 60) return t('center.wait.minutes', { count: minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return t('center.wait.hours', { count: hours });
  return t('center.wait.days', { count: Math.floor(hours / 24) });
}
