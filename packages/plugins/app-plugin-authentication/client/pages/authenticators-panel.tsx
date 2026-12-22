import { useToaster } from '@nocobase/app-client';
import { cn } from 'cn';
import {
  PencilIcon,
  PlusIcon,
  RotateCcwIcon,
  Trash2Icon,
  TriangleAlertIcon,
} from 'lucide-react';
import { useState, type ReactElement } from 'react';

import { Badge } from '../components/ui/badge.js';
import { Button } from '../components/ui/button.js';
import { Spinner } from '../components/ui/spinner.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table.js';
import {
  identityChangeAccounts,
  refusalMessage,
  showChange,
  useAuthenticatorApi,
  useAuthenticatorList,
  type AuthenticatorChange,
  type AuthenticatorView,
} from '../settings/authenticators.js';
import { AuthenticatorFormDialog } from './authenticator-form-dialog.js';
import { ConfirmDialog } from './confirm-dialog.js';
import { useAuthenticationTranslation } from './i18n.js';
import { Panel, SettingsLoadError, SourceBadge } from './shared.js';

const HEAD = 'h-9 px-3 text-xs font-medium text-muted-foreground';
const CELL = 'px-3 py-2.5 align-top whitespace-normal';

const STATUS_TONES: Readonly<Record<AuthenticatorView['status'], string>> = {
  active: 'bg-(--status-success-background) text-(--status-success)',
  error: 'bg-(--status-warning-background) text-(--status-warning)',
  disabled: 'bg-muted text-muted-foreground',
};

type Pending =
  | { readonly kind: 'form'; readonly name?: string }
  | {
      readonly kind: 'delete' | 'restore';
      readonly authenticator: AuthenticatorView;
    }
  | {
      readonly kind: 'confirmRestore';
      readonly authenticator: AuthenticatorView;
      readonly accounts: number;
    };

