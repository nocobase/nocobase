import { FeedbackForm } from '#components/feedback-form';
import { useTranslation } from '@nocobase/i18n/client';
import { useMemo, type ReactElement } from 'react';
import { UsersRoundIcon } from 'lucide-react';
import { useParams } from 'react-router';
import { Badge } from '#components/ui/badge';
import { PermissionEditor } from '@nocobase/app-plugin-authorization/client/permission-editor';
import { RoleReview } from '@nocobase/app-plugin-authorization/client/role-review';
import { Button } from '#components/ui/button';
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
    name,
    roleKey,
    readOnly,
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
    reviewing,
    setReviewing,
    persist,
    leave,
    reloadConfirm,
    reload,
    validationError,
    members,
    lapsed,
    removeLapsed,
    objectHints,
  } = useRoleForm(t);
  // Members sit beside the permission tabs. They take effect at once, apart from the permission draft, which switching
  // tabs keeps.
  const tabs = useMemo(
    () =>
      members
        ? [
            ...extraTabs,
            {
              value: 'members',
              icon: <UsersRoundIcon aria-hidden className='size-4' />,
              label: t('settings.members.tab'),
              content: members,
            },
          ]
        : extraTabs,
    [extraTabs, members, t],
  );
  const header = (
    <div className='flex flex-col gap-3'>
      <div className='flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1'>
        <h2 className='min-w-0 text-lg font-semibold break-words'>{name}</h2>
        <code className='max-w-full truncate rounded bg-muted px-1.5 py-0.5 font-mono text-xs whitespace-nowrap text-muted-foreground'>
          {roleKey}
        </code>
        {unrestricted ? (
          <Badge variant='secondary'>{t('settings.unrestrictedRole')}</Badge>
        ) : initial?.protection ? (
          <Badge variant='outline'>{t('settings.protected')}</Badge>
        ) : null}
      </div>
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
              void save();
            }}
            noValidate
            className='flex flex-col gap-4'
          >
            {validationError && (
              <p role='alert' className='text-sm text-destructive'>
                {validationError}
              </p>
            )}
            <PermissionEditor
              tabVariant='line'
              className='rounded-none border-0 bg-transparent'
              menus={workspace?.menus ?? []}
              objects={objects}
              settings={workspace?.settings ?? []}
              value={value}
              onChange={(next) => setDraft(next)}
              unrestricted={unrestricted}
              readOnly={readOnly}
              dirty={dirty}
              header={header}
              footer={footer}
              labels={
                dirty && highRisk
                  ? { ...labels, unsaved: t('settings.unsavedRisky') }
                  : labels
              }
              menuDefaults={workspace?.menuDefaults}
              tabs={tabs}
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
        cancelLabel={t('settings.keepEditing')}
        confirmLabel={t('settings.discardChanges')}
        busy={false}
        onCancel={() => setReloadConfirm(false)}
        onConfirm={reload}
      />
    </div>
  );
}
export default function RoleForm(): ReactElement {
  const { key } = useParams();
  return <RoleEditor key={key} />;
}
