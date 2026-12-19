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
  if (snippets.includes('!pm.ai') || snippets.includes('!pm.ai.list')) return false;
  // A partial pattern such as pm.ai.l* can match the new name even if roles:check omitted its exclusion.
  const allow = createAclSnippetAllow(snippets);
  return (snippets.includes('pm.ai.list') || allow('pm.ai.*')) && allow('pm.ai.list');
}
