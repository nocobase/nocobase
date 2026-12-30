/** The user filter of a sync source, which finds everybody where the filter of a sign-in finds one person. */
import { FilterParser } from 'ldapts';

import { balancedFilter } from '../config.js';

const PLACEHOLDER = /\{\{\s*username\s*\}\}/gu;
/** The innermost items of a filter, such as `(uid={{username}})`; a parenthesis in a value is written as `\28`. */
const ITEM = /\(([^()]*)\)/gu;
/** An item that compares with `=`, the only comparison `*` has a meaning in. */
const EQUALITY = /^([^=<>~:]+)=(.*)$/su;

/** Whether a text is a filter that can be sent to a directory as it is. */
export function isSearchFilter(filter: string): boolean {
  if (!balancedFilter(filter) || filter.includes('{{')) return false;
  try {
    FilterParser.parseString(filter.trim());
    return true;
  } catch {
    return false;
  }
}

/**
 * The filter that finds everybody the user filter of a sign-in can find: `*` in place of what was typed. `undefined`
 * when `*` means nothing where the placeholder is, as in `(uid>={{username}})`.
 */
export function everyoneFilter(signInFilter: string): string | undefined {
  let usable = true;
  const filter = signInFilter.replace(ITEM, (item, content: string) => {
    if (content.search(PLACEHOLDER) < 0) return item;
    const [, attribute, value] = EQUALITY.exec(content) ?? [];
    if (attribute === undefined || attribute.includes('{{')) {
      usable = false;
      return item;
    }
    return `(${attribute}=${value.replace(PLACEHOLDER, '*').replace(/\*{2,}/gu, '*')})`;
  });
  return usable && isSearchFilter(filter) ? filter.trim() : undefined;
}
