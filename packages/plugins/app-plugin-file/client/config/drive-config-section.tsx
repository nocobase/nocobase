/**
 * The `drive` section's panel on System settings › Application configuration: the page's disks card, whose rows can
 * become the default disk (an unsaved draft, saved from the page's save bar) and run the storage check of the running
 * disk, then the remaining Drive settings. A disk waiting for a restart is not running yet, so it cannot be checked.
 * Loaded only when the section is opened.
 */
import { useApiClient } from '@nocobase/app-client';
import type {
  ConfigNamedEntryRowInput,
  ConfigSectionComponentProps,
} from '@nocobase/app-client/config';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { useTranslation } from '@nocobase/i18n/client';
import { CheckCircle2, CircleAlert, Star, Stethoscope } from 'lucide-react';
import { useState, type ReactElement, type ReactNode } from 'react';

import type { CheckResult } from '../../shared/storage.js';
import { FILE_STORAGE_CHECK } from '../../shared/storage-access.js';
import { Button } from '../components/ui/button.js';
import { FILE_NAMESPACE } from '../namespace.js';
import { DRIVE_DISKS_PATH } from './register.js';

type Check =
  | { readonly state: 'running' }
  | { readonly state: 'done'; readonly result: CheckResult }
  | { readonly state: 'error' };

/** The value a setting has once a waiting restart applies, or its draft. */
function chosen(props: ConfigSectionComponentProps, path: string): unknown {
  const draft = props.drafts[path];
  const item = props.items.find((candidate) => candidate.path === path);
  if (draft?.op === 'set') return draft.value;
  if (draft?.op === 'unset') return item?.baseValue;
  return item?.pendingValue !== undefined ? item.pendingValue : item?.value;
}

export default function DriveConfigSection(
  props: ConfigSectionComponentProps,
): ReactElement {
  const { section, items, namedEntries, ui, canEdit, onDraft } = props;
  const { t } = useTranslation(FILE_NAMESPACE);
  const api = useApiClient();
  const { can: canCheck } = useCan(FILE_STORAGE_CHECK);
  const [checks, setChecks] = useState<Readonly<Record<string, Check>>>({});
  const disks = namedEntries.find((group) => group.path === DRIVE_DISKS_PATH);
  const defaultPath = `${section}.default`;
  const defaultItem = items.find((item) => item.path === defaultPath);
  const currentDefault = chosen(props, defaultPath);
  const canSetDefault = canEdit && !!defaultItem?.actions.includes('set');

  const setDefault = (name: string) => {
    if (!defaultItem) return;
    const running =
      defaultItem.pendingValue !== undefined
        ? defaultItem.pendingValue
        : defaultItem.value;
    onDraft(
      defaultPath,
      running === name ? undefined : { op: 'set', value: name },
    );
  };

  const check = async (name: string) => {
    setChecks((previous) => ({ ...previous, [name]: { state: 'running' } }));
    try {
      const response = await api.request<{ data: CheckResult }>({
        method: 'POST',
        path: `/file/disks/${encodeURIComponent(name)}/check`,
      });
      setChecks((previous) => ({
        ...previous,
        [name]: { state: 'done', result: response.data },
      }));
    } catch {
      setChecks((previous) => ({ ...previous, [name]: { state: 'error' } }));
    }
  };

  const renderActions = (entry: ConfigNamedEntryRowInput): ReactNode => {
    if (entry.removing) return null;
    const status = checks[entry.name];
    return (
      <>
        {status && status.state !== 'running' && (
          <CheckOutcome status={status} t={t} />
        )}
        {canCheck && (
          <Button
            type='button'
            size='sm'
            variant='ghost'
            disabled={entry.pending || status?.state === 'running'}
            title={entry.pending ? t('configForms.check.pending') : undefined}
            aria-label={t('storage.check.runDisk', { disk: entry.name })}
            data-disk-check={entry.name}
            onClick={() => void check(entry.name)}
          >
            <Stethoscope aria-hidden='true' />
            {status?.state === 'running'
              ? t('storage.check.running')
              : t('configForms.check.run')}
          </Button>
        )}
        {canSetDefault && currentDefault !== entry.name && (
          <Button
            type='button'
            size='sm'
            variant='ghost'
            data-disk-default={entry.name}
            onClick={() => setDefault(entry.name)}
          >
            <Star aria-hidden='true' />
            {t('configForms.setDefault')}
          </Button>
        )}
      </>
    );
  };

  const pending = disks
    ? items.some(
        (item) =>
          item.path.startsWith(`${DRIVE_DISKS_PATH}.`) &&
          item.status === 'pendingRestart',
      )
    : false;

  return (
    <div className='space-y-3' data-drive-config-panel>
      {disks && (
        <ui.NamedEntriesCard group={disks} renderActions={renderActions} />
      )}
      {canCheck && pending && (
        <p className='text-xs text-muted-foreground'>
          {t('configForms.check.pendingNote')}
        </p>
      )}
      {namedEntries
        .filter((group) => group !== disks)
        .map((group) => (
          <ui.NamedEntriesCard key={group.path} group={group} />
        ))}
      <ui.ItemList items={items} />
    </div>
  );
}

function CheckOutcome({
  status,
  t,
}: {
  readonly status: Exclude<Check, { state: 'running' }>;
  readonly t: ReturnType<typeof useTranslation>['t'];
}): ReactElement {
  if (status.state === 'done' && status.result.ok)
    return (
      <span
        role='status'
        className='inline-flex items-center gap-1 text-xs text-emerald-700 dark:text-emerald-400'
      >
        <CheckCircle2 aria-hidden='true' className='size-3.5' />
        {t('storage.status.ok')}
      </span>
    );
  const failed =
    status.state === 'done'
      ? status.result.steps.find((step) => step.status === 'failed')
      : undefined;
  const reason = failed?.reason
    ? t(`storage.check.reasons.${failed.reason}`, {
        detail: failed.detail ?? '',
        defaultValue: t('storage.check.reasons.unknown'),
      })
    : status.state === 'error'
      ? t('storage.check.failed')
      : t('storage.status.failed');
  return (
    <span
      role='status'
      className='inline-flex max-w-64 items-center gap-1 text-xs text-destructive'
    >
      <CircleAlert aria-hidden='true' className='size-3.5 shrink-0' />
      <span className='truncate' title={reason}>
        {reason}
      </span>
    </span>
  );
}
