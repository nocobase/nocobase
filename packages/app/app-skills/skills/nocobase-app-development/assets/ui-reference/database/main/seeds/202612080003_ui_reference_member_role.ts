import { defineSeed } from '@nocobase/db';
import {
  actionAccess,
  encodeAuthorizationTitle,
  pageAccess,
} from '@nocobase/authorization/core';
import { definePermissionSet } from '@nocobase/authorization/permission-sets';

// Installation data, not a sample: the role people need to open the UI reference pages and to be assigned a task.
// Administrators give it to members on the Users page; the task dialog's setup hint links there while nobody holds
// it. An existing definition, edited by an administrator or not, is left alone.
export default defineSeed({
  name: '202612080003_ui_reference_member_role',
  transaction: true,
  async run(task) {
    // Database-only runs can load application seeds without the authorization plugin's Collections.
    try {
      await task.repository('authorizationPermissionSets').exists();
    } catch (error) {
      if (
        error instanceof Error &&
        Reflect.get(error, 'code') === 'COLLECTION_NOT_FOUND'
      )
        return;
      throw error;
    }
    const definition = definePermissionSet('ui-reference-member')
      .title('UI reference member')
      .grant(pageAccess('ui-reference'))
      .grant(actionAccess('uiReference', 'read'))
      .grant(actionAccess('uiReference', 'manage'))
      .build();
    if (
      await task.query
        .selectFrom('authorizationPermissionSets')
        .select('key')
        .where('key', '=', definition.key)
        .executeTakeFirst()
    )
      return;
    const now = new Date();
    await task.query
      .insertInto('authorizationPermissionSets')
      .values({
        id: definition.key,
        key: definition.key,
        title: encodeAuthorizationTitle(definition.title),
        grants: JSON.stringify(definition.grants),
        createdAt: now,
        updatedAt: now,
      })
      .execute();
  },
});
