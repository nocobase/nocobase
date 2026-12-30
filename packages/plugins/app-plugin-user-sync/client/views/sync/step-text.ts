/** The titles and descriptions of the steps that depend on what was read or written. */
import { useTranslation } from '@nocobase/i18n/client';
import { useMemo } from 'react';

import type {
  ReviewDepartment,
  ReviewUser,
  RunCounts,
} from '../../../shared/runs.js';
import { USER_SYNC_NAMESPACE } from '../../namespace.js';
import { useRunText, writtenCount } from '../runs/run-text.js';
import type { ItemsLoaded } from './use-items.js';
import type { SyncProcess } from './use-sync.js';

/** How many there are, and what choosing in bulk does. */
export function useReviewText(users: readonly ReviewUser[]): string {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const text = useRunText();
  return useMemo(() => {
    const bulk = users.filter(({ bulkLinkable }) => bulkLinkable);
    return [
      t('review.description', {
        count: users.length,
        value: text.number(users.length),
      }),
      ...(bulk.length ? [t('review.bulkHint')] : []),
      ...(bulk.some(({ nameDiffers, name }) => nameDiffers || name === null)
        ? [t('review.namesHint')]
        : []),
    ].join(' ');
  }, [users, t, text]);
}

export function useDepartmentText(
  departments: readonly ReviewDepartment[],
): string {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const text = useRunText();
  return [
    t('departments.description', {
      count: departments.length,
      value: text.number(departments.length),
    }),
    ...(departments.length > 1 &&
    departments.some(({ canRename }) => !canRename)
      ? [t('departments.bulkHint')]
      : []),
  ].join(' ');
}

const NO_COUNTS: RunCounts = {
  created: 0,
  linked: 0,
  updated: 0,
  errors: 0,
  ignored: 0,
  reminders: 0,
};

/** The title, and how much will be written. */
export function usePreviewText({
  preview,
  choices,
  departmentChoices,
}: SyncProcess): {
  readonly title: string;
  readonly description: string;
} {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const text = useRunText();
  const counts = preview?.counts ?? NO_COUNTS;
  const written = writtenCount(counts);
  const rest = counts.errors + counts.ignored;
  const always = [...choices.values(), ...departmentChoices.values()].some(
    ({ action }) => action === 'ignoreAlways',
  );
  const parts = written
    ? [
        t('preview.willWrite', {
          count: written,
          value: text.number(written),
          summary: text.tally(counts, ['create', 'link', 'update']),
        }),
        ...(rest
          ? [
              t('preview.willSkip', {
                count: rest,
                value: text.number(rest),
                summary: text.tally(counts, ['error', 'ignore']),
              }),
            ]
          : []),
      ]
    : [t(always ? 'preview.onlyAlways' : 'preview.nothing')];
  return { title: t('step.preview'), description: parts.join(' ') };
}

/** What the sync came to, in one line, or nothing until that is known. */
export function useDoneText(
  { run, savedAlways }: SyncProcess,
  ignoredOnce: ItemsLoaded,
):
  | {
      readonly title: string;
      readonly description: string;
    }
  | undefined {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const text = useRunText();
  if (!run) return undefined;
  const { counts, sourceName: name } = run;
  const values = (count: number) => ({ count, value: text.number(count) });
  const written = writtenCount(counts) > 0;
  const maybeIdle = !written && !counts.errors && !savedAlways;
  if (maybeIdle && counts.ignored && !ignoredOnce.data && !ignoredOnce.error)
    return undefined;
  // What is always ignored needs no attention, so only what was ignored this time counts.
  const idle = maybeIdle && (!counts.ignored || ignoredOnce.data?.total === 0);
  return {
    title: counts.errors
      ? t('done.withErrors', values(counts.errors))
      : !idle
        ? // Without errors, only departments of written accounts can be missing.
          t(run.result === 'partial' ? 'result.partial' : 'done.finished')
        : counts.reminders
          ? t('done.onlyReminders', values(counts.reminders))
          : t('done.upToDate'),
    description: written
      ? t('done.written', { name })
      : savedAlways
        ? t('done.savedAlways')
        : idle && !counts.reminders
          ? t('done.same', { name })
          : t('done.nothingWritten'),
  };
}
