import { expectTypeOf, it } from 'vitest';
import type { PermissionEditorLabels } from '../../../client/components/permission-editor.js';
import type { useRoleForm } from '../../../client/settings/role-form-content.js';

it('keeps the tab badges an ejected role form page may still read', () => {
  expectTypeOf<ReturnType<typeof useRoleForm>['tabBadges']>().toEqualTypeOf<
    Readonly<Record<string, number>>
  >();
});

it('accepts the labels an ejected page may still pass, without requiring them', () => {
  type Removed =
    | 'emptyPage'
    | 'attention'
    | 'objectEnabled'
    | 'objectOff'
    | 'viewColumn'
    | 'groupEnabled'
    | 'operationCount'
    | 'settingsGroupEnabled'
    | 'groupChecked'
    | 'tabChanges';
  expectTypeOf<Pick<PermissionEditorLabels, Removed>>().toEqualTypeOf<
    Partial<Pick<PermissionEditorLabels, Removed>>
  >();
  expectTypeOf<{
    emptyPage: (menu: string, object: string) => string;
    objectOff: string;
    groupChecked: (checked: number, total: number) => string;
  }>().toExtend<Pick<PermissionEditorLabels, Removed>>();
});
