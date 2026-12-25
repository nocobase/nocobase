import { useTranslation } from '@nocobase/i18n/client';
import type { PermissionSet } from '@nocobase/app-plugin-authorization/client';
import { type ReactElement } from 'react';
import { Navigate, NavLink, Outlet } from 'react-router';
import { PlusIcon, SearchIcon } from 'lucide-react';
import { RowActions } from '#components/row-actions';
import { RoleDialog } from '@nocobase/app-plugin-authorization/client/role-dialog';
import { cn } from 'cn';
import {
  AuthorizationPage,
  ROLES_TAB,
} from '@nocobase/app-plugin-authorization/client/page-frame';
import { Badge } from '#components/ui/badge';
import { Button } from '#components/ui/button';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '#components/ui/input-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#components/ui/select';
import { ListEmpty } from '@nocobase/app-client';
import { ListFeedback, ListFeedbackActions } from '#components/list-feedback';
import { RefreshButton } from '#components/refresh-button';

import { useRoles } from '@nocobase/app-plugin-authorization/client/page-parts/roles';

export default function RolesPage(): ReactElement {
  const { t, i18n } = useTranslation('@nocobase/app-plugin-authorization');
  const {
    roles,
    rows,
    current,
    context,
    selected,
    atList,
    first,
    base,
    canCreate,
    canUpdate,
    canDelete,
    editorLocked,
    action,
    setAction,
    saved,
    listState,
    request,
    search,
    setSearch,
    text,
    navigate,
  } = useRoles(t, i18n.language);
  // Until the roles are read, and after that read failed, nobody knows what there is to add to.
  const listKnown =
    listState === 'ready' ||
    listState === 'empty' ||
    listState === 'no-results' ||
    listState === 'refresh-failed';
  // Without a role there is nothing to edit beside the list: the message takes the page, not a narrow column, and the
  // header offers the first role.
  const pageLevel =
    listState === 'failed' ||
    listState === 'empty' ||
    (listState === 'refresh-failed' && roles.length === 0);
  function rowActions(role: PermissionSet) {
    const locked = role.key === selected && editorLocked;
    return (
      <RowActions
        label={t('settings.actionsFor', { name: text(role.title ?? role.key) })}
        actions={[
          canUpdate &&
            (role.protection?.allow.includes('updateTitle') ||
              (!role.unrestricted &&
                (!role.protection ||
                  role.protection.allow.includes('update')))) && {
              key: 'edit',
              label: t('settings.editRole'),
              disabled: locked,
              onClick: () => setAction({ kind: 'edit', role }),
            },
          canCreate &&
            !role.unrestricted && {
              key: 'copy',
              label: t('settings.duplicateRole'),
              onClick: () => setAction({ kind: 'copy', role }),
            },
          canDelete &&
            !role.unrestricted &&
            (!role.protection || role.protection.allow.includes('delete')) && {
              key: 'delete',
              label: t('settings.deleteRole'),
              disabled: locked,
              destructive: true,
              onClick: () => setAction({ kind: 'delete', role }),
            },
        ]}
      />
    );
  }
  return (
    <AuthorizationPage
      tab={ROLES_TAB}
      description={t('settings.rolesDescription')}
      actions={
        pageLevel ? (
          <>
            {canCreate && listKnown ? (
              <Button onClick={() => setAction({ kind: 'create' })}>
                <PlusIcon />
                {t('settings.newRole')}
              </Button>
            ) : null}
            <RefreshButton
              label={t('settings.refresh')}
              refreshing={request.loading}
              onRefresh={request.reload}
            />
          </>
        ) : undefined
      }
    >
      {pageLevel ? (
        <>
          <ListFeedback
            state={listState}
            onRetry={request.reload}
            busy={request.loading}
          >
            {/* A failed refresh of a list known to be empty. */}
            <ListEmpty />
          </ListFeedback>
          {/* The New role address still opens its dialog; no role is there to edit. */}
          {selected ? null : <Outlet context={context} />}
        </>
      ) : (
        <div className='grid min-w-0 rounded-lg border bg-card text-card-foreground lg:grid-cols-[16rem_minmax(0,1fr)]'>
          {/* On a phone the roles are a select above the editor, so the permissions stay in view; the search, loading,
              error and empty states show there as well as in the side list. */}
          <aside
            aria-label={t('settings.roles')}
            className='flex min-w-0 flex-col gap-2 border-b p-3 lg:border-r lg:border-b-0'
          >
            <div className='flex min-w-0 flex-wrap items-center gap-2'>
              <div className='min-w-0 flex-1 lg:hidden'>
                <Select
                  items={roles.map((role) => ({
                    value: role.key,
                    label: text(role.title ?? role.key),
                  }))}
                  disabled={!rows.length}
                  value={selected ?? null}
                  onValueChange={(value) => {
                    if (value)
                      void navigate({
                        pathname: `${base}/${encodeURIComponent(String(value))}/edit`,
                      });
                  }}
                >
                  <SelectTrigger
                    aria-label={t('settings.roles')}
                    className='w-full'
                  >
                    <SelectValue placeholder={t('settings.selectRole')} />
                  </SelectTrigger>
                  <SelectContent>
                    {rows.map((role) => (
                      <SelectItem key={role.key} value={role.key}>
                        {text(role.title ?? role.key)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <InputGroup className='order-last w-full min-w-0 basis-full lg:order-none lg:w-auto lg:flex-1 lg:basis-0'>
                <InputGroupAddon>
                  <SearchIcon />
                </InputGroupAddon>
                <InputGroupInput
                  value={search}
                  placeholder={t('settings.roleSearch')}
                  aria-label={t('settings.roleSearch')}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </InputGroup>
              {canCreate && listKnown && (
                <Button
                  variant='outline'
                  size='icon-sm'
                  aria-label={t('settings.newRole')}
                  title={t('settings.newRole')}
                  // A new role is named in a dialog, like renaming, duplicating and deleting, then opens to its permissions.
                  onClick={() => setAction({ kind: 'create' })}
                >
                  <PlusIcon />
                </Button>
              )}
              {current && (
                <div className='lg:hidden'>{rowActions(current)}</div>
              )}
            </div>
            <div>
              <ListFeedbackActions
                state={listState}
                onRetry={
                  listState === 'refresh-failed' ? request.reload : undefined
                }
                busy={request.loading}
              />
              <ListFeedback
                state={listState}
                placeholder={{ density: 'inline' }}
                onClear={() => setSearch('')}
                onRetry={request.reload}
                busy={request.loading}
              >
                <nav className='hidden max-h-[60svh] flex-col gap-0.5 overflow-y-auto lg:flex lg:max-h-[calc(100svh-14rem)]'>
                  {rows.map((role) => (
                    <div
                      key={role.key}
                      className={cn(
                        'flex items-center gap-1 rounded-md pr-1 hover:bg-accent has-focus-visible:bg-accent has-aria-expanded:bg-accent',
                        selected === role.key && 'bg-accent',
                      )}
                    >
                      <NavLink
                        to={{
                          pathname: `${base}/${encodeURIComponent(role.key)}/edit`,
                        }}
                        aria-current={
                          selected === role.key ? 'page' : undefined
                        }
                        className={cn(
                          'flex min-w-0 flex-1 items-center gap-2 rounded-md px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring',
                          selected === role.key && 'font-medium',
                        )}
                      >
                        {/* The name has the first line to itself; its key and badge share the second. */}
                        <span className='grid min-w-0 flex-1 gap-0.5'>
                          <span
                            className='block truncate'
                            title={text(role.title ?? role.key)}
                          >
                            {text(role.title ?? role.key)}
                          </span>
                          <span className='flex min-w-0 items-center gap-2'>
                            <span
                              className='min-w-0 truncate font-mono text-xs text-muted-foreground'
                              title={role.key}
                            >
                              {role.key}
                            </span>
                            {role.unrestricted ? (
                              <Badge variant='secondary' className='shrink-0'>
                                {t('settings.unrestrictedRole')}
                              </Badge>
                            ) : role.protection ? (
                              <Badge variant='outline' className='shrink-0'>
                                {t('settings.protected')}
                              </Badge>
                            ) : null}
                          </span>
                        </span>
                      </NavLink>
                      {rowActions(role)}
                    </div>
                  ))}
                </nav>
              </ListFeedback>
            </div>
          </aside>
          <section className='min-w-0'>
            {atList && first ? (
              <Navigate
                replace
                to={{
                  pathname: `${base}/${encodeURIComponent(first.key)}/edit`,
                }}
              />
            ) : null}
            <Outlet context={context} />
          </section>
        </div>
      )}
      {action && (
        <RoleDialog
          action={action}
          onClose={() => setAction(undefined)}
          onSaved={saved}
        />
      )}
    </AuthorizationPage>
  );
}
