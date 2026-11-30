/** What the page calls each grouping: the application names a subject's group (a project) and, with one kind, the subject. */
import { useTranslation } from '@nocobase/i18n/client';

import type { UsageGroupBy } from '../../../shared/reports.js';
import { useText, useVocabulary } from '../../hooks/use-vocabulary.js';

export function useGroupLabel(): {
  readonly groupTitle: string;
  readonly groupLabel: (group: UsageGroupBy) => string;
} {
  const { t } = useTranslation();
  const text = useText();
  const { subjects } = useVocabulary();
  const groupTitle = text(
    subjects.find((subject) => subject.groupTitle)?.groupTitle,
    t('usage.groups.group'),
  );
  const own = subjects.filter((subject) => subject.groupTitle);
  const subjectTitle =
    own.length === 1
      ? text(own[0]?.title, t('usage.groups.subject'))
      : t('usage.groups.subject');
  return {
    groupTitle,
    groupLabel: (group) =>
      group === 'group'
        ? groupTitle
        : group === 'subject'
          ? subjectTitle
          : group === 'person'
            ? t('usagePage.detail.person')
            : t(`usage.groups.${group}`),
  };
}
