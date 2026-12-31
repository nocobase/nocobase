import { USERS_ACTIONS } from '../../../shared/access.js';
import {
  ApiClientError,
  copyText,
  useApiClient,
  useToaster,
} from '@nocobase/app-client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { useTranslation } from '@nocobase/i18n/client';
import { CopyIcon, MailPlusIcon } from 'lucide-react';
import { useId, useMemo, useRef, useState, type ReactElement } from 'react';

import { PendingButton } from '../../components/pending-button.js';
import { RowActions } from '../../components/row-actions.js';
import { StatusBadge } from '../../components/status-badge.js';
import { Button } from '../../components/ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog.js';
import { Input } from '../../components/ui/input.js';
import { Label } from '../../components/ui/label.js';
import { Textarea } from '../../components/ui/textarea.js';
import { useDateFormat } from '../../lib/format.js';
import { USERS_NAMESPACE } from '../../namespace.js';
import {
  isEmailAddress,
  parseEmailList,
  UsersClient,
  type ManagedUser,
  type UserInvitation,
  type UserInvitationResult,
  type UserRoleValue,
} from '../../user-client.js';
import { useSettingsLeave, useUserPermission } from './hooks.js';
import type { UserOptionsRequest } from './use-user-form.js';
import type { UserInvitationsState } from './use-user-invitations.js';
import { settingsErrorKey } from './error-message.js';
import { ConfirmAction, SettingsError } from './shared.js';
import { RoleSelection } from './user-form-components.js';

/** The most addresses one invitation request takes, and the longest address, as the server checks them. */
const MAX_INVITATION_EMAILS = 50;
const MAX_EMAIL_LENGTH = 255;

/** On a phone the header button shows its icon alone, like the New user button. */
const PHONE_ICON =
  'max-sm:size-8 max-sm:px-0 max-sm:has-data-[icon=inline-start]:pl-0 max-sm:has-data-[icon=inline-end]:pr-0';

/** An invitation link, read-only, with a button that copies it. */
function InvitationLink({
  url,
  label,
}: {
  readonly url: string;
  readonly label: string;
}): ReactElement {
  const { t } = useTranslation(USERS_NAMESPACE);
  const toaster = useToaster();
  const inputRef = useRef<HTMLInputElement>(null);
  const copy = async () => {
    if (
      await copyText(url, {
        container: inputRef.current?.parentElement ?? undefined,
      })
    )
      toaster.show({ type: 'success', title: t('invitations.linkCopied') });
    else {
      // The browser refused the clipboard: select the link so the viewer can copy it themselves.
      inputRef.current?.select();
      toaster.show({ type: 'error', title: t('invitations.copyManually') });
    }
  };
  return (
    <div className='flex min-w-0 items-center gap-2'>
      <Input
        ref={inputRef}
        readOnly
        value={url}
        aria-label={label}
        className='min-w-0 flex-1 font-mono text-xs'
        onFocus={(event) => event.currentTarget.select()}
      />
      <Button
        variant='outline'
        size='icon'
        aria-label={t('invitations.copyLink')}
        title={t('invitations.copyLink')}
        onClick={() => void copy()}
      >
        <CopyIcon />
      </Button>
    </div>
  );
}

/**
 * The Invite users button and its dialog: email addresses, the roles the new accounts get (when the viewer may assign
 * roles), then each address's result with its link when no email went out. Refreshes `invitations` afterwards.
 */
