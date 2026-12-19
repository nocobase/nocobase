import { actionAccess } from '@nocobase/authorization/core/access';
import { ApiClientError, useToaster } from '@nocobase/app-client';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import type { useTranslation } from '@nocobase/i18n/client';
import { useCallback, useEffect, useState } from 'react';

import {
  useApiKeysAdminApi,
  type KeyRuleField,
  type KeyRules,
  type KeyRulesChange,
  type KeyRulesUpdate,
} from '../lib/admin-api.js';

type Translate = ReturnType<typeof useTranslation>['t'];

/** The editable values in the API key rules page. */
export type KeyRulesDraft = Pick<KeyRules, KeyRuleField>;

const FIELDS: readonly KeyRuleField[] = [
  'allowSameAsMe',
  'personalMaxDays',
  'personalDefaultDays',
  'idleDisableDays',
];

/** The message for each refusal a person can act on, under `rules.errors`. */
const REFUSALS: Readonly<Record<string, string>> = {
  CONFIG_REVISION_CONFLICT: 'conflict',
  CONFIG_STORE_DISABLED: 'readOnly',
  API_KEY_RULES_READ_ONLY: 'readOnly',
  CONFIG_PATH_NOT_WRITABLE: 'locked',
  CONFIG_INVALID: 'invalid',
  AUTHORIZATION_DENIED: 'forbidden',
};

/** State and operations for an API key rules form. */
export interface KeyRulesForm {
  /** The rules as the server last answered them, with where each comes from. */
  readonly rules: KeyRules | undefined;
  readonly draft: KeyRulesDraft | undefined;
  readonly dirty: boolean;
  readonly error: unknown;
  readonly mayManage: boolean;
  /** Whether the reader can change this rule here now. */
  readonly editable: (field: KeyRuleField) => boolean;
  readonly reload: () => void;
  readonly reset: () => void;
  readonly save: () => Promise<void>;
  /** Removes the value saved on this page, so `config.yml` or the default applies again. */
  readonly restore: (field: KeyRuleField) => Promise<void>;
  readonly saving: boolean;
  readonly update: (patch: Partial<KeyRulesDraft>) => void;
}

function draftOf(rules: KeyRules): KeyRulesDraft {
  const {
    allowSameAsMe,
    personalMaxDays,
    personalDefaultDays,
    idleDisableDays,
  } = rules;
  return {
    allowSameAsMe,
    personalMaxDays,
    personalDefaultDays,
    idleDisableDays,
  };
}

/** The rules the draft changes, by name. */
function changesOf(
  rules: KeyRules | undefined,
  draft: KeyRulesDraft | undefined,
): Partial<KeyRulesDraft> {
  if (!rules || !draft) return {};
  return Object.fromEntries(
    FIELDS.filter((field) => draft[field] !== rules[field]).map((field) => [
      field,
      draft[field],
    ]),
  );
}

/**
 * Loads and saves the rules. Only the rules that changed are sent, over the configuration revision they were read at;
 * when someone else saved first, the latest rules are loaded instead. A copy can supply a validator that returns the
 * message to show when saving is blocked.
 */
