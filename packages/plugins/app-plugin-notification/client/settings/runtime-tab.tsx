import { ApiClientError, useToaster } from '@nocobase/app-client';
import { FileTextIcon, InfoIcon } from 'lucide-react';
import {
  useEffect,
  useId,
  useState,
  type FormEvent,
  type ReactElement,
} from 'react';

import type {
  NotificationRuntimeSettingView,
  NotificationRuntimeSettingsView,
} from '../../shared/settings.js';
import { Button } from '../components/ui/button.js';
import { FieldError } from '../components/ui/field.js';
import { Skeleton } from '../components/ui/skeleton.js';
import { Spinner } from '../components/ui/spinner.js';
import { failedFields, failureMessage, useNotificationText } from '../text.js';
import { useLeaveGuard, useSavedToast } from './guards.js';
import { useLoaded, useReportLoading, useSettingsApi } from './hooks.js';
import { SettingInput } from './setting-fields.js';
import {
  settingChanged,
  settingDraft,
  settingValue,
  type SettingDraft,
} from './setting-values.js';
import { LoadState } from './shared.js';

/**
 * The application-wide settings of notifications: delivery retries, the job queue, rate limits and what each channel
 * type adds, such as the browser push key. Those who may change them do so in place and save the changes together.
 */
export function RuntimeTab({
  revision,
  onGuide,
  focusField,
  onFocused,
  onLoadingChange,
}: {
  /** Changes when the page is refreshed, to load the settings again. */
  readonly revision: number;
  /** Opens the guide to setting them in config.yml, when they cannot be changed here. */
  readonly onGuide: () => void;
  /** A setting to scroll to and focus once the settings show, such as `push.contact` from a channel's issue. */
  readonly focusField?: string | null;
  readonly onFocused?: () => void;
  /** Told whether the settings are loading, so the page header's Refresh can show it. */
  readonly onLoadingChange?: (loading: boolean) => void;
}): ReactElement {
  const api = useSettingsApi();
  const { language } = useNotificationText();
  const [loaded, reload, loading] = useLoaded(
    () => api.runtimeSettings(),
    `runtime:${language}`,
  );
  useReportLoading(onLoadingChange, loading);
  // A refresh of the page loads them again and keeps the changes not saved yet.
  useEffect(() => {
    if (revision) reload();
  }, [revision, reload]);
  if (loaded.state === 'loading')
    return (
      <div
        className='grid gap-3 rounded-lg border p-4'
        role='status'
        aria-busy='true'
      >
        {['w-2/3', 'w-1/2', 'w-3/5', 'w-2/5'].map((width) => (
          <Skeleton className={`h-4 ${width}`} key={width} />
        ))}
      </div>
    );
  if (loaded.state === 'error')
    return <LoadState loaded={loaded} onRetry={reload} />;
  return (
    <RuntimeEditor
      settings={loaded.data}
      reload={reload}
      onGuide={onGuide}
      focusField={focusField}
      onFocused={onFocused}
    />
  );
}

