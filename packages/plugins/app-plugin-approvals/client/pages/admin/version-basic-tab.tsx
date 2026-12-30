import { useFlowDescribers } from '#hooks/use-flow-describers';
/**
 * The basic tab of the community version page (ui.md 5.8–5.9): the same sections as the Approvals Pro designer, the
 * start entry, who can start and the approval display, with nothing to change.
 */
import { useQuery } from '@tanstack/react-query';
import { useMemo, type ReactElement } from 'react';

import { RadioGroup, RadioGroupItem } from '#components/ui/radio-group';
import { useManagementApi } from '#hooks/use-management-api';
import { scopeSummary } from '#lib/flow-describe';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import type { PackageText } from '#lib/package-text';
import {
  ApplicantGuide,
  ApprovalDisplay,
  BasicInformationLayout,
  documentFieldTitle,
  fieldInterface,
} from '../../designer/index.js';
import type { ApprovalDisplayField } from '../../designer/approval-display.js';
import {
  readDocumentModel,
  type ApprovalInfo,
  type FieldPermissions,
  type Flow,
} from '../../../shared/definition.js';
import type { ApprovalVersionDetail } from '../../../shared/management-views.js';

const LOCALE_FILE = /^locales\/([^/]+)\.json$/;

function readPermissions(
  text: string | undefined,
): FieldPermissions | undefined {
  try {
    const value = JSON.parse(text ?? '') as FieldPermissions | null;
    return value && typeof value.fields === 'object' ? value : undefined;
  } catch {
    return undefined;
  }
}

function Initiators({
  flowKey,
  version,
  flow,
  roleTitle,
}: {
  readonly flowKey: string;
  readonly version: ApprovalVersionDetail;
  readonly flow: Flow | undefined;
  readonly roleTitle: (key: string) => string;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const api = useManagementApi();
  const flowDescribers = useFlowDescribers();
  const start = flow?.start;
  const all = start?.allUsers === true;
  const count = useQuery({
    queryKey: [
      'approvalFlows',
      'initiators',
      flowKey,
      version.no,
      version.revision,
    ],
    queryFn: () => api.initiators(flowKey, version.no),
    enabled: !!flow && !all,
  });
  if (!flow)
    return (
      <p className='text-destructive'>{t('admin.designerView.unreadable')}</p>
    );
  const people = start?.initiators?.length
    ? scopeSummary(
        t,
        version.env,
        'start',
        roleTitle,
        start.initiators,
        flowDescribers,
      )
    : '';
  return (
    <div
      className='grid w-full min-w-0 max-w-xl gap-3'
      data-slot='approval-initiators'
    >
      <RadioGroup
        value={all ? 'all' : 'selected'}
        disabled
        aria-label={t('admin.start.who')}
        className='flex flex-wrap gap-x-5 gap-y-2'
      >
        <label className='inline-flex items-center gap-2 text-sm'>
          <RadioGroupItem value='all' />
          {t('admin.start.allUsers')}
        </label>
        <label className='inline-flex items-center gap-2 text-sm'>
          <RadioGroupItem value='selected' />
          {t('admin.start.selectedUsers')}
        </label>
      </RadioGroup>
      {all ? null : people ? (
        <>
          <p className='rounded-lg border px-3 py-2 text-sm'>{people}</p>
          <p className='text-xs text-muted-foreground' aria-live='polite'>
            {count.data
              ? t('admin.start.canStart', { count: count.data.meta.total })
              : t('admin.start.canStartPending')}
          </p>
        </>
      ) : (
        <p className='text-sm text-(--status-warning)'>
          {t('admin.basic.initiatorsEmpty')}
        </p>
      )}
    </div>
  );
}

export function VersionBasicTab({
  flowKey,
  version,
  info,
  flow,
  fallbackName,
  text,
  language,
  roleTitle,
  timeZone,
}: {
  readonly flowKey: string;
  readonly version: ApprovalVersionDetail;
  /** The application's zone for the dates in document numbers. */
  readonly timeZone: string | undefined;
  /** `approval.json`, undefined when it cannot be read. */
  readonly info: ApprovalInfo | undefined;
  readonly flow: Flow | undefined;
  /** The name the list shows when `approval.json` names none. */
  readonly fallbackName: string;
  readonly text: PackageText;
  /** The interface language, offered first among the title's languages. */
  readonly language: string;
  readonly roleTitle: (key: string) => string;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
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
  const permissions = useMemo(
    () => readPermissions(files['permissions.json']),
    [files],
  );
  const category = info?.category?.trim();
  return (
    <BasicInformationLayout
      guide={
        info ? (
          <ApplicantGuide
            name={info.name ? text(info.name) : fallbackName}
            icon={info.icon}
            category={category ? text(category) : ''}
            value={info.description ? text(info.description) : ''}
          />
        ) : (
          <p className='text-destructive'>{t('admin.basic.unreadable')}</p>
        )
      }
      initiators={
        <Initiators
          flowKey={flowKey}
          version={version}
          flow={flow}
          roleTitle={roleTitle}
        />
      }
      display={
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
      }
    />
  );
}
