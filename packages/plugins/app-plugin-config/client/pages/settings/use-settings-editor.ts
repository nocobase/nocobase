import type {
  ConfigDraft,
  ConfigDraftChange,
  ConfigItemView,
  ConfigTakesEffect,
} from '@nocobase/app-client/config';
import { useMemo, useState } from 'react';

import { APPEARANCE_FIELDS } from '../../../shared/settings.js';
import { readFailure } from '../../lib/api.js';
import { useLoad } from '../../lib/format.js';
import type { SettingsFormProps } from '../config/fields.js';
import { useSettingsApi, type SettingsView } from './api.js';

/** Why a save was refused: someone saved first, values the server does not accept, or anything else. */
export type SaveFailure =
  | { readonly kind: 'conflict' | 'failed' }
  | { readonly kind: 'invalid'; readonly paths: readonly string[] };

export interface SettingsEditor {
  readonly view: SettingsView | undefined;
  readonly loadFailed: boolean;
  readonly reload: () => void;
  readonly form: Omit<SettingsFormProps, 'section'>;
  readonly changes: number;
  readonly discard: () => void;
  readonly save: () => Promise<void>;
  readonly saving: boolean;
  readonly failure: SaveFailure | undefined;
  /** When the last save takes effect, until something changes again. */
  readonly saved: ConfigTakesEffect | undefined;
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
export function useSettingsEditor(): SettingsEditor {
  const api = useSettingsApi();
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
  const [failure, setFailure] = useState<SaveFailure>();
  const [saved, setSaved] = useState<ConfigTakesEffect>();
  const view = answer && answer.over === load.data ? answer.view : load.data;
  const items = useMemo(() => view?.items.map(lockShadowed) ?? [], [view]);
  const changes = Object.keys(drafts).length;

  const onDraft = (path: string, change: ConfigDraftChange | undefined) => {
    setSaved(undefined);
    setFailure(undefined);
    setDrafts((current) => {
      const { [path]: _previous, ...rest } = current;
      const item = items.find((entry) => entry.path === path);
      if (!change || !item) return rest;
      return {
        ...rest,
        [path]: {
          ...change,
          originSecret: item.secret,
          originType: item.type,
        },
      };
    });
  };

  const save = async () => {
    if (!view || changes === 0 || saving) return;
    const values = Object.fromEntries(
      Object.entries(APPEARANCE_FIELDS).flatMap(([field, path]) => {
        const draft = drafts[path];
        if (!draft) return [];
        return [[field, draft.op === 'set' ? draft.value : null]];
      }),
    );
    setSaving(true);
    setFailure(undefined);
    try {
      const result = await api.update(view.revision, values);
      setAnswer({ over: load.data, view: result });
      setDrafts({});
      setSaved(result.takesEffect);
    } catch (error) {
      const { reason, paths } = readFailure(error);
      if (reason === 'CONFIG_REVISION_CONFLICT') {
        // The changes stay and apply to the settings as they are now, once the person saves again.
        setFailure({ kind: 'conflict' });
        load.reload();
      } else if (reason === 'CONFIG_INVALID')
        setFailure({ kind: 'invalid', paths: paths.map(({ path }) => path) });
      else setFailure({ kind: 'failed' });
    } finally {
      setSaving(false);
    }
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
      setDrafts({});
      setFailure(undefined);
    },
    save,
    saving,
    failure,
    saved,
    pendingRestart: items.some((item) => item.pendingValue !== undefined),
  };
}
