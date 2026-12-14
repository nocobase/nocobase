import { FeedbackForm } from '#components/feedback-form';
import { useTranslation } from '@nocobase/i18n/client';
import { useState, type ReactElement } from 'react';
import { ShieldIcon, UsersRoundIcon } from 'lucide-react';
import { cn } from 'cn';
import { useParams, useSearchParams } from 'react-router';
import { Badge } from '#components/ui/badge';
import { PermissionEditor } from '@nocobase/app-plugin-authorization/client/permission-editor';
import { RoleReview } from '@nocobase/app-plugin-authorization/client/role-review';
import { Button } from '#components/ui/button';
import { Input } from '#components/ui/input';
import { Label } from '#components/ui/label';
import {
  ConfirmAction,
  SettingsError,
  SettingsLoading,
} from '@nocobase/app-plugin-authorization/client/settings-feedback';

import { useRoleForm } from '@nocobase/app-plugin-authorization/client/page-parts/role-form';
export type { RolesOutletContext } from '@nocobase/app-plugin-authorization/client/page-parts/role-form';

function RoleEditor(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-authorization');
  const {
    creating,
    name,
    roleKey,
    readOnly,
    nameInvalid,
    setNameDraft,
    keyInvalid,
    keyConflict,
    setKeyConflict,
    setKeyDraft,
    unrestricted,
    initial,
    dirty,
    allowed,
    busy,
    discard,
    request,
    options,
    error,
    setReloadConfirm,
    sourceKey,
    location,
    save,
    workspace,
    objects,
    value,
    setDraft,
    labels,
    highRisk,
    changes,
    notes,
    extensionChanges,
    extraTabs,
    tabBadges,
    reviewing,
    setReviewing,
    persist,
    leave,
    reloadConfirm,
    reload,
    validationError,
    members,
    memberCount,
    lapsed,
    removeLapsed,
    objectHints,
  } = useRoleForm(t);
  // Permissions are a draft saved together; members take effect at once. A new role has no members yet.
  const [section, setSection] = useState<'permissions' | 'members'>(
    'permissions',
  );
  const showMembers = section === 'members' && members !== undefined;
  const sections = members !== undefined && (
    <div
      role='tablist'
      aria-label={t('settings.roleSections')}
      data-slot='role-sections'
      className='grid w-full shrink-0 grid-cols-2 gap-1 rounded-lg border bg-muted/60 p-1 sm:inline-grid sm:w-auto'
    >
      {(['permissions', 'members'] as const).map((item) => (
        <button
          key={item}
          type='button'
          role='tab'
          aria-selected={section === item}
          data-slot='role-section'
          className={cn(
            'inline-flex min-h-8 min-w-0 items-center justify-center gap-1.5 rounded-md px-2 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-3',
            section === item && 'bg-background text-foreground shadow-sm',
          )}
          onClick={() => setSection(item)}
        >
          {item === 'permissions' ? (
            <ShieldIcon aria-hidden className='size-4' />
          ) : (
            <UsersRoundIcon aria-hidden className='size-4' />
          )}
          {t(
            item === 'permissions'
              ? 'settings.sectionPermissions'
              : 'settings.members.tab',
          )}
          <span
            className={cn(
              'rounded-full px-1.5 text-xs leading-5 font-normal tabular-nums',
              item === 'permissions'
                ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                : 'bg-primary/10 text-primary',
            )}
          >
            {item === 'permissions'
              ? dirty && allowed
                ? t('settings.sectionUnsaved', {
                    count:
                      changes.length +
                      notes.length +
                      extensionChanges.reduce(
                        (sum, tab) => sum + tab.items.length,
                        0,
                      ),
                  })
                : t('settings.sectionDraft')
              : memberCount === undefined
                ? t('settings.sectionInstant')
                : t('settings.sectionInstantCount', { count: memberCount })}
          </span>
        </button>
      ))}
    </div>
  );
  const header = (
    <div className='flex flex-col gap-3'>
      {creating ? (
        <div className='flex flex-wrap items-end gap-3'>
          <div className='flex min-w-48 flex-1 flex-col gap-1.5'>
            <Label htmlFor='role-name'>
              {t('settings.roleName')}
              <span aria-hidden className='text-destructive'>
                *
              </span>
            </Label>
            <Input
              id='role-name'
              name='title'
              required
              value={name}
              disabled={readOnly}
              aria-invalid={nameInvalid}
              aria-errormessage={nameInvalid ? 'role-name-error' : undefined}
              onChange={(event) => setNameDraft(event.target.value)}
            />
            {nameInvalid && (
              <p id='role-name-error' className='text-xs text-destructive'>
                {t('settings.required')}
              </p>
            )}
          </div>
          <div className='flex min-w-40 flex-col gap-1.5 sm:max-w-56'>
            <Label htmlFor='role-key'>
              {t('settings.key')}
              <span aria-hidden className='text-destructive'>
                *
              </span>
            </Label>
            <Input
              id='role-key'
              name='key'
              required
              value={roleKey}
              disabled={!creating || readOnly}
              aria-invalid={keyInvalid}
              aria-errormessage={keyInvalid ? 'role-key-error' : undefined}
              onChange={(event) => {
                setKeyConflict(false);
                setKeyDraft(event.target.value);
              }}
            />
            {keyInvalid && (
              <p id='role-key-error' className='text-xs text-destructive'>
                {t(keyConflict ? 'settings.keyConflict' : 'settings.required')}
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className='flex flex-wrap items-start justify-between gap-3'>
          <div className='flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1'>
            <h2 className='min-w-0 text-lg font-semibold break-words'>
              {name}
            </h2>
            <code className='max-w-full truncate rounded bg-muted px-1.5 py-0.5 font-mono text-xs whitespace-nowrap text-muted-foreground'>
              {roleKey}
            </code>
            {unrestricted ? (
              <Badge variant='secondary'>
                {t('settings.unrestrictedRole')}
              </Badge>
            ) : initial?.protection ? (
              <Badge variant='outline'>{t('settings.protected')}</Badge>
            ) : null}
          </div>
          {sections}
        </div>
      )}
      {initial?.protection && !unrestricted && (
        <p className='text-sm text-muted-foreground'>
          {t('settings.protectedHint')}
        </p>
      )}
    </div>
  );
  const footer = (
    <>
      {dirty && allowed && (
        <Button type='button' variant='ghost' disabled={busy} onClick={discard}>
          {t('settings.discardChanges')}
        </Button>
      )}
      {allowed && (
        <Button type='submit' disabled={busy || !dirty}>
          {t(busy ? 'settings.saving' : 'settings.reviewAndSave')}
        </Button>
      )}
    </>
  );

  return (
    <div className='flex min-w-0 flex-col gap-4'>
      <SettingsError error={request.error} retry={request.reload} />
      <SettingsError error={options.error} retry={options.reload} />
      {error instanceof Error && 'status' in error && error.status === 409 && (
        <Button variant='outline' onClick={() => setReloadConfirm(true)}>
          {t('settings.reload')}
        </Button>
      )}
      {(request.loading && sourceKey && !request.data) ||
      (options.loading && !options.data) ? (
        <SettingsLoading />
      ) : (
        !request.error &&
        !options.error && (
          <FeedbackForm
            key={location.pathname}
            submitting={busy}
            error={error}
            errorContent={<SettingsError error={error} inline />}
            onSubmit={(event) => {
              event.preventDefault();
              void save(event.currentTarget);
            }}
            noValidate
            className='flex flex-col gap-4'
          >
            {validationError && (
              <p role='alert' className='text-sm text-destructive'>
                {validationError}
              </p>
            )}
            {showMembers && (
              <div className='flex flex-col gap-3 px-4 pt-3 pb-4'>
                {header}
                {members}
              </div>
            )}
            <PermissionEditor
              tabVariant='line'
              className={cn(
                'rounded-none border-0 bg-transparent',
                showMembers && 'hidden',
              )}
              menus={workspace?.menus ?? []}
              objects={objects}
              settings={workspace?.settings ?? []}
              value={value}
              onChange={(next) => setDraft(next)}
              unrestricted={unrestricted}
              readOnly={readOnly}
              dirty={dirty}
              // The members view shows the header itself; the hidden editor keeps none, so it appears once.
              header={showMembers ? undefined : header}
              footer={footer}
              labels={
                dirty
                  ? {
                      ...labels,
                      unsaved: t(
                        highRisk
                          ? 'settings.unsavedCountRisky'
                          : 'settings.unsavedCount',
                        {
                          count:
                            changes.length +
                            notes.length +
                            extensionChanges.reduce(
                              (sum, tab) => sum + tab.items.length,
                              0,
                            ),
                        },
                      ),
                    }
                  : labels
              }
              menuDefaults={workspace?.menuDefaults}
              tabs={extraTabs}
              tabBadges={tabBadges}
              objectHints={objectHints}
              lapsed={lapsed}
              onRemoveLapsed={readOnly ? undefined : removeLapsed}
            />
          </FeedbackForm>
        )
      )}
      {reviewing && (
        <RoleReview
          changes={changes}
          notes={notes}
          extensions={extensionChanges}
          busy={busy}
          onCancel={() => setReviewing(false)}
          onConfirm={() => void persist()}
        />
      )}
      {leave.dialog}
      <ConfirmAction
        open={reloadConfirm}
        title={t('settings.discardTitle')}
        description={t('settings.discardHint')}
        busy={false}
        onCancel={() => setReloadConfirm(false)}
        onConfirm={reload}
      />
    </div>
  );
}
export default function RoleForm(): ReactElement {
  const { key } = useParams();
  const [search] = useSearchParams();
  return <RoleEditor key={key ?? `$new:${search.get('copy') ?? ''}`} />;
}
