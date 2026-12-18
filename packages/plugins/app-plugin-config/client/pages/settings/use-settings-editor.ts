import { errorToastOptions, useToaster } from '@nocobase/app-client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { APPEARANCE_FIELDS } from '../../../shared/settings.js';
import { useConfigTranslation, useLoad } from '../../lib/format.js';
import { reloadPage } from '../../lib/reload.js';
import type { ConfigDraft, SettingsFormProps } from './fields.js';
import {
  readFailure,
  type ConfigItemView,
  type ConfigTakesEffect,
  useSettingsApi,
  type SettingsView,
} from './api.js';

/** How long the toast that announces a reload stays before the page reloads, long enough to be read. */
const RELOAD_DELAY = 2000;

export interface SettingsEditor {
  readonly view: SettingsView | undefined;
  readonly loadFailed: boolean;
  readonly reload: () => void;
  readonly form: Omit<SettingsFormProps, 'section'>;
  readonly changes: number;
  readonly discard: () => void;
  readonly save: () => Promise<void>;
  readonly saving: boolean;
  /**
   * Runs an upload for a setting and answers what it gives, or undefined when the setting was edited, reset or
   * discarded meanwhile, so a late answer never replaces what the person chose since. Save waits while one runs.
   */
  readonly upload: (
    path: string,
    run: () => Promise<string>,
  ) => Promise<string | undefined>;
  /** How many uploads are still on their way. */
  readonly uploading: number;
  /** A stored value waits for the application to restart. */
  readonly pendingRestart: boolean;
}

/** A setting an environment variable fixes is shown with the value in use and no way to change it. */
function lockShadowed(item: ConfigItemView): ConfigItemView {
  if (item.shadowedBy === undefined && item.source !== 'env') return item;
  const { shadowedBy: _shadowedBy, storeValue: _storeValue, ...rest } = item;
  return { ...rest, actions: [] };
}

/** Loads the settings and keeps the unsaved changes until they are saved together or discarded. */
export function useSettingsEditor({
  titleOf,
}: {
  /** What a setting is called, for the values a save was refused for. */
  readonly titleOf: (path: string) => string;
}): SettingsEditor {
  const api = useSettingsApi();
  const toaster = useToaster();
  const { t } = useConfigTranslation();
  const load = useLoad(() => api.read());
  const [drafts, setDrafts] = useState<Readonly<Record<string, ConfigDraft>>>(
    {},
  );
  // The answer to a save replaces what was loaded until the next load.
  const [answer, setAnswer] = useState<{
    readonly over: SettingsView | undefined;
    readonly view: SettingsView;
  }>();
  const [saving, setSaving] = useState(false);
  // A page left before the reload is due does not reload the one opened next.
  const reloadTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(reloadTimer.current), []);
  const view = answer && answer.over === load.data ? answer.view : load.data;
  const items = useMemo(() => view?.items.map(lockShadowed) ?? [], [view]);
  const changes = Object.keys(drafts).length;
  // The upload each setting waits for; a change to the setting replaces it, and its answer is dropped.
  const uploads = useRef(new Map<string, symbol>());
  const [uploading, setUploading] = useState(0);

  const onDraft = (path: string, change: ConfigDraft | undefined) => {
    uploads.current.delete(path);
    setDrafts((current) => {
      const { [path]: _previous, ...rest } = current;
      return change ? { ...rest, [path]: change } : rest;
    });
  };

  const save = async () => {
    if (!view || changes === 0 || saving || uploading > 0) return;
    const values = Object.fromEntries(
      Object.entries(APPEARANCE_FIELDS).flatMap(([field, path]) => {
        const draft = drafts[path];
        if (!draft) return [];
        return [[field, draft.op === 'set' ? draft.value : null]];
      }),
    );
    setSaving(true);
    try {
      const result = await api.update(view.revision, values);
      setAnswer({ over: load.data, view: result });
      setDrafts({});
      announceSaved(result.takesEffect);
    } catch (error) {
      const { reason, paths } = readFailure(error);
      if (reason === 'CONFIG_REVISION_CONFLICT') {
        // The changes stay and apply to the settings as they are now, once the person saves again.
        toaster.show({
          type: 'error',
          title: t('settings.conflict'),
          ...errorToastOptions(error),
        });
        load.reload();
      } else if (reason === 'CONFIG_INVALID')
        toaster.show({
          type: 'error',
          title: t('settings.invalid', {
            settings: paths.map(titleOf).join(', '),
          }),
          ...errorToastOptions(error),
        });
      else
        toaster.show({
          type: 'error',
          title: t('save.failed'),
          ...errorToastOptions(error),
        });
    } finally {
      setSaving(false);
    }
  };

  const upload = useCallback(
    async (path: string, run: () => Promise<string>) => {
      const token = Symbol(path);
      uploads.current.set(path, token);
      setUploading((count) => count + 1);
      try {
        const url = await run();
        if (uploads.current.get(path) !== token) return undefined;
        uploads.current.delete(path);
        return url;
      } catch (error) {
        // A failure of an upload the person has moved on from is theirs no longer.
        if (uploads.current.get(path) !== token) return undefined;
        uploads.current.delete(path);
        throw error;
      } finally {
        setUploading((count) => count - 1);
      }
    },
    [],
  );

  /** Says the save went through, and reloads the page when that is what shows the change. */
  const announceSaved = (takesEffect: ConfigTakesEffect) => {
    if (takesEffect === 'now') {
      toaster.show({
        type: 'success',
        title: t('settings.savedReloading'),
        duration: 0,
      });
      reloadTimer.current = setTimeout(reloadPage, RELOAD_DELAY);
      return;
    }
    toaster.show({
      type: 'success',
      title: t(
        takesEffect === 'shadowed' ? 'settings.saved' : 'settings.savedRestart',
      ),
    });
  };

  return {
    view,
    loadFailed: load.error !== undefined,
    reload: load.reload,
    form: {
      items,
      drafts,
      onDraft,
      canEdit: !saving && view?.canManage === true && view.storeEnabled,
    },
    changes,
    discard: () => {
      uploads.current.clear();
      setDrafts({});
    },
    save,
    saving,
    upload,
    uploading,
    pendingRestart: items.some((item) => item.pendingValue !== undefined),
  };
}
