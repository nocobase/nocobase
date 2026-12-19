/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createAclSnippetAllow } from '@nocobase/client-v2';

export function canAccessEmployeeList(role?: { name: string; snippets?: string[]; allowAll?: boolean } | null) {
  if (role?.allowAll || role?.name === 'root') return true;
  const snippets = role?.snippets ?? [];
  if (snippets.includes('!pm.ai') || snippets.includes('!pm.ai.employees')) return false;
  // roles:check can omit exclusions for partial grants, so require an explicit grant or the entire group.
  const allow = createAclSnippetAllow(snippets);
  return (snippets.includes('pm.ai.employees') || allow('pm.ai.*')) && allow('pm.ai.employees');
}
