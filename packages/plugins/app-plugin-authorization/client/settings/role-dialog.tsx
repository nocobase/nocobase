import { useState, type ReactElement } from 'react';
import { ApiClientError, useSubmission } from '@nocobase/app-client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#components/ui/dialog';
import { Input } from '#components/ui/input';
import { Label } from '#components/ui/label';
import { Button } from '#components/ui/button';
import { useAuthorizationClient } from '../use-authorization-client.js';
import type { PermissionSet } from '../authorization-client.js';
import { useLocalizedText } from './localized-text.js';
import { SettingsError } from './shared.js';
import { usePageLeave } from './use-page-leave.js';

/** The mark of a required field, read as part of its label. */
function RequiredMark(): ReactElement {
  return (
    <span aria-hidden className='text-destructive'>
      *
    </span>
  );
}

export type RoleAction =
  | { kind: 'create' }
  | { kind: 'edit' | 'copy' | 'delete'; role: PermissionSet };

/** Creates, renames, duplicates or deletes a role from the list. */
export function RoleDialog({
  action,
  onClose,
  onSaved,
}: {
  action: RoleAction;
  onClose: () => void;
  onSaved: (role: PermissionSet | null) => Promise<void>;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-authorization');
  const text = useLocalizedText();
  const client = useAuthorizationClient();
  const { session } = useAuthentication();
  const role = action.kind === 'create' ? undefined : action.role;
  const original = role ? text(role.title ?? role.key) : '';
  // What the dialog opens with; anything else typed is a change worth asking about before it is dropped.
  // oxlint-disable-next-line react/hook-use-state -- Keep the values this dialog opened with.
  const [initial] = useState(() => ({
    name:
      action.kind === 'copy'
        ? t('settings.copyOfRole', { name: original })
        : original,
    key: action.kind === 'copy' ? `${action.role.key}-copy` : (role?.key ?? ''),
  }));
  const [name, setName] = useState(initial.name);
  const [key, setKey] = useState(initial.key);
  const [error, setError] = useState<unknown>();
  const submission = useSubmission({
    scope: `${session?.user.id}:settings:role-dialog:${action.kind}:${role?.key ?? ''}`,
  });
  const deleting = action.kind === 'delete';
  const keyConflict =
    (action.kind === 'create' || action.kind === 'copy') &&
    error instanceof ApiClientError &&
    (error.status === 409 || error.reason === 'PROTECTED_PERMISSION_SET');
  const leave = usePageLeave(
    !deleting && (name !== initial.name || key !== initial.key),
    submission.submitting,
  );
  async function close() {
    if (await leave.guard()) onClose();
  }
  async function save() {
    setError(undefined);
    const saved = await submission.run(
      {
        kind: action.kind,
        role: role?.key,
        revision: role?.revision,
        name,
        key,
      },
      async (receipt) => {
        if (action.kind === 'delete') {
          await client.deletePermissionSet(action.role.key, receipt);
          return null;
        }
        if (action.kind === 'edit') {
          return client.updatePermissionSet(
            action.role.key,
            { title: name.trim(), expectedRevision: action.role.revision },
            receipt,
          );
        }
        return client.createPermissionSet(
          {
            key: key.trim(),
            title: name.trim(),
            grants: action.kind === 'copy' ? action.role.grants : [],
          },
          receipt,
        );
      },
    );
    if (saved === undefined) return;
    leave.allow();
    await onSaved(saved);
  }
  const title = {
    create: 'settings.newRole',
    edit: 'settings.editRole',
    copy: 'settings.duplicateRole',
    delete: 'settings.deleteRole',
  }[action.kind];
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) void close();
      }}
    >
      <DialogContent className='sm:max-w-md'>
        <form
          className='grid gap-4'
          onSubmit={(event) => {
            event.preventDefault();
            save().catch(setError);
          }}
        >
          <DialogHeader>
            <DialogTitle>{t(title)}</DialogTitle>
          </DialogHeader>
          {deleting ? (
            <p>{t('settings.deleteRoleHint', { name: original })}</p>
          ) : (
            <>
              <div className='grid gap-1.5'>
                <Label htmlFor='dialog-role-name'>
                  {t('settings.roleName')}
                  <RequiredMark />
                </Label>
                <Input
                  id='dialog-role-name'
                  autoFocus
                  aria-required='true'
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              {action.kind === 'edit' ? (
                <dl className='grid gap-1.5'>
                  <dt className='text-sm font-medium'>{t('settings.key')}</dt>
                  <dd className='select-text break-all font-mono text-sm text-muted-foreground'>
                    {action.role.key}
                  </dd>
                </dl>
              ) : (
                <div className='grid gap-1.5'>
                  <Label htmlFor='dialog-role-key'>
                    {t('settings.key')}
                    <RequiredMark />
                  </Label>
                  <Input
                    aria-describedby={
                      keyConflict
                        ? 'dialog-role-key-error dialog-role-key-hint'
                        : 'dialog-role-key-hint'
                    }
                    aria-invalid={keyConflict || undefined}
                    id='dialog-role-key'
                    aria-required='true'
                    value={key}
                    onChange={(e) => {
                      if (keyConflict) setError(undefined);
                      setKey(e.target.value);
                    }}
                  />
                  {keyConflict && (
                    <p
                      id='dialog-role-key-error'
                      role='alert'
                      className='text-xs text-destructive'
                    >
                      {t('settings.keyConflict')}
                    </p>
                  )}
                  <p
                    id='dialog-role-key-hint'
                    className='text-xs text-muted-foreground'
                  >
                    {t('settings.roleKeyHint')}
                  </p>
                </div>
              )}
            </>
          )}
          {/* A taken key is told beside the key; any other failure in the dialog's own alert. */}
          {!keyConflict && <SettingsError error={error} />}
          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              disabled={submission.submitting}
              onClick={() => void close()}
            >
              {t('settings.cancel')}
            </Button>
            <Button
              type='submit'
              variant={deleting ? 'destructive' : 'default'}
              disabled={
                submission.submitting ||
                (!deleting && (!name.trim() || !key.trim()))
              }
            >
              {t(
                deleting
                  ? 'settings.deleteRole'
                  : action.kind === 'edit'
                    ? 'settings.save'
                    : 'settings.createRoleAction',
              )}
            </Button>
          </DialogFooter>
        </form>
        {leave.dialog}
      </DialogContent>
    </Dialog>
  );
}
