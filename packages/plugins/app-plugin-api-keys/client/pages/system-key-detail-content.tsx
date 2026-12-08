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
import { ScopeRecordPicker } from '../components/scope-record-picker.js';
import { RecordPicker } from '../components/record-picker.js';
import {
  useApiKeysAdminApi,
  type SystemKey,
  type SystemKeyEvent,
} from '../lib/admin-api.js';
import { formatDate } from '../lib/format.js';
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

/** "orders: read, update" for each grant. */
function grantLines(value: unknown): string[] {
  const grants =
    value && typeof value === 'object'
      ? (value as { grants?: unknown }).grants
      : undefined;
  if (!Array.isArray(grants)) return [];
  return grants.map(
    (grant: { resource?: { id?: string }; actions?: { action?: string }[] }) =>
      `${grant.resource?.id ?? ''}: ${(grant.actions ?? []).map((entry) => entry.action).join(', ')}`,
  );
}

/** Loads and displays the selected key’s activity history. */
export function SystemKeyActivity({
  identityId,
  revision,
}: {
  readonly identityId: string;
  readonly revision: number;
}): ReactElement {
  const { t, i18n } = useTranslation(API_KEYS_NAMESPACE);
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
      {events.map((event) => {
        const before = grantLines(event.details?.before);
        const after = grantLines(event.details?.after);
        return (
          <li
            key={event.id}
            className='grid min-w-0 gap-1 border-t py-2 text-sm first:border-t-0 sm:grid-cols-[10rem_8rem_1fr] sm:gap-3'
          >
            <span className='text-muted-foreground'>
              {formatDate(event.createdAt, i18n.language)}{' '}
              {new Date(event.createdAt).toLocaleTimeString(i18n.language, {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
            <span>{event.actor?.name ?? t('system.activity.system')}</span>
            <span className='min-w-0'>
              <span className='font-medium'>
                {t(`system.activity.${event.action}`)}
              </span>
              {event.action === 'permissions' ? (
                <span className='mt-1 grid gap-2 text-xs text-muted-foreground sm:grid-cols-2'>
                  <span>
                    <span className='block font-medium text-foreground'>
                      {t('system.activity.before')}
                    </span>
                    {before.length
                      ? before.map((line) => (
                          <span key={line} className='block'>
                            {line}
                          </span>
                        ))
                      : t('system.activity.nothing')}
                  </span>
                  <span>
                    <span className='block font-medium text-foreground'>
                      {t('system.activity.after')}
                    </span>
                    {after.length
                      ? after.map((line) => (
                          <span key={line} className='block'>
                            {line}
                          </span>
                        ))
                      : t('system.activity.nothing')}
                  </span>
                </span>
              ) : null}
            </span>
          </li>
        );
      })}
    </ol>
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
  const { t } = useTranslation(API_KEYS_NAMESPACE);
  const admin = useApiKeysAdminApi();
  const toaster = useToaster();
  const [name, setName] = useState(systemKey.name ?? '');
  const [description, setDescription] = useState(systemKey.description ?? '');
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next: boolean) => {
        if (!next) onClose();
      }}
    >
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
    </AlertDialog>
  );
}
