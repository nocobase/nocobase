import { errorToastOptions, useToaster } from '@nocobase/app-client';
import { useCallback, useMemo, useState } from 'react';

import type { NotificationPreferencesView } from '@nocobase/notification/shared';
import { useNotificationPreferenceSections } from '../extensions.js';
import { useLoaded, useSettingsApi, type Loaded } from '../settings/hooks.js';
import { type Translate } from '../text.js';

export interface PreferenceState {
  loaded: Loaded<NotificationPreferencesView>;
  /** Loads the preferences again, dropping choices shown before. */
  reload: () => void;
  /** The loaded preferences with the choices made since, shown before the server confirms them. */
  view: NotificationPreferencesView | undefined;
  /** The `<kind>:<channel type>` cells being saved. */
  saving: ReadonlySet<string>;
  /** Saves one choice on its own; a failure puts the switch back and says so in a toast. */
  toggle: (kind: string, channelType: string, enabled: boolean) => void;
  sections: ReturnType<
    ReturnType<typeof useNotificationPreferenceSections>['list']
  >;
}

const cellId = (kind: string, channelType: string) => `${kind}:${channelType}`;

/** Read and save the person's channel choices, and resolve contributed settings sections. */
export function useNotificationPreferences(t: Translate): PreferenceState {
  const api = useSettingsApi();
  const toaster = useToaster();
  const sections = useNotificationPreferenceSections().list();
  const [loaded, load] = useLoaded(() => api.preferences(), 'preferences');
  const [chosen, setChosen] = useState<ReadonlyMap<string, boolean>>(
    () => new Map(),
  );
  const [saving, setSaving] = useState<ReadonlySet<string>>(() => new Set());
  const data = loaded.state === 'ready' ? loaded.data : undefined;
  const view = useMemo(
    () =>
      data && {
        ...data,
        kinds: data.kinds.map((kind) => ({
          ...kind,
          channels: kind.channels.map((channel) => ({
            ...channel,
            enabled:
              chosen.get(cellId(kind.id, channel.type)) ?? channel.enabled,
          })),
        })),
      },
    [data, chosen],
  );
  const reload = useCallback(() => {
    setChosen(new Map());
    load();
  }, [load]);
  const choose = (id: string, enabled: boolean) =>
    setChosen((value) => new Map(value).set(id, enabled));
  const mark = (id: string, busy: boolean) =>
    setSaving((value) => {
      const next = new Set(value);
      if (busy) next.add(id);
      else next.delete(id);
      return next;
    });
  const toggle = (kind: string, channelType: string, enabled: boolean) => {
    const id = cellId(kind, channelType);
    choose(id, enabled);
    mark(id, true);
    api.savePreferences([{ kind, channelType, enabled }]).then(
      () => mark(id, false),
      (cause: unknown) => {
        // The switch is locked while it saves, so what it showed before is the opposite choice.
        choose(id, !enabled);
        mark(id, false);
        toaster.show({
          ...errorToastOptions(cause),
          type: 'error',
          title: t('preferences.saveFailed'),
        });
      },
    );
  };
  return { loaded, reload, view, saving, toggle, sections };
}
