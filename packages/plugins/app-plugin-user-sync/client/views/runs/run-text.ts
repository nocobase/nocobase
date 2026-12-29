import { useLocale, useTranslation } from '@nocobase/i18n/client';
import { useMemo } from 'react';

import type { RunResult } from '../../../shared/contracts.js';
import type {
  ItemChange,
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

/** Notes with a text for each value of a parameter. */
const VARIANTS: Readonly<Record<string, string>> = {
  LINKED_AUTO: 'by',
  USERNAME_EMPTY: 'reason',
};

export interface RunText {
  readonly number: (value: number) => string;
  readonly dateTime: (value: string) => string;
  readonly note: (note: ItemNote) => string;
  readonly change: (change: ItemChange) => string;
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
        return t(
          variant ? `note.${code}.${params?.[variant]}` : `note.${code}`,
          params,
        );
      },
      change: ({ field, from, to }) => {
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
