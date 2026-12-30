import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

import type { RunResult } from '../../../shared/contracts.js';
import type { ItemResult } from '../../../shared/runs.js';
import { StatusBadge } from '../../components/status-badge.js';
import { USER_SYNC_NAMESPACE } from '../../namespace.js';

type Tone =
  'success' | 'warning' | 'destructive' | 'info' | 'linked' | 'neutral';

/** Tones `StatusBadge` does not have. The themes have no violet but the one of the charts. */
const TONE_CLASSES = {
  destructive: 'bg-destructive/10 text-destructive',
  linked: 'bg-chart-3/10 text-chart-3',
} as const;

const RESULT_TONES = {
  success: 'success',
  partial: 'warning',
  failed: 'destructive',
} as const satisfies Record<RunResult, Tone>;

const OUTCOME_TONES = {
  create: 'success',
  link: 'linked',
  update: 'info',
  error: 'destructive',
  ignore: 'neutral',
  reminder: 'warning',
} as const satisfies Record<ItemResult, Tone>;

function ToneBadge({
  tone,
  children,
}: {
  readonly tone: Tone;
  readonly children: string;
}): ReactElement {
  return tone === 'destructive' || tone === 'linked' ? (
    <StatusBadge className={TONE_CLASSES[tone]}>{children}</StatusBadge>
  ) : (
    <StatusBadge tone={tone}>{children}</StatusBadge>
  );
}

/** How a sync ended. */
export function ResultBadge({
  result,
}: {
  readonly result: RunResult;
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  return (
    <ToneBadge tone={RESULT_TONES[result]}>{t(`result.${result}`)}</ToneBadge>
  );
}

/** How a department changes. */
export function ChangeBadge({
  change,
}: {
  readonly change: 'renamed' | 'moved';
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  return <ToneBadge tone='info'>{t(`tree.${change}`)}</ToneBadge>;
}

/** What happens, or happened, to a user or a department. */
export function OutcomeBadge({
  outcome,
}: {
  readonly outcome: ItemResult;
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  return (
    <ToneBadge tone={OUTCOME_TONES[outcome]}>
      {t(`outcome.${outcome}`)}
    </ToneBadge>
  );
}
