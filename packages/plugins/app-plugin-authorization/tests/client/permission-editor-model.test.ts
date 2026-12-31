import { describe, expect, it } from 'vitest';

import {
  higherRisk,
  menuWarnings,
  applyQuickSetMany,
  enableDefaults,
  quickSelection,
  quickToggle,
  quickSetLevel,
  quickSetManyRemovals,
  permissionChanges,
  setSettingsLevel,
  settingsLevel,
  type PermissionObject,
  type PermissionSettingsPage,
} from '../../client/components/permission-editor-model.js';

const customers: PermissionObject = {
  id: 'customers',
  label: 'Customers',
  actions: [
    {
      id: 'customers.view',
      label: 'View',
      view: true,
      scopes: [
        {
          id: 'records',
          options: [
            { value: 'all', label: 'All' },
            { value: 'own', label: 'Own' },
          ],
          defaultValue: 'own',
        },
      ],
    },
    { id: 'customers.export', label: 'Export', risk: 'sensitive' },
  ],
};
const roles: PermissionObject = {
  id: 'roles',
  label: 'Roles',
  actions: [
    { id: 'roles.read', label: 'Read roles', view: true },
    {
      id: 'roles.update',
      label: 'Change roles',
      risk: 'high',
      requires: ['roles.read'],
    },
  ],
};
const page: PermissionSettingsPage = {
  id: 'permissions',
  label: 'Roles & permissions',
  objects: [roles],
};
const all = [customers, roles];

