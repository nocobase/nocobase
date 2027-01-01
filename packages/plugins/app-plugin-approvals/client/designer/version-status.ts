import type { Translate } from '../lib/i18n.js';
import type { ApprovalVersionView } from '../../shared/management-views.js';

export type VersionTone = 'active' | 'frozen' | 'draft';

/** A version's state as the header names it. */
export function versionStatusLabel(
  t: Translate,
  version: ApprovalVersionView,
  approvalEnabled: boolean,
): { label: string; tone: VersionTone } {
  if (version.current)
    return approvalEnabled
      ? { label: t('admin.designerView.versionActive'), tone: 'active' }
      : { label: t('admin.designerView.versionCurrent'), tone: 'frozen' };
  if (version.frozen)
    return { label: t('admin.designerView.versionFrozen'), tone: 'frozen' };
  return { label: t('admin.designerView.versionDraft'), tone: 'draft' };
}

/** The versions beside `excludeNo` that can still change and are not in use, the latest first. */
export function otherDraftVersions(
  versions: readonly ApprovalVersionView[],
  excludeNo: number,
): ApprovalVersionView[] {
  return versions
    .filter(
      (version) =>
        version.no !== excludeNo && !version.frozen && !version.current,
    )
    .sort((a, b) => b.no - a.no);
}
