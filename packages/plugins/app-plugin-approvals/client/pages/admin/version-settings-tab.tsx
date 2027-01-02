/**
 * More settings tab of the community version page: read-only Document display (including document numbering)
 * and Notifications overview. Community edition omits the Print section.
 */
import { Bell, LayoutList } from 'lucide-react';
import { useMemo, type ReactElement } from 'react';
import { useSearchParams } from 'react-router';

import {
  ApprovalDisplay,
  documentFieldTitle,
  fieldInterface,
  SettingsLayout,
  type SettingsNavItem,
} from '../../designer/index.js';
import type { ApprovalDisplayField } from '../../designer/approval-display.js';
import { versionPermissions } from '../../lib/flow-describe.js';
import { useApprovalFlowsTranslation } from '../../lib/i18n.js';
import type { PackageText } from '../../lib/package-text.js';
import {
  readDocumentModel,
  type ApprovalInfo,
  type Flow,
} from '../../../shared/definition.js';
import type { ApprovalVersionDetail } from '../../../shared/management-views.js';
import { NotificationsOverview } from './version-overviews.js';

type CommunitySettingsSection = 'display' | 'notifications';

const LOCALE_FILE = /^locales\/([^/]+)\.json$/;

export function VersionSettingsTab({
  flowKey,
  approvalName,
  version,
  info,
  flow,
  text,
  language,
  timeZone,
}: {
  readonly flowKey: string;
  readonly approvalName: string;
  readonly version: ApprovalVersionDetail;
  readonly info: ApprovalInfo | undefined;
  readonly flow: Flow | undefined;
  readonly text: PackageText;
  readonly language: string;
  readonly timeZone: string | undefined;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const [search, setSearch] = useSearchParams();
  const rawSection = search.get('section');
  const section: CommunitySettingsSection =
    rawSection === 'notifications' ? 'notifications' : 'display';

  const { files } = version;
  const fields = useMemo(
    (): ApprovalDisplayField[] =>
      (readDocumentModel(files['model.json'])?.fields ?? [])
        .filter((field) => typeof field?.name === 'string')
        .map((field) => ({
          name: field.name,
          title: documentFieldTitle(text, field),
          type: field.type,
          kind: fieldInterface(field),
          relation: field.type === 'json' || !!field.target,
          system: false,
        })),
    [files, text],
  );
  const languages = useMemo(
    () => [
      ...new Set([
        language,
        ...Object.keys(files).flatMap(
          (file) => LOCALE_FILE.exec(file)?.[1] ?? [],
        ),
        'en-US',
      ]),
    ],
    [files, language],
  );
  const permissions = useMemo(() => versionPermissions(files), [files]);

  const items: readonly SettingsNavItem<CommunitySettingsSection>[] = useMemo(
    () => [
      {
        key: 'display',
        label: t('admin.settings.display'),
        icon: <LayoutList aria-hidden />,
      },
      {
        key: 'notifications',
        label: t('admin.settings.notifications'),
        icon: <Bell aria-hidden />,
      },
    ],
    [t],
  );

  const selectSection = (next: CommunitySettingsSection): void => {
    setSearch(
      (current) => {
        const params = new URLSearchParams(current);
        params.set('section', next);
        if (next !== 'notifications') {
          for (const key of [
            'event',
            'action',
            'channel',
            'part',
            'node',
            'language',
            'token',
          ])
            params.delete(key);
        }
        return params;
      },
      { replace: true },
    );
  };

  return (
    <SettingsLayout
      items={items}
      active={section}
      onSelect={selectSection}
      navLabel={t('admin.settings.navLabel')}
    >
      {section === 'notifications' ? (
        <NotificationsOverview
          approvalKey={flowKey}
          approvalName={approvalName}
          versionNo={version.no}
          files={files}
          flow={flow}
          text={text}
        />
      ) : (
        <ApprovalDisplay
          info={info}
          flow={flow}
          permissions={permissions}
          fields={fields}
          languages={languages}
          text={text}
          timeZone={timeZone}
          canDesign={false}
        />
      )}
    </SettingsLayout>
  );
}
