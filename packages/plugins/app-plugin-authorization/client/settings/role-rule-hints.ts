import { useApiClient } from '@nocobase/app-client';
import { useEffect, useMemo, useState } from 'react';
import type { PermissionObjectHint } from '#components/permission-editor';
import { useCan } from '../use-can.js';
import {
  DEFAULT_ACCESS_RULES,
  RESTRICTION_RULES,
  SHARING_RULES,
  type DataRuleKind,
} from './data-rule-kinds.js';

interface StoredRule {
  readonly resource: { readonly type: string; readonly id: string };
  readonly actions: readonly {
    readonly selection?: { readonly type: string; readonly key?: string };
  }[];
}

const KINDS = [DEFAULT_ACCESS_RULES, SHARING_RULES, RESTRICTION_RULES] as const;

/** Whether a rule hands out every record of its table. */
const opensEverything = (rule: StoredRule): boolean =>
  rule.actions.some(
    (action) =>
      action.selection?.type === 'all' ||
      (action.selection?.type === 'recordAccess' &&
        action.selection.key === 'allRecords'),
  );

/** The rules of one kind the person may read; none when they may not, or when the rule plugin is not installed. */
function useRules(kind: DataRuleKind): readonly StoredRule[] {
  const api = useApiClient();
  const { can } = useCan({
    resource: { type: 'resource', id: kind.settings },
    action: 'view',
  });
  const [rules, setRules] = useState<readonly StoredRule[]>([]);
  useEffect(() => {
    if (!can) return;
    const request = new AbortController();
    void api
      .request<{ data: readonly StoredRule[] }>({
        path: `authorization/${kind.path}`,
        signal: request.signal,
      })
      .then(
        (response) => {
          if (!request.signal.aborted)
            setRules(
              Array.isArray(response?.data)
                ? response.data.filter(
                    (rule: StoredRule | undefined) => rule?.resource,
                  )
                : [],
            );
        },
        () => undefined,
      );
    return () => request.abort();
  }, [api, can, kind.path]);
  return can ? rules : [];
}

/**
 * The data rules in effect on each object's table, by object id (`type:id`), for the role editor: how many rules of each
 * kind apply, and a warning when default access opens every record to every role.
 */
export function useRuleHints(
  t: (key: string, options?: Record<string, unknown>) => string,
): Readonly<Record<string, readonly PermissionObjectHint[]>> {
  const defaults = useRules(KINDS[0]);
  const sharing = useRules(KINDS[1]);
  const restrictions = useRules(KINDS[2]);
  return useMemo(() => {
    const counts = new Map<
      string,
      { defaults: number; sharing: number; restrictions: number; wide: boolean }
    >();
    const add = (
      rules: readonly StoredRule[],
      field: 'defaults' | 'sharing' | 'restrictions',
    ): void => {
      for (const rule of rules) {
        const key = `${rule.resource.type}:${rule.resource.id}`;
        const entry = counts.get(key) ?? {
          defaults: 0,
          sharing: 0,
          restrictions: 0,
          wide: false,
        };
        entry[field] += 1;
        if (field === 'defaults' && opensEverything(rule)) entry.wide = true;
        counts.set(key, entry);
      }
    };
    add(defaults, 'defaults');
    add(sharing, 'sharing');
    add(restrictions, 'restrictions');
    const hints: Record<string, PermissionObjectHint[]> = {};
    for (const [key, entry] of counts) {
      const parts = [
        entry.defaults
          ? t('settings.ruleHints.defaults', { count: entry.defaults })
          : '',
        entry.sharing
          ? t('settings.ruleHints.sharing', { count: entry.sharing })
          : '',
        entry.restrictions
          ? t('settings.ruleHints.restrictions', { count: entry.restrictions })
          : '',
      ].filter(Boolean);
      hints[key] = [
        {
          text: t('settings.ruleHints.inEffect', { rules: parts.join(' · ') }),
        },
        ...(entry.wide
          ? [{ text: t('settings.ruleHints.wide'), tone: 'warning' as const }]
          : []),
      ];
    }
    return hints;
  }, [defaults, sharing, restrictions, t]);
}
