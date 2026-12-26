/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createForm } from '@formily/core';
import { createSchemaField, FormProvider } from '@formily/react';
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import React from 'react';
import { SaveMode } from '../createSubmitActionSettings';

const button = vi.hoisted(() => ({
  componentProps: { saveMode: 'updateOrCreate', filterKeys: { checked: ['code'], halfChecked: [] } },
}));
vi.mock('@formily/react', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useField: () => button,
  useFieldSchema: () => ({}),
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (s) => s }) }));
vi.mock('../../../../application', () => ({ useSchemaToolbar: () => ({}) }));
vi.mock('../../../../application/schema-settings/SchemaSettings', () => ({ SchemaSettings: class {} }));
vi.mock('../../../../collection-manager', () => ({
  useCollection_deprecated: () => ({ name: 'orders' }),
  useCollectionManager_deprecated: () => ({
    getAllCollectionsInheritChain: () => [],
    getCollectionFields: () => [
      { type: 'string', interface: 'input', name: 'code' },
      { type: 'integer', interface: 'integer', name: 'priority' },
      { type: 'text', interface: 'url', name: 'website' },
      { type: 'belongsTo', interface: 'm2o', name: 'project' },
      { type: 'belongsToArray', interface: 'mbm', name: 'tags' },
      { type: 'string', interface: 'richText', name: 'notes' },
      { type: 'text', interface: 'textarea', name: 'description' },
      { type: 'json', interface: 'json', name: 'metadata' },
    ],
  }),
}));
vi.mock('../../../../schema-component', () => ({
  useDesignable: () => ({ dn: { emit: vi.fn(), refresh: vi.fn() } }),
  useCompile: () => (s) => s,
}));
vi.mock('../../../../schema-component/antd/action/Action.Designer', () => ({
  AfterSuccess: null,
  AssignedFieldValues: null,
  ButtonEditor: null,
  RefreshDataBlockRequest: null,
  RemoveButton: null,
  SecondConFirm: null,
  SkipValidation: null,
}));
vi.mock('../../../../schema-settings/SchemaSettings', () => ({ SchemaSettingsModalItem: () => null }));
vi.mock('../../../variable/variablesProvider/VariablePopupRecordProvider', () => ({
  useParentPopupRecord: () => null,
}));
vi.mock('../../../../data-source', () => ({ useDataBlockProps: () => ({}) }));
vi.mock('../../../../schema-settings', () => ({ SchemaSettingsLinkageRules: () => null }));

function renderSaveMode(checked: string[], mode = 'updateOrCreate') {
  button.componentProps = { saveMode: mode, filterKeys: { checked, halfChecked: [] } };
  const { result } = renderHook(() => SaveMode());
  const { scope, components, schema, onSubmit } = result.current.props;
  const form = createForm();
  const SchemaField = createSchemaField({
    components: { ...components, FormItem: React.Fragment, Radio: { Group: () => null } },
    scope: { ...scope, t: (s) => s },
  });
  const { container } = render(
    <FormProvider form={form}>
      <SchemaField schema={schema} />
    </FormProvider>,
  );
  return { form, onSubmit, container };
}

it('offers ordinary fields and saves the existing checked-key schema', async () => {
  const { form, onSubmit, container } = renderSaveMode(['code']);
  expect(form.values.filterKeys).toEqual(['code']);
  expect(screen.getByText('code')).toBeTruthy();
  expect(screen.getByText('priority')).toBeTruthy();
  expect(container.querySelectorAll('.ant-tree-checkbox')).toHaveLength(3);
  expect(container.querySelectorAll('.ant-tree-checkbox-checked')).toHaveLength(1);
  fireEvent.click(container.querySelectorAll('.ant-tree-checkbox')[1]);
  expect(form.values.filterKeys).toEqual(['code', 'priority']);
  await act(async () => {
    await form.submit(onSubmit);
  });
  expect(button.componentProps.filterKeys).toEqual({ checked: ['code', 'priority'], halfChecked: [] });
});

it('keeps a saved URL in a composite key when reopening Save mode', async () => {
  const { form, onSubmit, container } = renderSaveMode(['code', 'website'], 'firstOrCreate');
  expect(screen.getByText('website')).toBeTruthy();
  expect(container.querySelectorAll('.ant-tree-checkbox-checked')).toHaveLength(2);
  expect(form.values.filterKeys).toEqual(['code', 'website']);
  await act(async () => {
    await form.submit(onSubmit);
  });
  expect(button.componentProps.filterKeys).toEqual({ checked: ['code', 'website'], halfChecked: [] });
});

it('requires a fresh choice for a stale composite key instead of using a partial match', async () => {
  const { form, container } = renderSaveMode(['code', 'notes'], 'firstOrCreate');
  expect(form.values.filterKeys).toEqual([]);
  expect(form.query('filterKeys').get('description')).toContain('Select the matching fields again.');
  await act(async () => {
    await expect(form.validate()).rejects.toBeDefined();
  });
  fireEvent.click(container.querySelector('.ant-tree-checkbox'));
  await act(async () => {
    await form.validate();
  });
  expect(form.values.filterKeys).toEqual(['code']);
  fireEvent.click(container.querySelector('.ant-tree-checkbox'));
  await act(async () => {
    await expect(form.validate()).rejects.toBeDefined();
  });
});

it('does not require filter keys for ordinary inserts', async () => {
  const { form } = renderSaveMode([], 'create');
  await act(async () => {
    await form.validate();
  });
});
