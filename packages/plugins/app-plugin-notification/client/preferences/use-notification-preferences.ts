import { useState } from 'react';

import type { NotificationPreferencesView } from '../../shared/preferences.js';
import { useNotificationPreferenceSections } from '../extensions.js';
import { useLoaded, useSettingsApi, type Loaded } from '../settings/hooks.js';
import { failureMessage, type Translate } from '../text.js';

export interface PreferenceState {
  loaded: Loaded<NotificationPreferencesView>;
  reload: () => void;
  view: NotificationPreferencesView | undefined;
  saving: string | null;
  error: { id: string; message: string } | null;
  toggle: (kind: string, channelType: string, enabled: boolean) => void;
  sections: ReturnType<
    ReturnType<typeof useNotificationPreferenceSections>['list']
  >;
}

/** Read and save the person's channel choices, and resolve contributed settings sections. */
export function useNotificationPreferences(t: Translate): PreferenceState {
  const api = useSettingsApi();
  const sections = useNotificationPreferenceSections().list();
  const [loaded, reload] = useLoaded(() => api.preferences(), 'preferences');
  const [saved, setSaved] = useState<NotificationPreferencesView>();
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState<{ id: string; message: string } | null>(
    null,
  );
  const view = saved ?? (loaded.state === 'ready' ? loaded.data : undefined);
  const toggle = (kind: string, channelType: string, enabled: boolean) => {
    const id = `${kind}:${channelType}`;
    setSaving(id);
    setError(null);
    api.savePreferences([{ kind, channelType, enabled }]).then(
      (next) => {
        setSaved(next);
        setSaving(null);
      },
      (cause: unknown) => {
        setSaving(null);
        setError({
          id,
          message: failureMessage(cause, t('preferences.saveFailed')),
        });
      },
    );
  };
  return { loaded, reload, view, saving, error, toggle, sections };
}
