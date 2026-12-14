import { expectTypeOf, it } from 'vitest';
import type { PermissionEditorLabels } from '../../../client/components/permission-editor.js';
import type { useRoleForm } from '../../../client/settings/role-form-content.js';
import type settings from '../../../client/locales/settings-en-US.js';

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

it('keeps the creation fields an ejected role form page may still read', () => {
  type Model = ReturnType<typeof useRoleForm>;
  expectTypeOf<
    Pick<Model, 'creating' | 'nameInvalid' | 'keyInvalid' | 'keyConflict'>
  >().toEqualTypeOf<{
    creating: boolean;
    nameInvalid: boolean;
    keyInvalid: boolean;
    keyConflict: boolean;
  }>();
  expectTypeOf<Parameters<Model['save']>>().toEqualTypeOf<
    [form?: HTMLFormElement]
  >();
});

it('keeps the texts an ejected role form page may still translate', () => {
  // zh-CN and the other locales are typed against these keys.
  expectTypeOf<
    Pick<typeof settings, 'required' | 'roleSections' | 'sectionPermissions'>
  >().toEqualTypeOf<{
    required: string;
    roleSections: string;
    sectionPermissions: string;
  }>();
});
