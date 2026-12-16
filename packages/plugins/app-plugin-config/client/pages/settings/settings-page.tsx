/** The frame of the settings page: the heading, what the last load or save came to, and the bar that saves. */
import { AlertTriangle, CircleCheck, Info, RotateCw } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';

import { Alert, AlertDescription } from '#components/ui/alert';
import { Button } from '#components/ui/button';
import { Spinner } from '#components/ui/spinner';

import type { Translate } from '../../lib/format.js';
import { useLeaveGuard } from './use-leave-guard.js';
import type { SettingsEditor } from './use-settings-editor.js';

function Notice({
  tone = 'default',
  action,
  children,
}: {
  readonly tone?: 'default' | 'destructive' | 'success';
  readonly action?: ReactNode;
  readonly children: ReactNode;
}): ReactElement {
  const Icon =
    tone === 'destructive'
      ? AlertTriangle
      : tone === 'success'
        ? CircleCheck
        : Info;
  return (
    <Alert
      variant={tone === 'destructive' ? 'destructive' : 'default'}
      role={tone === 'destructive' ? 'alert' : 'status'}
    >
      <Icon aria-hidden />
      <AlertDescription className='flex flex-wrap items-center justify-between gap-2'>
        <span className='min-w-0'>{children}</span>
        {action}
      </AlertDescription>
    </Alert>
  );
}

export function SettingsPage({
  title,
  editor,
  titleOf,
  t,
  children,
}: {
  readonly title: string;
  readonly editor: SettingsEditor;
  /** What a setting is called, for the values a save was refused for. */
  readonly titleOf: (path: string) => string;
  readonly t: Translate;
  readonly children: ReactNode;
}): ReactElement {
  const leaveDialog = useLeaveGuard(editor.changes > 0, t);
  const { view, failure, saved } = editor;
  const retry = (
    <Button type='button' size='sm' variant='outline' onClick={editor.reload}>
      {t('page.retry')}
    </Button>
  );
  return (
    <section className='w-full space-y-4 p-4 sm:space-y-6 sm:p-6 md:p-8'>
      <h1 className='font-heading text-2xl font-semibold tracking-tight'>
        {title}
      </h1>
      {editor.loadFailed && (
        <Notice tone='destructive' action={retry}>
          {t('settings.loadFailed')}
        </Notice>
      )}
      {!view && !editor.loadFailed && (
        <div className='flex items-center gap-2 text-sm text-muted-foreground'>
          <Spinner />
          {t('common.loading')}
        </div>
      )}
      {view && (
        <>
          {view.canManage && !view.storeEnabled && (
            <Notice>{t('page.noStore.description')}</Notice>
          )}
          {saved === 'now' && (
            <Notice
              tone='success'
              action={
                <Button
                  type='button'
                  size='sm'
                  variant='outline'
                  onClick={() => window.location.reload()}
                >
                  <RotateCw aria-hidden />
                  {t('settings.reloadPage')}
                </Button>
              }
            >
              {t('settings.savedNow')}
            </Notice>
          )}
          {editor.pendingRestart && (
            <Notice>{t('settings.pendingRestart')}</Notice>
          )}
          {failure && (
            <Notice tone='destructive'>
              {failure.kind === 'invalid'
                ? t('settings.invalid', {
                    settings: failure.paths.map(titleOf).join(', '),
                  })
                : t(
                    failure.kind === 'conflict'
                      ? 'settings.conflict'
                      : 'save.failed',
                  )}
            </Notice>
          )}
          {children}
          {editor.changes > 0 && (
            <div
              data-save-bar
              className='sticky bottom-3 z-10 flex items-center justify-end gap-2 rounded-xl border bg-popover p-3 text-popover-foreground shadow-lg'
            >
              <Button
                type='button'
                variant='outline'
                disabled={editor.saving}
                onClick={editor.discard}
              >
                {t('draft.discard')}
              </Button>
              <Button
                type='button'
                disabled={editor.saving}
                onClick={() => void editor.save()}
              >
                {editor.saving ? t('save.saving') : t('settings.save')}
              </Button>
            </div>
          )}
        </>
      )}
      {leaveDialog}
    </section>
  );
}
