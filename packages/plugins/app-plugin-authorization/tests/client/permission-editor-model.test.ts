import { describe, expect, it } from 'vitest';

import {
  higherRisk,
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
  it('turns on the defaults a page declares at their default scope, but never a risky one', () => {
    const change = enableDefaults(all, {}, [
      'customers.view',
      'customers.export',
    ]);
    expect(change.added).toEqual(['customers.view']);
    // No chosen scope: the action uses its slot's default.
    expect(change.grants).toEqual({ 'customers.view': {} });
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
    // All leaves risky operations off, so a sensitive Export does not stop the object reading as All.
    const everything = applyQuickSetMany(objects, {}, objects, 'all').grants;
    expect(Object.keys(everything).sort()).toEqual([
      'customers.view',
      'notes.edit',
      'notes.view',
    ]);
    expect(quickSetLevel(customers, everything)).toBe('view');
    expect(quickSetLevel(notes, everything)).toBe('all');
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

  it('reads the checkbox of objects as all while every action but risky ones is on', () => {
    const notes: PermissionObject = {
      id: 'notes',
      label: 'Notes',
      actions: [{ id: 'notes.view', label: 'View', view: true }],
    };
    expect(quickSelection([customers, notes], {})).toBe('none');
    // A sensitive Export left off does not keep Customers from reading as all.
    expect(quickSelection([customers], { 'customers.view': {} })).toBe('all');
    expect(quickSelection([customers, notes], { 'customers.view': {} })).toBe(
      'some',
    );
    expect(
      quickSelection([customers, notes], {
        'customers.view': {},
        'notes.view': {},
      }),
    ).toBe('all');
    // Roles' high-risk change is left off, so its read alone is all.
    expect(quickSelection([roles], { 'roles.read': {} })).toBe('all');
    // An object with nothing Enable all turns on reads as all once every action that can be set is on, alone or in a
    // group, as a read-only administrator holding everything sees it.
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
    // A key's Users shows a sensitive View and actions only a person may take: View alone is all of it.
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

  it('turns a group off on the second click once Enable all has nothing left to turn on', () => {
    const purge: PermissionObject = {
      id: 'purge',
      label: 'Purge',
      actions: [{ id: 'purge.run', label: 'Run', risk: 'high' }],
    };
    const group = [roles, purge];
    expect(quickToggle(group, {})).toBe('all');
    const enabled = applyQuickSetMany(group, {}, group, quickToggle(group, {}));
    // High-risk actions still need their own confirmation: Enable all leaves them off.
    expect(enabled.grants).toEqual({ 'roles.read': {} });
    expect(quickSelection(group, enabled.grants)).toBe('all');
    expect(quickToggle(group, enabled.grants)).toBe('none');
    // The second click takes back everything on, a high-risk action turned on by hand included.
    const withRisky = { ...enabled.grants, 'purge.run': {} };
    expect(
      applyQuickSetMany(group, withRisky, group, quickToggle(group, withRisky))
        .grants,
    ).toEqual({});
    // An ordinary action that needs a sensitive one still off stays off under Enable all, so it never keeps the group
    // from reading as all, until that requirement is turned on by hand.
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
    const accounts = [roles, users];
    const opened = applyQuickSetMany(accounts, {}, accounts, 'all').grants;
    expect(opened).toEqual({ 'roles.read': {} });
    expect(quickSelection(accounts, opened)).toBe('all');
    expect(quickToggle(accounts, opened)).toBe('none');
    const viewing = { ...opened, 'users.view': {} };
    expect(quickSelection(accounts, viewing)).toBe('some');
    expect(quickToggle(accounts, viewing)).toBe('all');
    // A requirement in another object is found among every object passed.
    const creating: PermissionObject = {
      id: 'invites',
      label: 'Invites',
      actions: [
        { id: 'invites.send', label: 'Send', requires: ['users.view'] },
      ],
    };
    expect(
      quickSelection([roles, creating], opened, [...accounts, creating]),
    ).toBe('all');
    // A group of high-risk actions only has nothing for Enable all, so a click clears what is on.
    expect(quickToggle([purge], { 'purge.run': {} })).toBe('none');
    // With nothing on, a click still runs Enable all, which says what has to be turned on first.
    expect(quickToggle([users], {})).toBe('all');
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
