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
import {
  useEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';

import type { CheckResult } from '../../shared/storage.js';
import { FILE_STORAGE_CHECK } from '../../shared/storage-access.js';
import { Button } from '../components/ui/button.js';
import { FILE_NAMESPACE } from '../namespace.js';
import { DRIVE_DISKS_PATH } from './register.js';

type Check =
  | { readonly state: 'running' }
  | { readonly state: 'done'; readonly result: CheckResult }
  | { readonly state: 'error' };

/**
 * Results by disk, valid for the configuration revision they were taken at. A secret such as a rotated access key is
 * listed as `[redacted]` before and after, so no visible value tells that the disk changed; the revision does.
 */
interface Checks {
  readonly revision: string;
  readonly byDisk: Readonly<Record<string, Check>>;
}

/** Disks with a setting saved, or removed, and waiting for a restart: what runs is not what the card shows. */
function waitingDisks(
  items: ConfigSectionComponentProps['items'],
): ReadonlySet<string> {
  const prefix = `${DRIVE_DISKS_PATH}.`;
  const names = new Set<string>();
  for (const item of items)
    if (
      item.path.startsWith(prefix) &&
      (item.status === 'pendingRestart' || item.pendingValue !== undefined)
    )
      names.add(item.path.slice(prefix.length).split('.')[0]);
  return names;
}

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
  const { section, items, namedEntries, ui, canEdit, onDraft, meta } = props;
  const { t } = useTranslation(FILE_NAMESPACE);
  const api = useApiClient();
  const { can: canCheck } = useCan(FILE_STORAGE_CHECK);
  const { store, deployment, env } = meta.revision;
  const revision = `${store}/${deployment}/${env}`;
  const [checks, setChecks] = useState<Checks>({ revision, byDisk: {} });
  // Results taken at another revision are gone, and answers still on their way are dropped.
  const byDisk = checks.revision === revision ? checks.byDisk : {};
  const waiting = waitingDisks(items);
  const waitingKey = [...waiting].sort().join('\u0000');
  // The request each disk's result may still come from; a waiting disk's is forgotten, so its answer is dropped.
  const latest = useRef(new Map<string, number>());
  const currentRevision = useRef(revision);
  useEffect(() => {
    currentRevision.current = revision;
    latest.current.clear();
  }, [revision]);
  // A disk that starts waiting loses its result at once, so it does not come back when the restart applies its new
  // settings at the same revision; its request still on its way is forgotten too.
  const [seenWaiting, setSeenWaiting] = useState(waitingKey);
  if (seenWaiting !== waitingKey) {
    setSeenWaiting(waitingKey);
    setChecks((previous) => ({
      revision: previous.revision,
      byDisk: Object.fromEntries(
        Object.entries(previous.byDisk).filter(([name]) => !waiting.has(name)),
      ),
    }));
  }
  useEffect(() => {
    for (const name of waitingKey ? waitingKey.split('\u0000') : [])
      latest.current.delete(name);
  }, [waitingKey]);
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

  const requests = useRef(0);
  const check = async (entry: ConfigNamedEntryRowInput) => {
    const { name } = entry;
    const request = ++requests.current;
    const startedAt = revision;
    latest.current.set(name, request);
    const record = (next: Check) =>
      setChecks((previous) => ({
        revision: startedAt,
        byDisk: {
          ...(previous.revision === startedAt ? previous.byDisk : {}),
          [name]: next,
        },
      }));
    // An answer counts only while it is the disk's latest request at the revision it was sent at.
    const finish = (next: Check) => {
      if (
        latest.current.get(name) === request &&
        currentRevision.current === startedAt
      )
        record(next);
    };
    record({ state: 'running' });
    try {
      const response = await api.request<{ data: CheckResult }>({
        method: 'POST',
        path: `/file/disks/${encodeURIComponent(name)}/check`,
      });
      finish({ state: 'done', result: response.data });
    } catch {
      finish({ state: 'error' });
    }
  };

  const renderActions = (entry: ConfigNamedEntryRowInput): ReactNode => {
    if (entry.removing) return null;
    // A disk waiting for a restart is not what runs: no result stands for it.
    const status =
      entry.pending || waiting.has(entry.name) ? undefined : byDisk[entry.name];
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
            onClick={() => void check(entry)}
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