describe('permission editor rules', () => {
  it('turns on the defaults a page declares at their default scope, including sensitive ones, but never high-risk ones', () => {
    const change = enableDefaults(all, {}, [
      'customers.view',
      'customers.export',
      'roles.update',
    ]);
    expect(change.added).toEqual(['customers.view', 'customers.export']);
    // No chosen scope: the action uses its slot's default.
    expect(change.grants).toEqual({
      'customers.view': {},
      'customers.export': {},
    });
  });

  it('sets several objects at once with one quick setting and reads which setting each matches', () => {
    const notes: PermissionObject = {
      id: 'notes',
      label: 'Notes',
      actions: [
        { id: 'notes.view', label: 'View', view: true },
        { id: 'notes.edit', label: 'Edit', requires: ['customers.view'] },
      ],
    };
    const objects = [customers, notes];
    expect(quickSetLevel(customers, {})).toBe('none');
    // All enables every configurable action, including sensitive ones; excludeRisky leaves them off.
    const everything = applyQuickSetMany(objects, {}, objects, 'all').grants;
    expect(Object.keys(everything).sort()).toEqual([
      'customers.export',
      'customers.view',
      'notes.edit',
      'notes.view',
    ]);
    expect(quickSetLevel(customers, everything)).toBe('all');
    expect(quickSetLevel(notes, everything)).toBe('all');
    const safeOnly = applyQuickSetMany(objects, {}, objects, 'all', {
      excludeRisky: true,
    }).grants;
    expect(Object.keys(safeOnly).sort()).toEqual([
      'customers.view',
      'notes.edit',
      'notes.view',
    ]);
    expect(quickSetLevel(customers, safeOnly, { excludeRisky: true })).toBe(
      'view',
    );
    expect(
      quickSetLevel(notes, { 'notes.edit': {}, 'customers.view': {} }),
    ).toBe('custom');
    // Turning Customers off also turns off Notes' Edit, which needs it: the caller asks first.
    expect(
      quickSetManyRemovals(objects, everything, [customers], 'none').map(
        (action) => action.id,
      ),
    ).toEqual(['notes.edit']);
    expect(quickSetManyRemovals(objects, everything, objects, 'none')).toEqual(
      [],
    );
    expect(
      applyQuickSetMany(objects, everything, objects, 'view').grants,
    ).toEqual({
      'customers.view': {},
      'notes.view': {},
    });
  });

  it('reads the checkbox of objects as all only once every configurable action is on', () => {
    const notes: PermissionObject = {
      id: 'notes',
      label: 'Notes',
      actions: [{ id: 'notes.view', label: 'View', view: true }],
    };
    expect(quickSelection([customers, notes], {})).toBe('none');
    // A sensitive Export left off makes Customers partly selected unless excludeRisky is set.
    expect(quickSelection([customers], { 'customers.view': {} })).toBe('some');
    expect(
      quickSelection([customers], { 'customers.view': {} }, [customers], {
        excludeRisky: true,
      }),
    ).toBe('all');
    expect(
      quickSelection([customers], {
        'customers.view': {},
        'customers.export': {},
      }),
    ).toBe('all');
    expect(quickSelection([customers, notes], { 'customers.view': {} })).toBe(
      'some',
    );
    expect(
      quickSelection([customers, notes], {
        'customers.view': {},
        'customers.export': {},
        'notes.view': {},
      }),
    ).toBe('all');
    // Roles' high-risk change left off makes Roles partly selected until turned on too.
    expect(quickSelection([roles], { 'roles.read': {} })).toBe('some');
    expect(
      quickSelection([roles], { 'roles.read': {}, 'roles.update': {} }),
    ).toBe('all');
    const risky: PermissionObject = {
      id: 'purge',
      label: 'Purge',
      actions: [
        { id: 'purge.run', label: 'Run', risk: 'high' },
        { id: 'purge.audit', label: 'Audit', risk: 'sensitive' },
      ],
    };
    expect(quickSelection([risky], { 'purge.run': {} })).toBe('some');
    expect(
      quickSelection([risky], { 'purge.run': {}, 'purge.audit': {} }),
    ).toBe('all');
    expect(
      quickSelection([roles, risky], {
        'roles.read': {},
        'roles.update': {},
        'purge.run': {},
        'purge.audit': {},
      }),
    ).toBe('all');
    // Managed actions (such as people-only ones in a key) are skipped: View alone is all of it.
    const users: PermissionObject = {
      id: 'users',
      label: 'Users',
      actions: [
        {
          id: 'users.view',
          label: 'View users',
          view: true,
          risk: 'sensitive',
        },
        { id: 'users.delete', label: 'Delete', risk: 'high', managed: true },
      ],
    };
    expect(quickSelection([users], { 'users.view': {} })).toBe('all');
  });

  it('turns a group on completely on the first click and off on the second, while respecting external high-risk requirements', () => {
    const purge: PermissionObject = {
      id: 'purge',
      label: 'Purge',
      actions: [{ id: 'purge.run', label: 'Run', risk: 'high' }],
    };
    const group = [roles, purge];
    expect(quickToggle(group, {})).toBe('all');
    const enabled = applyQuickSetMany(group, {}, group, quickToggle(group, {}));
    // True select-all enables every configurable action, including high-risk ones.
    expect(enabled.grants).toEqual({
      'roles.read': {},
      'roles.update': {},
      'purge.run': {},
    });
    expect(quickSelection(group, enabled.grants)).toBe('all');
    expect(quickToggle(group, enabled.grants)).toBe('none');
    // The second click takes back everything on.
    expect(
      applyQuickSetMany(
        group,
        enabled.grants,
        group,
        quickToggle(group, enabled.grants),
      ).grants,
    ).toEqual({});
    // A sensitive requirement is auto-enabled, while an external high-risk requirement still stays off until enabled.
    const users: PermissionObject = {
      id: 'users',
      label: 'Users',
      actions: [
        {
          id: 'users.view',
          label: 'View users',
          view: true,
          risk: 'sensitive',
        },
        { id: 'users.create', label: 'Create users' },
      ],
    };
    const invites: PermissionObject = {
      id: 'invites',
      label: 'Invites',
      actions: [
        { id: 'invites.send', label: 'Send', requires: ['roles.update'] },
      ],
    };
    const accounts = [users, invites];
    const allObjects = [roles, users, invites];
    const opened = applyQuickSetMany(allObjects, {}, accounts, 'all');
    expect(opened.grants).toEqual({ 'users.view': {}, 'users.create': {} });
    expect(opened.notices).toEqual([
      expect.objectContaining({
        kind: 'missing-requirement',
        blocked: ['Send'],
        ids: ['roles.update'],
      }),
    ]);
    expect(quickSelection(accounts, opened.grants, allObjects)).toBe('all');
    expect(quickToggle(accounts, opened.grants, allObjects)).toBe('none');
    const withRoleUpdate = { ...opened.grants, 'roles.update': {} };
    expect(quickSelection(accounts, withRoleUpdate, allObjects)).toBe('some');
    expect(quickToggle(accounts, withRoleUpdate, allObjects)).toBe('all');
    // A single-action high-risk group toggles on and then off cleanly.
    expect(quickToggle([purge], {})).toBe('all');
    expect(quickToggle([purge], { 'purge.run': {} })).toBe('none');
  });

  it('sets a settings page to none, view or manage, risky actions included in manage', () => {
    expect(settingsLevel(page, {})).toBe('none');
    const manage = setSettingsLevel(all, {}, page, 'manage').grants;
    expect(Object.keys(manage).sort()).toEqual(['roles.read', 'roles.update']);
    expect(settingsLevel(page, manage)).toBe('manage');
    const view = setSettingsLevel(all, manage, page, 'view').grants;
    expect(Object.keys(view)).toEqual(['roles.read']);
    expect(settingsLevel(page, view)).toBe('view');
    expect(setSettingsLevel(all, view, page, 'none').grants).toEqual({});
  });

  it('lists the pages, operations and scopes that changed, marking risky grants but not risky removals', () => {
    const changes = permissionChanges(
      {
        menus: ['reports'],
        grants: {
          'customers.view': { scopes: { records: 'own' } },
          'roles.update': {},
          'roles.read': {},
        },
      },
      {
        menus: ['crm'],
        grants: {
          'customers.view': { scopes: { records: 'all' } },
          'customers.export': {},
          'roles.read': {},
        },
      },
      [
        { id: 'crm', label: 'CRM' },
        { id: 'reports', label: 'Reports' },
      ],
      [customers],
      [page],
    );
    expect(changes).toEqual([
      { tab: 'menus', kind: 'added', label: 'CRM' },
      { tab: 'menus', kind: 'removed', label: 'Reports' },
      {
        tab: 'objects',
        kind: 'scope',
        label: 'View',
        owner: 'Customers',
        scopes: [{ before: 'Own', after: 'All' }],
      },
      {
        tab: 'objects',
        kind: 'added',
        label: 'Export',
        owner: 'Customers',
        risk: 'sensitive',
      },
      {
        tab: 'settings',
        kind: 'removed',
        label: 'Change roles',
        owner: 'Roles & permissions',
      },
    ]);
  });
});

