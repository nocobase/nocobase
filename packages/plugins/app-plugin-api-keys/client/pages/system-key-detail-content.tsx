import { useToaster } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useEffect, useState, type ReactElement } from 'react';
import { Button } from '#components/ui/button';
import { Input } from '#components/ui/input';
import { Label } from '#components/ui/label';
import { Skeleton } from '#components/ui/skeleton';
import { Textarea } from '#components/ui/textarea';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '#components/ui/alert-dialog';
import type {
  GrantablePermissions,
  KeyPermissionGrant,
  KeyPermissions,
} from '../../shared/scopes.js';
import { ErrorAlert } from '../components/key-parts.js';
import { PermissionTable } from '../components/permission-table.js';
import {
  RecordPicker,
  ScopeRecordPicker,
} from '../components/record-picker.js';
import {
  useApiKeysAdminApi,
  type SystemKey,
  type SystemKeyEvent,
} from '../lib/admin-api.js';
import { formatDate } from '../lib/format.js';
import {
  diffPermissionEntries,
  type DiffPermissionHistoryEntry,
} from '../lib/permission-history.js';
import { API_KEYS_NAMESPACE } from '../namespace.js';

/** Shows the key’s grants and permits scoped edits when editable. */
export function SystemKeyPermissions({
  systemKey,
  editable,
  grantable,
  onSaved,
}: {
  readonly systemKey: SystemKey;
  readonly editable: boolean;
  readonly grantable: GrantablePermissions | undefined;
  readonly onSaved: () => void;
}): ReactElement {
  const { t } = useTranslation(API_KEYS_NAMESPACE);
  const admin = useApiKeysAdminApi();
  const toaster = useToaster();
  const [grants, setGrants] = useState<readonly KeyPermissionGrant[]>(
    systemKey.permissions.grants,
  );
  const [objects, setObjects] = useState<
    Readonly<Record<string, readonly string[]>>
  >(systemKey.permissions.objects ?? {});
  const [saving, setSaving] = useState(false);
  const dirty =
    JSON.stringify(grants) !== JSON.stringify(systemKey.permissions.grants) ||
    JSON.stringify(objects) !==
      JSON.stringify(systemKey.permissions.objects ?? {});
  const sources = new Set(grantable?.objectSources ?? []);
  const granted = new Set(grants.map((grant) => grant.resource.id));
  const save = async () => {
    const picked = Object.fromEntries(
      Object.entries(objects).filter(([business]) => granted.has(business)),
    );
    const permissions: KeyPermissions = {
      grants,
      ...(Object.keys(picked).length ? { objects: picked } : {}),
    };
    setSaving(true);
    try {
      await admin.setPermissions(systemKey.identityId, permissions);
      toaster.show({ type: 'success', title: t('system.detail.saved') });
      onSaved();
    } catch {
      toaster.show({ type: 'error', title: t('system.failed') });
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className='grid min-w-0 gap-3'>
      <PermissionTable
        value={grants}
        systemKey
        scopeRecords={(props) => <ScopeRecordPicker {...props} />}
        readOnly={!editable}
        quick={{ readOnly: true, clear: true }}
        {...(editable && grantable
          ? { onChange: setGrants, ceiling: grantable }
          : {})}
        objectExtra={(resource) =>
          (
            editable
              ? sources.has(resource.id) && granted.has(resource.id)
              : objects[resource.id]
          ) ? (
            <RecordPicker
              business={resource.id}
              value={objects[resource.id]}
              readOnly={!editable}
              onChange={(next) =>
                setObjects((current) => {
                  const { [resource.id]: _removed, ...rest } = current;
                  return next === undefined
                    ? rest
                    : { ...rest, [resource.id]: next };
                })
              }
            />
          ) : undefined
        }
      />
      {editable ? (
        <div className='flex flex-wrap items-center gap-2'>
          <span className='text-xs text-muted-foreground'>
            {t('system.detail.saveHint')}
          </span>
          <span className='flex-1' />
          {dirty ? (
            <Button
              type='button'
              variant='outline'
              onClick={() => {
                setGrants(systemKey.permissions.grants);
                setObjects(systemKey.permissions.objects ?? {});
              }}
            >
              {t('system.detail.discard')}
            </Button>
          ) : null}
          <Button
            type='button'
            disabled={!dirty || saving}
            onClick={() => void save()}
          >
            {t('system.detail.save')}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

/** Up to this many lines on each side, a permission change shows in full; a longer one starts folded. */
const FOLDED_LINES = 3;

/** Loads and displays the selected key’s change history. */
export function SystemKeyActivity({
  identityId,
  revision,
}: {
  readonly identityId: string;
  readonly revision: number;
}): ReactElement {
  const admin = useApiKeysAdminApi();
  const [events, setEvents] = useState<SystemKeyEvent[]>();
  const [error, setError] = useState<unknown>();
  useEffect(() => {
    let active = true;
    admin.events(identityId).then(
      (found) => {
        if (active) setEvents(found);
      },
      (failure: unknown) => {
        if (active) setError(failure);
      },
    );
    return () => {
      active = false;
    };
  }, [admin, identityId, revision]);
  if (error) return <ErrorAlert error={error} />;
  if (!events) return <Skeleton className='h-32 w-full' />;
  return (
    <ol className='grid min-w-0 gap-0' data-slot='system-key-activity'>
      {events.map((event) => (
        <ActivityEntry key={event.id} event={event} />
      ))}
    </ol>
  );
}

/**
 * One change: when, who and what on a line, and a permission change’s before and after across the full width below.
 * A long change starts folded to its first lines; each entry unfolds on its own.
 */
function ActivityEntry({
  event,
}: {
  readonly event: SystemKeyEvent;
}): ReactElement {
  const { t, i18n } = useTranslation(API_KEYS_NAMESPACE);
  const [expanded, setExpanded] = useState(false);
  const changed = event.action === 'permissions';
  const diff = changed
    ? diffPermissionEntries(event.details?.before, event.details?.after)
    : { before: [], after: [] };
  const { before, after } = diff;
  const foldable = before.length > FOLDED_LINES || after.length > FOLDED_LINES;
  const folded = foldable && !expanded;
  const lineTone = (kind: DiffPermissionHistoryEntry['kind']): string => {
    if (kind === 'removed') return 'text-destructive';
    if (kind === 'added' || kind === 'changed')
      return 'font-medium text-foreground';
    return '';
  };
  const linePrefix = (kind: DiffPermissionHistoryEntry['kind']): string => {
    if (kind === 'removed') return '− ';
    if (kind === 'added') return '+ ';
    if (kind === 'changed') return '~ ';
    return '';
  };
  const side = (
    label: string,
    lines: readonly DiffPermissionHistoryEntry[],
  ) => (
    <div className='min-w-0'>
      <div className='font-medium text-foreground'>{label}</div>
      {lines.length === 0 ? (
        <div>{t('system.activity.nothing')}</div>
      ) : (
        <>
          {(folded ? lines.slice(0, FOLDED_LINES) : lines).map((entry) => (
            <div
              key={entry.key}
              data-diff={entry.kind}
              className={`break-words ${lineTone(entry.kind)}`}
            >
              {linePrefix(entry.kind)}
              {entry.text}
            </div>
          ))}
          {folded && lines.length > FOLDED_LINES ? (
            <div>
              {t('system.activity.more', {
                count: lines.length - FOLDED_LINES,
              })}
            </div>
          ) : null}
        </>
      )}
    </div>
  );
  return (
    <li
      data-slot='system-key-activity-entry'
      className='grid min-w-0 gap-1.5 border-t py-2.5 text-sm first:border-t-0'
    >
      <div className='flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1'>
        <span className='text-muted-foreground'>
          {formatDate(event.createdAt, i18n.language)}{' '}
          {new Date(event.createdAt).toLocaleTimeString(i18n.language, {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </span>
        <span aria-hidden className='text-muted-foreground'>
          ·
        </span>
        <span>{event.actor?.name ?? t('system.activity.system')}</span>
        <span aria-hidden className='text-muted-foreground'>
          ·
        </span>
        <span className='font-medium'>
          {t(`system.activity.${event.action}`)}
        </span>
        {folded ? (
          <span className='text-xs text-muted-foreground'>
            {t('system.activity.summary', {
              before: before.length,
              after: after.length,
            })}
          </span>
        ) : null}
        {foldable ? (
          <Button
            type='button'
            variant='link'
            size='xs'
            className='ml-auto h-auto px-0'
            aria-expanded={expanded}
            onClick={() => setExpanded((value) => !value)}
          >
            {expanded
              ? t('system.activity.collapse')
              : t('system.activity.showAll')}
          </Button>
        ) : null}
      </div>
      {changed ? (
        <div className='grid min-w-0 gap-3 rounded-md bg-muted/40 px-3 py-2 text-xs text-muted-foreground sm:grid-cols-2'>
          {side(t('system.activity.before'), before)}
          {side(t('system.activity.after'), after)}
        </div>
      ) : null}
    </li>
  );
}

/** Edits the key’s name and description. */
export function SystemKeyEditDialog({
  open,
  systemKey,
  onClose,
  onSaved,
}: {
  readonly open: boolean;
  readonly systemKey: SystemKey;
  readonly onClose: () => void;
  readonly onSaved: () => void;
}): ReactElement {
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next: boolean) => {
        if (!next) onClose();
      }}
    >
      {open ? (
        <SystemKeyEditDialogBody
          key={`${systemKey.identityId}:${systemKey.name ?? ''}:${systemKey.description ?? ''}`}
          systemKey={systemKey}
          onSaved={onSaved}
        />
      ) : null}
    </AlertDialog>
  );
}

function SystemKeyEditDialogBody({
  systemKey,
  onSaved,
}: {
  readonly systemKey: SystemKey;
  readonly onSaved: () => void;
}): ReactElement {
  const { t } = useTranslation(API_KEYS_NAMESPACE);
  const admin = useApiKeysAdminApi();
  const toaster = useToaster();
  const [name, setName] = useState(systemKey.name ?? '');
  const [description, setDescription] = useState(systemKey.description ?? '');
  return (
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>{t('system.detail.edit')}</AlertDialogTitle>
      </AlertDialogHeader>
      <div className='grid gap-3'>
        <div className='grid gap-1.5'>
          <Label htmlFor='edit-key-name'>{t('create.name')}</Label>
          <Input
            id='edit-key-name'
            value={name}
            maxLength={100}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <div className='grid gap-1.5'>
          <Label htmlFor='edit-key-description'>
            {t('create.description')}
          </Label>
          <Textarea
            id='edit-key-description'
            value={description}
            rows={2}
            maxLength={500}
            onChange={(event) => setDescription(event.target.value)}
          />
        </div>
      </div>
      <AlertDialogFooter>
        <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
        <AlertDialogAction
          disabled={!name.trim()}
          onClick={() => {
            void admin
              .updateSystemKey(systemKey.identityId, {
                name: name.trim(),
                description: description.trim() || null,
              })
              .then(onSaved, () =>
                toaster.show({ type: 'error', title: t('system.failed') }),
              );
          }}
        >
          {t('system.detail.save')}
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  );
}
