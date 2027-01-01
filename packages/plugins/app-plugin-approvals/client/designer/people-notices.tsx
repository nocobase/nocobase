/** What someone has to do about a version's people, at the top of its page (ui.md 5.3), with links to the steps. */
import type { ReactElement } from 'react';

import { Button } from '#components/ui/button';
import type {
  ApprovalVersionDetail,
  ApprovalVersionView,
} from '../../shared/management-views.js';
import { useApprovalFlowsTranslation } from '../lib/i18n.js';
import { LockedNotice } from './header.js';
import { unresolvedSteps } from './step-people.js';

const NO_DRAFTS: readonly ApprovalVersionView[] = [];

export function PeopleNotices({
  version,
  order,
  stepName,
  onStep,
  onCopy,
  copying,
  drafts = NO_DRAFTS,
  onOpenVersion,
  onOpenHistory,
}: {
  readonly version: ApprovalVersionDetail;
  /** Every step in the order of the flow, `start` first. */
  readonly order: readonly string[];
  readonly stepName: (key: string) => string;
  /** Opens a step's people. */
  readonly onStep: (key: string) => void;
  /** Copies the version, whose people can only change on the copy; absent when this person may not, or need not. */
  readonly onCopy?: (() => void) | undefined;
  readonly copying: boolean;
  /** The approval's other drafts, the latest first (`otherDraftVersions`): the notice leads to them instead of copying. */
  readonly drafts?: readonly ApprovalVersionView[] | undefined;
  /** Opens another version; without it the notice always offers the copy. */
  readonly onOpenVersion?: ((no: number) => void) | undefined;
  /** Opens the version history, offered beside the latest of several drafts. */
  readonly onOpenHistory?: (() => void) | undefined;
}): ReactElement | null {
  const { t } = useApprovalFlowsTranslation();
  const unresolved = unresolvedSteps(version);
  const outdated = version.frozen ? [] : version.defaultsUpdated;
  const links = (keys: readonly string[]) =>
    [...keys]
      .sort((a, b) => order.indexOf(a) - order.indexOf(b))
      .map((key) => (
        <Button
          key={key}
          variant='link'
          size='xs'
          className='h-auto px-0'
          onClick={() => onStep(key)}
        >
          {stepName(key)}
        </Button>
      ));
  const latest = onOpenVersion ? drafts[0] : undefined;
  const lockedText = (): string => {
    const reason = version.frozen ? 'frozen' : 'active';
    if (!latest) return t(`admin.environmentPeople.${reason}Notice`);
    if (drafts.length > 1)
      return t(`admin.environmentPeople.${reason}DraftsNotice`, {
        total: drafts.length,
        no: latest.no,
      });
    const imported = latest.source === 'import' || latest.source === 'package';
    return t(
      `admin.environmentPeople.${reason}${imported ? 'Imported' : 'Draft'}Notice`,
      { no: latest.no },
    );
  };
  const action = (label: string, onClick: () => void, disabled = false) => (
    <Button
      size='xs'
      variant='link'
      className='h-auto px-0 py-0 text-xs'
      disabled={disabled}
      onClick={onClick}
    >
      {label}
    </Button>
  );
  if (!onCopy && !unresolved.length && !outdated.length) return null;
  return (
    <div className='grid gap-2'>
      {onCopy ? (
        <LockedNotice
          actions={
            latest && onOpenVersion ? (
              <>
                {action(
                  t('admin.environmentPeople.openVersion', { no: latest.no }),
                  () => onOpenVersion(latest.no),
                )}
                {drafts.length > 1 && onOpenHistory
                  ? action(
                      t('admin.versionPage.versions.history'),
                      onOpenHistory,
                    )
                  : null}
              </>
            ) : (
              action(t('admin.environmentPeople.copy'), onCopy, copying)
            )
          }
        >
          {lockedText()}
        </LockedNotice>
      ) : null}
      {unresolved.length ? (
        <LockedNotice warning actions={links(unresolved)}>
          {t('admin.environmentPeople.missingNotice')}
        </LockedNotice>
      ) : null}
      {outdated.length ? (
        <LockedNotice warning actions={links(outdated)}>
          {t('admin.environmentPeople.defaultsNotice')}
        </LockedNotice>
      ) : null}
    </div>
  );
}
