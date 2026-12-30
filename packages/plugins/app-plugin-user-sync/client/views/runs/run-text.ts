import { useLocale, useTranslation } from '@nocobase/i18n/client';
import { useMemo } from 'react';

import type { RunResult } from '../../../shared/contracts.js';
import type {
  ItemChange,
  ItemKind,
  ItemNote,
  ItemResult,
  RunCounts,
} from '../../../shared/runs.js';
import { USER_SYNC_NAMESPACE } from '../../namespace.js';

/** The number of each outcome, in the order the pages list them. */
export const OUTCOMES: readonly (readonly [ItemResult, keyof RunCounts])[] = [
  ['create', 'created'],
  ['link', 'linked'],
  ['update', 'updated'],
  ['error', 'errors'],
  ['ignore', 'ignored'],
  ['reminder', 'reminders'],
];

export const writtenCount = ({ created, linked, updated }: RunCounts): number =>
  created + linked + updated;

/**
 * Whether writing stopped before the end. A sync that went through is only `failed` when every item had an error and
 * nothing was written.
 */
export const wasInterrupted = ({
  result,
  counts,
}: {
  readonly result: RunResult | null;
  readonly counts: RunCounts;
}): boolean =>
  result === 'failed' && (writtenCount(counts) > 0 || counts.errors === 0);

/** Whether a sync went through without writing anything, because every item had an error. */
export const wroteNothing = (
  run: Parameters<typeof wasInterrupted>[0],
): boolean => run.result === 'failed' && !wasInterrupted(run);

/** Notes with a text for each value of a parameter. */
const VARIANTS: Readonly<Record<string, string>> = {
  LINKED_AUTO: 'by',
  USERNAME_EMPTY: 'reason',
};

export interface RunText {
  readonly number: (value: number) => string;
  readonly dateTime: (value: string) => string;
  readonly note: (note: ItemNote) => string;
  readonly change: (change: ItemChange, kind?: ItemKind) => string;
  /** "Created 5, Linked 1", without the outcomes nothing had. */
  readonly tally: (counts: RunCounts, only?: readonly ItemResult[]) => string;
}

export function useRunText(): RunText {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const { locale } = useLocale();
  return useMemo(() => {
    const numbers = new Intl.NumberFormat(locale);
    const times = new Intl.DateTimeFormat(locale, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
    return {
      number: (value) => numbers.format(value),
      dateTime: (value) => times.format(new Date(value)),
      note: ({ code, params }) => {
        const variant = VARIANTS[code];
        const key = variant ? `${code}.${params?.[variant]}` : code;
        return t(
          params?.withDepartment
            ? `note.${key}_WITH_DEPARTMENT`
            : `note.${key}`,
          params,
        );
      },
      change: ({ field, from, to }, kind) => {
        if (kind === 'department')
          return t(field === 'parent' ? 'tree.wasUnder' : 'tree.was', {
            name: from ?? t('tree.top'),
          });
        if (field === 'primaryDepartment' || field === 'department')
          return t(
            from === null
              ? `change.${field}Added`
              : to === null
                ? `change.${field}Ended`
                : `change.${field}`,
            { from, to },
          );
        const shown = (value: string | null) =>
          value ?? t(field === 'email' ? 'change.placeholder' : 'change.none');
        return t(`change.${field}`, { from: shown(from), to: shown(to) });
      },
      tally: (counts, only) =>
        OUTCOMES.filter(
          ([result, key]) =>
            counts[key] > 0 && (!only || only.includes(result)),
        )
          .map(([result, key]) =>
            t('outcome.count', {
              outcome: t(`outcome.${result}`),
              count: counts[key],
              value: numbers.format(counts[key]),
            }),
          )
          .join(t('outcome.separator')),
    };
  }, [t, locale]);
}
