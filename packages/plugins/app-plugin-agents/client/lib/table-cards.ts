/**
 * Classes that turn a settings list's table into card rows on a phone: the header goes, each row wraps its cells,
 * the first cell (the item's name) takes the whole first line and the rest follow beneath it. Wide screens keep the
 * table as it is.
 */
export const PHONE_CARD_TABLE: string = [
  'max-sm:block',
  'max-sm:[&_thead]:hidden',
  'max-sm:[&_tbody]:block',
  'max-sm:[&_tbody_tr]:flex',
  'max-sm:[&_tbody_tr]:flex-wrap',
  'max-sm:[&_tbody_tr]:items-center',
  'max-sm:[&_tbody_tr]:gap-x-3',
  'max-sm:[&_tbody_tr]:gap-y-1.5',
  'max-sm:[&_tbody_tr]:px-3',
  'max-sm:[&_tbody_tr]:py-3',
  'max-sm:[&_tbody_td]:p-0',
  'max-sm:[&_tbody_td]:whitespace-normal',
  'max-sm:[&_tbody_td:first-child]:basis-full',
  'max-sm:[&_tbody_td:last-child]:ml-auto',
].join(' ');
