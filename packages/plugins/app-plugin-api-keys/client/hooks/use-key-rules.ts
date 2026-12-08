import { useToaster } from '@nocobase/app-client';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import type { useTranslation } from '@nocobase/i18n/client';
import { useCallback, useEffect, useState } from 'react';

import { useApiKeysAdminApi, type KeyRules } from '../lib/admin-api.js';

const API_KEYS = { type: 'settings', id: 'apiKeys' } as const;

type Translate = ReturnType<typeof useTranslation>['t'];

/** The editable values in the API key rules page. */
export type KeyRulesDraft = Omit<KeyRules, 'idleSince' | 'saved'>;

/** State and operations for an API key rules form. */
export interface KeyRulesForm {
  readonly draft: KeyRulesDraft | undefined;
  readonly dirty: boolean;
  readonly error: unknown;
  readonly mayManage: boolean;
  readonly reload: () => void;
  readonly reset: () => void;
  readonly save: () => Promise<void>;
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

/** Loads and saves the rules. A copy can supply a validator that returns the message to show when saving is blocked. */
export function useKeyRules(
  t: Translate,
  validate?: (draft: Readonly<KeyRulesDraft>) => string | undefined,
): KeyRulesForm {
  const admin = useApiKeysAdminApi();
  const toaster = useToaster();
  const { can: mayManage } = useCan({ resource: API_KEYS, action: 'manage' });
  const [rules, setRules] = useState<KeyRules>();
  const [draft, setDraft] = useState<KeyRulesDraft>();
  const [error, setError] = useState<unknown>();
  const [saving, setSaving] = useState(false);
  const [revision, setRevision] = useState(0);
  const reload = useCallback(() => {
    setError(undefined);
    setRevision((value) => value + 1);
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
  }, [admin, revision]);
  const dirty =
    rules !== undefined &&
    draft !== undefined &&
    (draft.allowSameAsMe !== rules.allowSameAsMe ||
      draft.personalMaxDays !== rules.personalMaxDays ||
      draft.personalDefaultDays !== rules.personalDefaultDays ||
      draft.idleDisableDays !== rules.idleDisableDays);
  const save = async () => {
    if (!draft || !mayManage) return;
    const validationError = validate?.(draft);
    if (validationError) {
      toaster.show({ type: 'error', title: validationError });
      return;
    }
    setSaving(true);
    try {
      const saved = await admin.saveRules(draft);
      setRules(saved);
      toaster.show({ type: 'success', title: t('rules.saved') });
    } catch {
      toaster.show({ type: 'error', title: t('rules.failed') });
    } finally {
      setSaving(false);
    }
  };
  const update = (patch: Partial<KeyRulesDraft>) =>
    setDraft((current) => {
      if (!current) return current;
      const next = { ...current, ...patch };
      // The default cannot outlive the longest allowed.
      if (
        next.personalMaxDays !== null &&
        next.personalDefaultDays > next.personalMaxDays
      )
        return { ...next, personalDefaultDays: next.personalMaxDays };
      return next;
    });
  const reset = (): void => {
    if (rules) setDraft(draftOf(rules));
  };
  return {
    draft,
    dirty,
    error,
    mayManage,
    reload,
    reset,
    save,
    saving,
    update,
  };
}