export function InviteUsersButton({
  invitations,
  options,
}: {
  readonly invitations: Pick<UserInvitationsState, 'canInvite' | 'reload'>;
  /** The list's read of the options (`list.optionsRequest`), for the role scopes an invitation can assign. */
  readonly options: UserOptionsRequest;
}): ReactElement | null {
  const { t } = useTranslation(USERS_NAMESPACE);
  const [open, setOpen] = useState(false);
  if (!invitations.canInvite) return null;
  return (
    <>
      <Button
        variant='outline'
        className={PHONE_ICON}
        aria-label={t('invitations.invite')}
        onClick={() => setOpen(true)}
      >
        <MailPlusIcon data-icon='inline-start' />
        <span className='max-sm:sr-only'>{t('invitations.invite')}</span>
      </Button>
      {open ? (
        <InviteUsersDialog
          options={options}
          onInvited={invitations.reload}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}

function InviteUsersDialog({
  options,
  onInvited,
  onClose,
}: {
  readonly options: UserOptionsRequest;
  readonly onInvited: () => void;
  readonly onClose: () => void;
}): ReactElement {
  const { t } = useTranslation(USERS_NAMESPACE);
  const api = useApiClient();
  const client = useMemo(() => new UsersClient(api), [api]);
  const assign = useCan(USERS_ACTIONS.assignRole);
  const canAssign = assign.can;
  const emailsId = useId();
  const scopes = canAssign ? (options.data?.roleScopes ?? []) : [];
  // Sending before the roles are known would invite without the roles a scope gives by default, or, for a viewer who
  // may not assign roles, past a scope every new account must have a role in: wait for the permission check and the
  // options in both cases.
  const rolesUnknown = assign.isPending || !options.data;
  // A scope every new account must have a role in: without permission to assign roles, nothing can be invited.
  const assignRoleRequired =
    !rolesUnknown &&
    !canAssign &&
    (options.data?.roleScopes ?? []).some((scope) => scope.requiredOnCreate);
  const [text, setText] = useState('');
  // What the viewer chose; a scope they left alone keeps its creation default. Derived while rendering, because the
  // permission check and the options can arrive after the dialog opened.
  const [roleDraft, setRoleDraft] = useState<Record<string, UserRoleValue>>({});
  const roles: Record<string, UserRoleValue> = Object.fromEntries(
    scopes.map((scope) => [
      scope.key,
      roleDraft[scope.key] ??
        scope.defaultValue ??
        (scope.selection === 'single' ? '' : []),
    ]),
  );
  const [problem, setProblem] = useState<string>();
  const [roleProblems, setRoleProblems] = useState<Record<string, string>>({});
  const [error, setError] = useState<unknown>();
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<readonly UserInvitationResult[]>();
  // Once the invitations are out, the results hold nothing to lose.
  const leave = useSettingsLeave(
    !results &&
      (text !== '' ||
        scopes.some(
          (scope) =>
            roleDraft[scope.key] !== undefined &&
            JSON.stringify(roleDraft[scope.key]) !==
              JSON.stringify(
                scope.defaultValue ?? (scope.selection === 'single' ? '' : []),
              ),
        )),
    busy,
  );
  const close = async () => {
    if (await leave.guard()) onClose();
  };
  const submit = async () => {
    const emails = parseEmailList(text);
    const invalid = emails.filter(
      (email) => email.length > MAX_EMAIL_LENGTH || !isEmailAddress(email),
    );
    if (rolesUnknown || assignRoleRequired) return;
    if (emails.length === 0) return setProblem(t('invitations.emailsRequired'));
    if (invalid.length)
      return setProblem(
        t('invitations.invalidEmails', { emails: invalid.join(', ') }),
      );
    if (emails.length > MAX_INVITATION_EMAILS)
      return setProblem(
        t('invitations.tooManyEmails', { max: MAX_INVITATION_EMAILS }),
      );
    setProblem(undefined);
    const missing = scopes.filter(
      (scope) => scope.requiredOnCreate && roles[scope.key].length === 0,
    );
    setRoleProblems(
      Object.fromEntries(
        missing.map((scope) => [scope.key, t('management.required')]),
      ),
    );
    if (missing.length) return;
    setError(undefined);
    setBusy(true);
    try {
      const chosen = Object.fromEntries(
        Object.entries(roles).filter(([, value]) => value.length > 0),
      );
      const answer = await client.invite({
        emails,
        ...(Object.keys(chosen).length ? { roleScopes: chosen } : {}),
      });
      setResults(answer);
      onInvited();
    } catch (next) {
      if (
        next instanceof ApiClientError &&
        next.reason === 'USER_IDENTITY_CONFLICT'
      ) {
        const payload = next.payload as
          { error?: { fieldViolations?: { field?: string }[] } } | undefined;
        const field = payload?.error?.fieldViolations?.[0]?.field;
        const index =
          typeof field === 'string'
            ? /^emails\.(\d+)$/u.exec(field)?.[1]
            : undefined;
        const email = index === undefined ? undefined : emails[Number(index)];
        if (email)
          return setProblem(
            `${email} — ${t('management.errors.emailConflict')}`,
          );
      }
      setError(next);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog
      open
      onOpenChange={(value) => {
        if (!value) void close();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('invitations.inviteTitle')}</DialogTitle>
          <DialogDescription>
            {t(results ? 'invitations.resultsHint' : 'invitations.inviteHint')}
          </DialogDescription>
        </DialogHeader>
        {results ? (
          <ul
            className='flex flex-col gap-3'
            aria-label={t('invitations.results')}
          >
            {results.map((result) => (
              <li key={result.email} className='flex flex-col gap-1.5'>
                <span className='font-medium break-all'>{result.email}</span>
                <span className='text-sm text-muted-foreground'>
                  {t(
                    result.outcome === 'existingUser'
                      ? 'invitations.outcome.existingUser'
                      : result.emailSent
                        ? 'invitations.outcome.emailSent'
                        : 'invitations.outcome.linkOnly',
                  )}
                </span>
                {result.outcome === 'invited' &&
                !result.emailSent &&
                result.inviteUrl ? (
                  <InvitationLink
                    url={result.inviteUrl}
                    label={t('invitations.linkFor', { email: result.email })}
                  />
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <form
            id={`${emailsId}-form`}
            className='flex flex-col gap-4'
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              void submit();
            }}
          >
            <SettingsError error={error} />
            <div className='flex flex-col gap-2'>
              <Label htmlFor={emailsId} required>
                {t('invitations.emails')}
              </Label>
              <Textarea
                id={emailsId}
                name='emails'
                aria-required='true'
                rows={3}
                value={text}
                disabled={busy}
                placeholder={t('invitations.emailsPlaceholder')}
                aria-invalid={Boolean(problem)}
                aria-describedby={problem ? `${emailsId}-error` : undefined}
                onChange={(event) => {
                  setText(event.target.value);
                  setProblem(undefined);
                }}
              />
              {problem ? (
                <p
                  id={`${emailsId}-error`}
                  className='text-xs text-destructive'
                >
                  {problem}
                </p>
              ) : null}
            </div>
            {scopes.map((scope) => (
              <RoleSelection
                key={scope.key}
                scope={scope}
                disabled={busy}
                value={roles[scope.key]}
                error={roleProblems[scope.key] || undefined}
                onChange={(value) => {
                  setRoleDraft((old) => ({ ...old, [scope.key]: value }));
                  setRoleProblems((old) => ({ ...old, [scope.key]: '' }));
                }}
              />
            ))}
            {assignRoleRequired ? (
              <p role='alert' className='text-sm text-destructive'>
                {t('invitations.assignRoleRequired')}
              </p>
            ) : options.error ? (
              <SettingsError error={options.error} retry={options.reload} />
            ) : rolesUnknown ? (
              <p role='status' className='text-sm text-muted-foreground'>
                {t('invitations.loadingRoles')}
              </p>
            ) : null}
          </form>
        )}
        <DialogFooter>
          {results ? (
            <Button onClick={onClose}>{t('invitations.done')}</Button>
          ) : (
            <>
              <Button
                variant='outline'
                disabled={busy}
                onClick={() => void close()}
              >
                {t('management.cancel')}
              </Button>
              <PendingButton
                busy={busy}
                pendingLabel={t('invitations.inviting')}
                type='submit'
                form={`${emailsId}-form`}
                disabled={rolesUnknown || assignRoleRequired}
              >
                {t('invitations.send')}
              </PendingButton>
            </>
          )}
        </DialogFooter>
        {leave.dialog}
      </DialogContent>
    </Dialog>
  );
}

type InvitationAction = 'resend' | 'link' | 'revoke';

/** One invitation's row: address, status, roles, who invited and until when, and its actions. */
function InvitationRow({
  invitation,
  roles,
  reload,
}: {
  readonly invitation: UserInvitation;
  readonly roles: readonly string[];
  readonly reload: () => void;
}): ReactElement {
  const { t } = useTranslation(USERS_NAMESPACE);
  const api = useApiClient();
  const toaster = useToaster();
  const format = useDateFormat();
  const { session } = useAuthentication();
  const client = useMemo(() => new UsersClient(api), [api]);
  const [busy, setBusy] = useState<InvitationAction>();
  const [confirmRevoke, setConfirmRevoke] = useState(false);
  const [revokeError, setRevokeError] = useState<unknown>();
  const [link, setLink] = useState<string>();
  const expired = invitation.status === 'expired';
  // Only the person who invited may see the link again, and only for an invitation that carries nothing of another
  // plugin's.
  const own = invitation.invitedBy.id === session?.user.id;
  // Resending a role-bearing invitation requires role access even for a different inviter.
  const canAssign = useUserPermission('assignRole');
  const canResend =
    Object.keys(invitation.roleScopes).length === 0 || canAssign;
  const ownLink = own && canResend && Object.keys(invitation.data).length === 0;
  const failed = (error: unknown) =>
    toaster.show({
      type: 'error',
      title: t('invitations.actionFailed'),
      description: t(settingsErrorKey(error)),
    });
  const resend = async () => {
    setBusy('resend');
    try {
      const result = await client.resendInvitation(invitation.id, true);
      if (result.outcome === 'invited' && result.emailSent)
        toaster.show({
          type: 'success',
          title: t('invitations.resent', { email: invitation.email }),
        });
      else
        toaster.show({
          type: 'error',
          title: t('invitations.notSent', { email: invitation.email }),
        });
      reload();
    } catch (error) {
      failed(error);
    } finally {
      setBusy(undefined);
    }
  };
  const newLink = async () => {
    setBusy('link');
    try {
      const result = await client.resendInvitation(invitation.id, false);
      if (result.outcome === 'invited' && result.inviteUrl)
        setLink(result.inviteUrl);
      reload();
    } catch (error) {
      failed(error);
    } finally {
      setBusy(undefined);
    }
  };
  const revoke = async () => {
    setBusy('revoke');
    setRevokeError(undefined);
    try {
      await client.revokeInvitation(invitation.id);
      toaster.show({
        type: 'success',
        title: t('invitations.revoked', { email: invitation.email }),
      });
      setConfirmRevoke(false);
      reload();
    } catch (error) {
      setRevokeError(error);
    } finally {
      setBusy(undefined);
    }
  };
  return (
    <li className='flex items-start gap-3 py-3'>
      <div className='flex min-w-0 flex-1 flex-col gap-1'>
        <div className='flex flex-wrap items-center gap-2'>
          <span className='min-w-0 font-medium break-all'>
            {invitation.email}
          </span>
          <StatusBadge tone={expired ? 'warning' : 'info'}>
            {t(expired ? 'invitations.expired' : 'invitations.pending')}
          </StatusBadge>
        </div>
        <p className='text-sm text-muted-foreground'>
          {[
            roles.length ? roles.join(', ') : t('management.noAssignedRoles'),
            t('invitations.invitedBy', { name: invitation.invitedBy.name }),
            t(expired ? 'invitations.expiredAt' : 'invitations.expiresAt', {
              date: format.dateTime(invitation.expiresAt),
            }),
          ].join(' · ')}
        </p>
      </div>
      <RowActions
        label={t('invitations.actionsFor', { email: invitation.email })}
        actions={[
          ownLink && {
            key: 'link',
            label: t('invitations.newLink'),
            disabled: busy !== undefined,
            onClick: () => void newLink(),
          },
          canResend && {
            key: 'resend',
            label: t('invitations.resend'),
            disabled: busy !== undefined,
            onClick: () => void resend(),
          },
          {
            key: 'revoke',
            label: t('invitations.revoke'),
            destructive: true,
            disabled: busy !== undefined,
            onClick: () => {
              setRevokeError(undefined);
              setConfirmRevoke(true);
            },
          },
        ]}
      />
      <ConfirmAction
        open={confirmRevoke}
        title={t('invitations.revokeTitle', { email: invitation.email })}
        description={t('invitations.revokeHint')}
        confirmLabel={t('invitations.revoke')}
        error={<SettingsError error={revokeError} />}
        busy={busy === 'revoke'}
        onCancel={() => {
          setConfirmRevoke(false);
          setRevokeError(undefined);
        }}
        onConfirm={() => void revoke()}
      />
      <Dialog
        open={link !== undefined}
        onOpenChange={(value) => {
          if (!value) setLink(undefined);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t('invitations.linkTitle', { email: invitation.email })}
            </DialogTitle>
            <DialogDescription>{t('invitations.linkHint')}</DialogDescription>
          </DialogHeader>
          {link ? (
            <InvitationLink
              url={link}
              label={t('invitations.linkFor', { email: invitation.email })}
            />
          ) : null}
          <DialogFooter>
            <Button onClick={() => setLink(undefined)}>
              {t('invitations.done')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </li>
  );
}

/**
 * The pending and expired invitations, under the users table, with each one's Copy new link (for its inviter), Resend
 * email and Revoke actions. Nothing renders when the viewer may not invite people or no invitation is open.
 */
export function UserInvitations({
  invitations,
  roleNames,
}: {
  readonly invitations: UserInvitationsState;
  /** The translated names of an invitation's roles, normally the list's `roleNames`. */
  readonly roleNames: (
    subject: Pick<ManagedUser, 'roleScopes'>,
  ) => readonly string[];
}): ReactElement | null {
  const { t } = useTranslation(USERS_NAMESPACE);
  const headingId = useId();
  if (!invitations.canInvite) return null;
  if (!invitations.error && invitations.invitations.length === 0) return null;
  return (
    <section aria-labelledby={headingId} className='flex flex-col gap-2'>
      <h2 id={headingId} className='text-base font-medium'>
        {t('invitations.title', { count: invitations.invitations.length })}
      </h2>
      <SettingsError error={invitations.error} retry={invitations.reload} />
      {invitations.invitations.length > 0 ? (
        <ul className='divide-y rounded-lg border px-4'>
          {invitations.invitations.map((invitation) => (
            <InvitationRow
              key={invitation.id}
              invitation={invitation}
              roles={roleNames(invitation)}
              reload={invitations.reload}
            />
          ))}
        </ul>
      ) : null}
    </section>
  );
}