describe('pages that would open empty', () => {
  // Mail: Mailboxes has no View action, so any of its actions counts; Team mailboxes has one.
  const mailboxes: PermissionObject = {
    id: 'mail.workspace',
    label: 'Mailboxes',
    actions: [
      { id: 'mailbox.use', label: 'Use mailbox' },
      { id: 'mailbox.send', label: 'Send mail', risk: 'sensitive' },
    ],
  };
  const team: PermissionObject = {
    id: 'mail.team',
    label: 'Team mailboxes',
    actions: [
      { id: 'team.view', label: 'View', view: true },
      { id: 'team.process', label: 'Process' },
    ],
  };
  const warned = (primary: readonly string[], ...on: readonly string[]) =>
    menuWarnings(
      [{ id: 'mail', label: 'Mail', uses: { primary } }],
      [mailboxes, team],
      { menus: ['mail'], grants: Object.fromEntries(on.map((id) => [id, {}])) },
    ).map((warning) => warning.action.id);

  it('warns about a page of several objects only while none can be viewed, its first object first', () => {
    const both = ['mail.workspace', 'mail.team'];
    expect(warned(both)).toEqual(['mailbox.use', 'team.view']);
    expect(warned(both, 'mailbox.use', 'mailbox.send')).toEqual([]);
    expect(warned(both, 'team.view')).toEqual([]);
    // Process alone does not show the team's mail.
    expect(warned(both, 'team.process')).toEqual(['mailbox.use', 'team.view']);
  });

  it('warns about a page of one object while that one cannot be viewed', () => {
    expect(warned(['mail.team'], 'mailbox.use')).toEqual(['team.view']);
    expect(warned(['mail.team'], 'team.view')).toEqual([]);
  });
});

describe('an action two places list', () => {
  it('is one change, where it is listed first, with its risk counted once', () => {
    const purge: PermissionObject = {
      id: 'archive',
      label: 'Archive',
      actions: [{ id: 'archive.purge', label: 'Purge', risk: 'high' }],
    };
    const shared = { ...page, objects: [purge, ...page.objects] };
    const after = {
      menus: [],
      grants: { 'archive.purge': {}, 'roles.read': {} },
    };
    const none = { menus: [], grants: {} };
    expect(
      permissionChanges(none, after, [], [purge], [shared, shared]),
    ).toEqual([
      {
        tab: 'objects',
        kind: 'added',
        label: 'Purge',
        owner: 'Archive',
        risk: 'high',
      },
      expect.objectContaining({ tab: 'settings', kind: 'added' }),
    ]);
    expect(
      permissionChanges(after, none, [], [purge], [shared, shared]),
    ).toHaveLength(2);
  });
});

describe('the risk of an action two declarations rate', () => {
  it('keeps the higher one', () => {
    expect(higherRisk('sensitive', 'high')).toBe('high');
    expect(higherRisk('high', undefined)).toBe('high');
    expect(higherRisk(undefined, 'sensitive')).toBe('sensitive');
    expect(higherRisk(null, undefined)).toBeUndefined();
  });
});