export function useKeyRules(
  t: Translate,
  validate?: (draft: Readonly<KeyRulesDraft>) => string | undefined,
): KeyRulesForm {
  const admin = useApiKeysAdminApi();
  const toaster = useToaster();
  const { can: mayManageKeys } = useCan(actionAccess('apiKeys', 'manage'));
  const [rules, setRules] = useState<KeyRules>();
  const [draft, setDraft] = useState<KeyRulesDraft>();
  const [error, setError] = useState<unknown>();
  const [saving, setSaving] = useState(false);
  const [loads, setLoads] = useState(0);
  const reload = useCallback(() => {
    setError(undefined);
    setLoads((value) => value + 1);
  }, []);
  useEffect(() => {
    let active = true;
    admin.rules().then(
      (found) => {
        if (!active) return;
        setRules(found);
        setDraft(draftOf(found));
      },
      (failure: unknown) => {
        if (active) setError(failure);
      },
    );
    return () => {
      active = false;
    };
  }, [admin, loads]);
  const mayManage =
    mayManageKeys && rules?.configuration?.canConfigure !== false;
  const editable = (field: KeyRuleField): boolean =>
    mayManage && rules?.fields[field]?.editable === true;
  const changes = changesOf(rules, draft);
  const dirty = Object.keys(changes).length > 0;

  const showSaved = (change: KeyRulesChange, title: string) => {
    if (change.takesEffect === 'shadowed')
      toaster.show({
        type: 'warning',
        title,
        description: t('rules.shadowed', {
          names: change.shadowed
            .map(({ variable, path }) => variable ?? path)
            .join(', '),
        }),
      });
    else toaster.show({ type: 'success', title });
  };
  const showFailure = async (cause: unknown) => {
    const reason = cause instanceof ApiClientError ? cause.reason : undefined;
    if (reason === 'CONFIG_REVISION_CONFLICT') {
      await loadAfterConflict();
      return;
    }
    toaster.show({
      type: 'error',
      title: t(`rules.errors.${REFUSALS[reason ?? ''] ?? 'failed'}`),
    });
  };
  /**
   * Somebody else saved first: load theirs, so saving again goes over the rules as they are now. Until this server has
   * read their change it still answers the revision that was refused; the draft then stays, as saving it again would
   * only be refused again.
   */
  const loadAfterConflict = async () => {
    const refused = rules?.configuration?.revision;
    let latest: KeyRules | undefined;
    try {
      latest = await admin.rules();
    } catch {
      latest = undefined;
    }
    if (!latest || latest.configuration?.revision === refused) {
      toaster.show({ type: 'error', title: t('rules.errors.conflictPending') });
      return;
    }
    setRules(latest);
    setDraft(draftOf(latest));
    toaster.show({ type: 'error', title: t('rules.errors.conflict') });
  };
  const send = async (update: Omit<KeyRulesUpdate, 'revision'>) =>
    admin.saveRules({
      revision: rules?.configuration?.revision ?? '',
      ...update,
    });

  const save = async () => {
    if (!draft || !mayManage || !dirty) return;
    const validationError = validate?.(draft);
    if (validationError) {
      toaster.show({ type: 'error', title: validationError });
      return;
    }
    setSaving(true);
    try {
      const saved = await send(changes);
      setRules(saved.rules);
      setDraft(draftOf(saved.rules));
      showSaved(saved.change, t('rules.saved'));
    } catch (cause) {
      await showFailure(cause);
    } finally {
      setSaving(false);
    }
  };
  const restore = async (field: KeyRuleField) => {
    if (!rules || !mayManage) return;
    setSaving(true);
    try {
      const saved = await send({ restore: [field] });
      setRules(saved.rules);
      // Other unsaved changes stay.
      setDraft((current) => ({
        ...draftOf(saved.rules),
        ...changesOf(rules, current),
        [field]: saved.rules[field],
      }));
      showSaved(saved.change, t('rules.restored'));
    } catch (cause) {
      await showFailure(cause);
    } finally {
      setSaving(false);
    }
  };
  const update = (patch: Partial<KeyRulesDraft>) =>
    setDraft((current) => {
      if (!current) return current;
      const next = { ...current, ...patch };
      // The default cannot outlive the longest allowed; a default the deployment fixes is left for the server to judge.
      if (
        next.personalMaxDays !== null &&
        next.personalDefaultDays > next.personalMaxDays &&
        rules?.fields.personalDefaultDays.editable !== false
      )
        return { ...next, personalDefaultDays: next.personalMaxDays };
      return next;
    });
  const reset = (): void => {
    if (rules) setDraft(draftOf(rules));
  };
  return {
    rules,
    draft,
    dirty,
    error,
    mayManage,
    editable,
    reload,
    reset,
    save,
    restore,
    saving,
    update,
  };
}