/** The authenticators of `auth.authenticators`: added, changed, tested and deleted here by those who may. */
export function AuthenticatorsPanel({
  authBase,
  onChanged,
}: {
  /** Better Auth's public address, which callback URLs start with. */
  readonly authBase: string;
  /** Something changed, so what else the page shows about sign-in may have too. */
  readonly onChanged: () => void;
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  const list = useAuthenticatorList();
  const api = useAuthenticatorApi();
  const toaster = useToaster();
  const [pending, setPending] = useState<Pending>();
  const [busy, setBusy] = useState<string>();

  if (!list.data)
    return list.isPending ? (
      <div className='flex justify-center py-6'>
        <Spinner />
      </div>
    ) : (
      <SettingsLoadError
        message={t('authenticatorUi.listFailed')}
        retrying={list.isFetching}
        onRetry={list.refetch}
      />
    );

  const { data: authenticators, meta } = list.data;
  const { canConfigure, storeEnabled, revision } = meta.configuration;
  const editable = canConfigure && storeEnabled;
  const reload = (): void => {
    list.refetch();
    onChanged();
  };
  const apply = async (
    { name }: AuthenticatorView,
    title: string,
    change: () => Promise<AuthenticatorChange>,
    onIdentityChange?: (accounts: number) => void,
  ): Promise<void> => {
    setBusy(name);
    try {
      showChange(toaster, title, await change());
      reload();
    } catch (cause) {
      const accounts = identityChangeAccounts(cause);
      if (accounts !== undefined && onIdentityChange)
        onIdentityChange(accounts);
      else {
        toaster.show({
          type: 'error',
          title: refusalMessage(cause, t('authenticatorUi.form.saveFailed')),
        });
        // Somebody else may have changed it first.
        list.refetch();
      }
    }
    setBusy(undefined);
  };
  const remove = (authenticator: AuthenticatorView): Promise<void> =>
    apply(
      authenticator,
      t('authenticatorUi.delete.done', { name: authenticator.name }),
      () => api.remove(authenticator.name, revision),
    );
  const restore = (
    authenticator: AuthenticatorView,
    confirmIdentityChange = false,
  ): Promise<void> =>
    apply(
      authenticator,
      t('authenticatorUi.restore.done', { name: authenticator.name }),
      () =>
        api.update(authenticator.name, {
          revision,
          restore: true,
          ...(confirmIdentityChange ? { confirmIdentityChange } : {}),
        }),
      (accounts) =>
        setPending({ kind: 'confirmRestore', authenticator, accounts }),
    );
  const asked = pending?.kind === 'form' ? undefined : pending?.authenticator;

  return (
    <>
      <Panel
        title={t('authenticatorUi.title')}
        actions={
          editable && meta.authenticatorTypes.some(({ addable }) => addable) ? (
            <Button size='sm' onClick={() => setPending({ kind: 'form' })}>
              <PlusIcon aria-hidden />
              {t('authenticatorUi.add')}
            </Button>
          ) : null
        }
      >
        {!editable ? (
          <p className='border-b bg-muted/30 px-4 py-2.5 text-sm text-muted-foreground'>
            {canConfigure
              ? t('settings.form.storeDisabled')
              : t('settings.form.viewOnly')}
          </p>
        ) : null}
        {authenticators.length ? (
          <Table>
            <TableHeader className='bg-muted/40'>
              <TableRow className='hover:bg-transparent'>
                {(
                  ['name', 'type', 'status', 'source', 'accounts'] as const
                ).map((column) => (
                  <TableHead key={column} className={HEAD}>
                    {t(`authenticatorUi.columns.${column}`)}
                  </TableHead>
                ))}
                <TableHead className={cn(HEAD, 'w-px')}>
                  <span className='sr-only'>
                    {t('settings.columns.actions')}
                  </span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {authenticators.map((authenticator) => (
                <Row
                  key={authenticator.name}
                  authenticator={authenticator}
                  busy={busy === authenticator.name}
                  editable={editable}
                  onOpen={() =>
                    setPending({ kind: 'form', name: authenticator.name })
                  }
                  onDelete={() => setPending({ kind: 'delete', authenticator })}
                  onRestore={() =>
                    setPending({ kind: 'restore', authenticator })
                  }
                />
              ))}
            </TableBody>
          </Table>
        ) : (
          <p className='px-4 py-6 text-center text-sm text-muted-foreground'>
            {t('authenticatorUi.empty')}
          </p>
        )}
      </Panel>
      {pending?.kind === 'form' ? (
        <AuthenticatorFormDialog
          authBase={authBase}
          authenticator={authenticators.find(
            ({ name }) => name === pending.name,
          )}
          meta={meta}
          names={authenticators.map(({ name }) => name)}
          onClose={() => setPending(undefined)}
          onConflict={list.refetch}
          onSaved={() => {
            setPending(undefined);
            reload();
          }}
        />
      ) : null}
      <ConfirmDialog
        open={pending?.kind === 'delete'}
        title={t('authenticatorUi.delete.title', { name: asked?.name })}
        description={
          asked?.linkedAccountCount
            ? t('authenticatorUi.delete.linked', {
                total: asked.linkedAccountCount,
              })
            : t('authenticatorUi.delete.description')
        }
        action={t('authenticatorUi.delete.action')}
        onCancel={() => setPending(undefined)}
        onConfirm={() => {
          setPending(undefined);
          if (asked) void remove(asked);
        }}
      />
      <ConfirmDialog
        open={pending?.kind === 'restore'}
        title={t('authenticatorUi.restore.title', { name: asked?.name })}
        description={t('authenticatorUi.restore.description')}
        action={t('authenticatorUi.restore.action')}
        onCancel={() => setPending(undefined)}
        onConfirm={() => {
          setPending(undefined);
          if (asked) void restore(asked);
        }}
      />
      <ConfirmDialog
        open={pending?.kind === 'confirmRestore'}
        title={t('authenticatorUi.identityChange.title')}
        description={t('authenticatorUi.identityChange.description', {
          name: asked?.name,
          total: pending?.kind === 'confirmRestore' ? pending.accounts : 0,
        })}
        action={t('authenticatorUi.identityChange.action')}
        onCancel={() => setPending(undefined)}
        onConfirm={() => {
          setPending(undefined);
          if (asked) void restore(asked, true);
        }}
      />
    </>
  );
}

function Row({
  authenticator,
  editable,
  busy,
  onOpen,
  onDelete,
  onRestore,
}: {
  readonly authenticator: AuthenticatorView;
  readonly editable: boolean;
  readonly busy: boolean;
  readonly onOpen: () => void;
  readonly onDelete: () => void;
  readonly onRestore: () => void;
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  const { name, status, diagnostic, usedBy } = authenticator;
  return (
    <TableRow data-testid={`authenticator-${name}`}>
      <TableCell className={cn(CELL, 'min-w-40')}>
        <p className='font-medium'>{name}</p>
        {usedBy.length ? (
          <p className='text-xs text-muted-foreground'>
            {t('authenticatorUi.usedBy', {
              names: usedBy.map(({ label }) => label).join(', '),
            })}
          </p>
        ) : null}
      </TableCell>
      <TableCell className={CELL}>{authenticator.typeLabel}</TableCell>
      <TableCell className={CELL}>
        <Badge variant='secondary' className={STATUS_TONES[status]}>
          {status === 'error' ? (
            <TriangleAlertIcon aria-hidden />
          ) : (
            <span aria-hidden className='size-1.5 rounded-full bg-current' />
          )}
          {t(`authenticatorUi.status.${status}`)}
        </Badge>
        {diagnostic ? (
          <p className='mt-1 max-w-72 text-xs break-words text-(--status-warning)'>
            {diagnostic}
          </p>
        ) : null}
      </TableCell>
      <TableCell className={CELL}>
        <SourceBadge origin={{ source: authenticator.source }} />
      </TableCell>
      <TableCell className={CELL}>{authenticator.linkedAccountCount}</TableCell>
      <TableCell className={cn(CELL, 'w-px')}>
        <div className='flex justify-end gap-1.5'>
          <Button
            size='sm'
            variant='outline'
            aria-label={t(
              editable
                ? 'authenticatorUi.editNamed'
                : 'authenticatorUi.viewNamed',
              { name },
            )}
            disabled={busy}
            onClick={onOpen}
          >
            {busy ? <Spinner /> : editable ? <PencilIcon aria-hidden /> : null}
            {editable ? t('authenticatorUi.edit') : t('authenticatorUi.view')}
          </Button>
          {editable && authenticator.restorable ? (
            <Button
              size='sm'
              variant='outline'
              aria-label={t('authenticatorUi.restore.title', { name })}
              title={t('authenticatorUi.restore.action')}
              disabled={busy}
              onClick={onRestore}
            >
              <RotateCcwIcon aria-hidden />
            </Button>
          ) : null}
          {editable && authenticator.deletable ? (
            <Button
              size='sm'
              variant='outline'
              aria-label={t('authenticatorUi.delete.title', { name })}
              // What names it has to stop doing so first.
              disabled={busy || usedBy.length > 0}
              onClick={onDelete}
            >
              <Trash2Icon aria-hidden />
            </Button>
          ) : null}
        </div>
      </TableCell>
    </TableRow>
  );
}
