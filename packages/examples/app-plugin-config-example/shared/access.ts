import {
  actionAccess,
  pageAccess,
  type AccessCheck,
  type ResourceDefinition,
} from '@nocobase/authorization/core';

export const EXAMPLE_PACKAGE = '@nocobase/app-plugin-config-example';
export const EXAMPLE_RESOURCE_ID = 'example.settings';
export const EXAMPLE_SETTINGS_PAGE_ID = 'settings.example';

export type ExampleAction = 'read' | 'manage';

export function exampleAccess(action: ExampleAction): AccessCheck<'resource'> {
  return actionAccess(EXAMPLE_RESOURCE_ID, action);
}

export const exampleSettingsPageAccess: AccessCheck<'page'> = pageAccess(
  EXAMPLE_SETTINGS_PAGE_ID,
);

export const EXAMPLE_RESOURCES: readonly ResourceDefinition[] = [
  {
    id: EXAMPLE_RESOURCE_ID,
    surface: 'settings',
    usedOn: [EXAMPLE_SETTINGS_PAGE_ID],
    title: { key: 'access.resourceTitle', ns: EXAMPLE_PACKAGE },
    description: { key: 'access.resourceDescription', ns: EXAMPLE_PACKAGE },
    actions: {
      read: { title: { key: 'access.actions.read', ns: EXAMPLE_PACKAGE } },
      manage: {
        title: { key: 'access.actions.manage', ns: EXAMPLE_PACKAGE },
        risk: 'sensitive',
      },
    },
  },
];
