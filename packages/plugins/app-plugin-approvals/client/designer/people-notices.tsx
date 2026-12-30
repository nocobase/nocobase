/** What someone has to do about a version's people, at the top of its page (ui.md 5.3), with links to the steps. */
import { Loader, UserPen } from 'lucide-react';
import type { ReactElement } from 'react';

import { Button } from '#components/ui/button';
import type { ApprovalVersionDetail } from '../../shared/management-views.js';
import { useApprovalFlowsTranslation } from '../lib/i18n.js';
import { LockedNotice } from './header.js';
import { unresolvedSteps } from './step-people.js';

export function PeopleNotices({
  version,
  order,
  stepName,
  onStep,
  onAdjust,
  adjusting,
}: {
  readonly version: ApprovalVersionDetail;
  /** Every step in the order of the flow, `start` first. */
  readonly order: readonly string[];
  readonly stepName: (key: string) => string;
  /** Opens a step's people. */
  readonly onStep: (key: string) => void;
  /** Copies the version to change its people; absent when this person may not, or need not. */
  readonly onAdjust?: (() => void) | undefined;
  readonly adjusting: boolean;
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
  if (!onAdjust && !unresolved.length && !outdated.length) return null;
  return (
    <div className='grid gap-2'>
      {onAdjust ? (
        <LockedNotice
          actions={
            <Button
              size='sm'
              variant='outline'
              className='text-foreground'
              disabled={adjusting}
              onClick={onAdjust}
            >
              {adjusting ? (
                <Loader aria-hidden className='animate-spin' />
              ) : (
                <UserPen aria-hidden />
              )}
              {t('admin.environmentPeople.adjust')}
            </Button>
          }
        >
          {t(
            `admin.environmentPeople.${version.frozen ? 'frozenNotice' : 'activeNotice'}`,
          )}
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