function RuntimeEditor({
  settings,
  reload,
  onGuide,
  focusField,
  onFocused,
}: {
  readonly settings: NotificationRuntimeSettingsView;
  readonly reload: () => void;
  readonly onGuide: () => void;
  readonly focusField?: string | null;
  readonly onFocused?: () => void;
}): ReactElement {
  const { t } = useNotificationText();
  const api = useSettingsApi();
  const toaster = useToaster();
  const showSaved = useSavedToast();
  const id = useId();
  const [draft, setDraft] = useState<Readonly<Record<string, SettingDraft>>>(
    {},
  );
  // A link to a setting scrolls its row into view and focuses its input.
  useEffect(() => {
    if (!focusField) return;
    const row = document.querySelector<HTMLElement>(
      `[data-setting-key="${CSS.escape(focusField)}"]`,
    );
    if (!row) return;
    row.scrollIntoView({ block: 'center' });
    row.querySelector<HTMLElement>('input, button, [role="switch"]')?.focus({
      preventScroll: true,
    });
    onFocused?.();
  }, [focusField, onFocused]);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const [rejected, setRejected] = useState<readonly string[]>([]);
  const { configuration } = settings;
  const canEdit = Boolean(
    configuration?.canConfigure && configuration.storeEnabled,
  );
  const all = settings.groups.flatMap((group) => group.settings);
  const saved = (setting: NotificationRuntimeSettingView) =>
    settingDraft(setting, setting.value);
  const valueOf = (setting: NotificationRuntimeSettingView) =>
    draft[setting.key] ?? saved(setting);
  const changed = all.filter(
    (setting) =>
      draft[setting.key] !== undefined &&
      settingChanged(saved(setting), draft[setting.key]),
  );
  const dirty = changed.length > 0;
  const leaveDialog = useLeaveGuard(dirty);
  const problems = new Map(
    changed.flatMap((setting) => {
      const result = settingValue(setting, valueOf(setting));
      return 'error' in result ? [[setting.key, result.error] as const] : [];
    }),
  );
  const set = (key: string, value: SettingDraft) => {
    setError(undefined);
    setRejected([]);
    setDraft((current) => ({ ...current, [key]: value }));
  };
  const discard = () => {
    setDraft({});
    setSubmitted(false);
    setError(undefined);
    setRejected([]);
  };
  const submit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    event.stopPropagation();
    if (!dirty || saving || !canEdit) return;
    setSubmitted(true);
    setError(undefined);
    const wrong = changed.find((setting) => problems.has(setting.key));
    if (wrong) {
      document.getElementById(`${id}-${wrong.key}`)?.focus();
      return;
    }
    const values = Object.fromEntries(
      changed.flatMap((setting) => {
        const result = settingValue(setting, valueOf(setting));
        if ('error' in result) return [];
        // An emptied secret keeps the saved one.
        if (setting.input === 'secret' && result.value === null) return [];
        return [[setting.key, result.value] as const];
      }),
    );
    // Only a blank secret was typed, which keeps the saved one: nothing to save.
    if (Object.keys(values).length === 0) {
      discard();
      return;
    }
    setSaving(true);
    try {
      const change = await api.updateRuntimeSettings({
        revision: configuration?.revision ?? '',
        values,
      });
      showSaved(t('settings.runtime.saved'), change);
      setDraft({});
      setSubmitted(false);
      reload();
    } catch (cause) {
      const title = t('settings.runtime.saveFailed');
      setError(failureMessage(cause, title));
      toaster.show({ type: 'error', title });
      setRejected(failedFields(cause));
      // Somebody else saved first: load theirs, so saving again goes over the settings as they are now.
      if (cause instanceof ApiClientError && cause.status === 409) reload();
    } finally {
      setSaving(false);
    }
  };
  const notice = !configuration
    ? t('settings.runtime.readonly.unavailable')
    : !configuration.storeEnabled
      ? t('settings.runtime.readonly.storeDisabled')
      : !configuration.canConfigure
        ? t('settings.runtime.readonly.permission')
        : undefined;
  return (
    <>
      <form
        className='space-y-4'
        noValidate
        onSubmit={(event) => void submit(event)}
      >
        {notice ? (
          <div
            className='flex flex-col gap-3 rounded-lg border bg-muted/40 px-4 py-2.5 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between'
            role='note'
          >
            <p className='flex items-start gap-2'>
              <InfoIcon aria-hidden='true' className='mt-0.5 size-4 shrink-0' />
              {notice}
            </p>
            {configuration?.storeEnabled ? null : (
              <Button
                type='button'
                variant='outline'
                size='sm'
                className='shrink-0'
                onClick={onGuide}
              >
                <FileTextIcon aria-hidden='true' />
                {t('channels.guideTitle')}
              </Button>
            )}
          </div>
        ) : null}
        {settings.groups.map((group) => (
          <section
            className='overflow-hidden rounded-lg border'
            data-slot='notification-runtime-group'
            key={group.key}
          >
            <header className='border-b bg-muted/30 px-4 py-2.5'>
              <h2 className='text-sm font-semibold'>{group.title}</h2>
              {group.description ? (
                <p className='mt-0.5 text-sm text-muted-foreground'>
                  {group.description}
                </p>
              ) : null}
            </header>
            <dl className='divide-y'>
              {group.settings.map((setting) => {
                const inputId = `${id}-${setting.key}`;
                const problem =
                  (submitted ? problems.get(setting.key) : undefined) ??
                  (rejected.includes(setting.key) ? 'invalid' : undefined);
                const generated =
                  setting.generate &&
                  typeof draft[setting.key] === 'string' &&
                  draft[setting.key] !== '';
                return (
                  <div
                    className='grid gap-2 px-4 py-3 text-sm md:grid-cols-2 md:gap-6'
                    data-slot='notification-runtime-row'
                    data-setting-key={setting.key}
                    key={setting.key}
                  >
                    <dt>
                      {setting.input === 'readonly' ? (
                        <p className='font-medium'>{setting.label}</p>
                      ) : (
                        <label className='font-medium' htmlFor={inputId}>
                          {setting.label}
                        </label>
                      )}
                      {setting.description ? (
                        <p
                          className='mt-0.5 text-muted-foreground'
                          id={`${inputId}-effect`}
                        >
                          {setting.description}
                        </p>
                      ) : null}
                    </dt>
                    <dd className='grid min-w-0 content-start justify-items-start gap-1.5'>
                      <SettingInput
                        field={setting}
                        id={inputId}
                        value={valueOf(setting)}
                        onChange={(value) => set(setting.key, value)}
                        disabled={!canEdit || !setting.editable || saving}
                        invalid={problem !== undefined}
                        describedBy={
                          setting.description ? `${inputId}-effect` : undefined
                        }
                        secretSet={setting.value === true}
                        options={
                          setting.input === 'select'
                            ? [
                                {
                                  value: '',
                                  label: t('settings.form.useDefault'),
                                },
                                ...(setting.options ?? []),
                              ]
                            : undefined
                        }
                      />
                      {problem ? (
                        <FieldError>
                          {t(`settings.form.errors.${problem}`, {
                            min: setting.min,
                            max: setting.max,
                          })}
                        </FieldError>
                      ) : null}
                      {generated ? (
                        <span className='text-muted-foreground'>
                          {t('settings.runtime.generated')}
                        </span>
                      ) : null}
                      {setting.input === 'readonly' ? null : setting.source ===
                        'environment' ? (
                        <span className='text-muted-foreground'>
                          {t('settings.form.setByEnvironment', {
                            name: setting.variable ?? '',
                          })}
                        </span>
                      ) : !canEdit || !setting.editable ? (
                        // Read-only: say where the value comes from.
                        <span className='text-muted-foreground'>
                          {canEdit ? `${t('settings.runtime.locked')} ` : ''}
                          {t(`settings.form.source.${setting.source}`)}
                        </span>
                      ) : null}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </section>
        ))}
        {dirty ? (
          <div
            className='sticky bottom-3 z-10 grid gap-2 rounded-lg border bg-card px-4 py-2.5 text-sm text-card-foreground shadow-sm'
            data-slot='notification-runtime-save-bar'
          >
            {error ? (
              <p className='text-destructive' role='alert'>
                {error}
              </p>
            ) : null}
            <div className='flex min-w-0 flex-wrap items-center gap-2'>
              <span
                className='mr-auto inline-flex items-center gap-1.5 text-muted-foreground'
                role='status'
              >
                <span
                  aria-hidden='true'
                  className='size-1.5 rounded-full bg-(--status-warning)'
                />
                {t('settings.form.unsaved')}
              </span>
              <Button
                disabled={saving}
                onClick={discard}
                type='button'
                variant='ghost'
              >
                {t('settings.form.discard')}
              </Button>
              <Button disabled={saving} type='submit'>
                {saving ? <Spinner aria-hidden /> : null}
                {t('settings.form.save')}
              </Button>
            </div>
          </div>
        ) : null}
      </form>
      {leaveDialog}
    </>
  );
}
