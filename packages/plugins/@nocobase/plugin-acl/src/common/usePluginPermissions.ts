/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { IResource } from '@nocobase/sdk';
import { useLatest, useRequest } from 'ahooks';
import { useState } from 'react';
import { enabledSystemSnippets } from './settings-snippets';
import { getPluginPermissions, type PermissionRow, type Setting } from './plugin-permissions';

export function usePluginPermissions(options: {
  resource: IResource;
  roles: IResource;
  settings: readonly Setting[];
  mobile: { title: string; available: boolean };
  role: { name: string; snippets?: string[] };
  active: boolean;
  onSnippetsChange?: (snippets: string[]) => void;
  onSaved: () => void;
}) {
  const { resource, role, active } = options;
  const [saving, setSaving] = useState(false);
  const currentRole = useLatest(role?.name);
  const { data, loading, error, refreshAsync } = useRequest(
    async () => {
      const response = await resource.list({ paginate: false });
      return { name: role.name, snippets: response.data.data as string[] };
    },
    {
      ready: active && !!role?.name,
      refreshDeps: [role?.name, enabledSystemSnippets(role?.snippets).includes('pm')],
      refreshOnWindowFocus: active,
      onSuccess: (result) => {
        if (result.name === currentRole.current) options.onSnippetsChange?.(result.snippets);
      },
    },
  );
  const snippets = data && data.name === role?.name ? data.snippets : role?.snippets ?? [];
  const all = getPluginPermissions(options.settings, snippets, options.mobile);
  const checkboxProps = (row: PermissionRow) => ({
    checked: row.checked,
    indeterminate: row.indeterminate,
    disabled: row.disabled || saving || loading || !!error || data?.name !== role?.name,
    onChange: async () => {
      const { add, remove } = row.toggle();
      setSaving(true);
      try {
        await options.roles.setPluginPermissions({
          filterByTk: role.name,
          values: { add, remove, expected: snippets.filter((rule) => rule.startsWith('!pm.')) },
        });
      } catch {
        // The API client reports the error. Refresh stale or failed writes before the next edit.
        return;
      } finally {
        setSaving(false);
        if (currentRole.current === role.name) await refreshAsync();
      }
      if (currentRole.current === role.name) options.onSaved();
    },
  });
  return { all, checkboxProps, loading: loading || saving };
}
