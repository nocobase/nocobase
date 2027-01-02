/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Collection } from '@nocobase/database';
import {
  DISPLAY_COMPONENTS,
  KEY_FIELD,
  MODELS,
  PUBLIC_COLLECTION,
  PUBLIC_SETTINGS,
  TITLE_FIELD,
} from '../common/constants';
import { componentsOf, nestedComponents, TREE_COMPONENTS } from '../common/fields';
import type {
  AdminField,
  FormDefinition,
  FormField,
  Issue,
  IssueCode,
  ModelNode,
  PublicCollection,
  Snapshot,
} from '../common/types';
import { DefinitionError, type Input, isObject, list, normalizeField } from './definition';
import { describeFields } from './field-policy';

export type Compiled = Snapshot & { issues: Issue[] };

const PUBLIC_SOURCE = 'main';
const TRANSLATION = /\{\{\s*t\(\s*(["'`]).*?\1\s*(?:,\s*\{[^{}]*\}\s*)?\)\s*\}\}/g;
const VARIABLE = /\{\{(.*?)\}\}/g;
const FORM_VALUE = /^\s*ctx\.formValues\.([\w-]+)\s*$/;
const LINKAGE_ACTIONS = ['linkageSetFieldProps', 'linkageAssignField', 'setFieldsDefaultValue'];
const COMPONENT_PROPS = [
  'accept',
  'addonAfter',
  'addonBefore',
  'autoSize',
  'dateFormat',
  'format',
  'gmt',
  'max',
  'maxLength',
  'min',
  'picker',
  'placeholder',
  'precision',
  'prefix',
  'showTime',
  'step',
  'stringMode',
  'suffix',
  'timeFormat',
  'utc',
];

/** Settings that visitors get as they are. Everything else is left out, and listed as an issue when it matters. */
const ITEM_STEPS = ['showLabel', 'label', 'tooltip', 'description', 'required', 'validation', 'pattern'];
const COLUMN_STEPS = ['title', 'tooltip', 'width', 'required', 'validation', 'pattern', 'fixed'];
/** The settings of a sub-table and the ones of its columns share this key. */
const TABLE_SETTINGS = 'subTableColumnSettings';
const FIELD_STEPS: Record<string, string[]> = {
  datetimeSettings: ['dateFormat'],
  timeSettings: ['dateFormat'],
  scanInputSettings: ['enableScan', 'disableManualInput'],
};
/** Settings that are read by this compiler, or that only repeat what a field is. They need no warning. */
const KNOWN_STEPS: Record<string, string[] | true> = {
  fieldSettings: true,
  resourceSettings: true,
  gridSettings: true,
  fieldBinding: true,
  formSettings: true,
  refreshSettings: true,
  [PUBLIC_SETTINGS]: true,
  editItemSettings: [...ITEM_STEPS, 'model', 'titleField', 'initialValue'],
  selectSettings: ['fieldNames', 'dataScope', 'sortingRule', 'allowMultiple', 'quickCreate'],
  [TABLE_SETTINGS]: [
    ...COLUMN_STEPS,
    'subModel',
    'model',
    'fieldNames',
    'initialValue',
    'enableIndexColumn',
    'pageSize',
    'allowAddNew',
    'allowDisassociation',
    'allowSelectExistingRecord',
  ],
  uploadSettings: ['quickUpload', 'allowMultiple', 'showFileName', 'allowSelectExistingRecord'],
  buttonSettings: ['general'],
  submitSettings: ['confirm', 'saveResource', 'submit'],
  formTriggerWorkflowsActionSettings: true,
  cardSettings: ['titleDescription', 'linkageRules', 'blockHeight'],
  formModelSettings: ['layout', 'assignRules'],
  eventSettings: ['linkageRules'],
  markdownBlockSettings: ['editMarkdown'],
  // Older drafts may contain a click target. Neither the switch nor the popup is published.
  displayFieldSettings: ['clickToOpen'],
  popupSettings: ['openView'],
  markdownItemSetting: ['title'],
  ...FIELD_STEPS,
};

const childOf = (node: ModelNode | undefined, key: string) => {
  const child = node?.subModels?.[key];
  return Array.isArray(child) ? child[0] : child;
};
const childrenOf = (node: ModelNode | undefined, key: string) => {
  const children = node?.subModels?.[key];
  return Array.isArray(children) ? children : children ? [children] : [];
};
const step = (node: ModelNode | undefined, flow: string, name: string): Input => {
  const params = node?.stepParams?.[flow]?.[name];
  return isObject(params) ? params : {};
};
const isBlank = (value: unknown): boolean =>
  value === undefined ||
  value === null ||
  value === '' ||
  value === false ||
  (typeof value === 'object' && Object.values(value).every(isBlank));
const compact = <T extends object>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined)) as T;

/** Where a list of items is: on the form itself, or inside a sub-form or a sub-table. */
type Level = { prefix: string; use: string; available: Map<string, AdminField>; collection: Collection };

const byName = (fields: AdminField[]) => new Map(fields.map((field) => [field.name, field]));
const pathOf = (node: ModelNode) => String(step(node, 'fieldSettings', 'init').fieldPath);
/** The items of a sub-form, or the columns of a sub-table. */
const nestedItemsOf = (component: ModelNode | undefined) =>
  component?.use === MODELS.subTable
    ? childrenOf(component, 'columns')
    : childrenOf(childOf(component, 'grid'), 'items');

/**
 * Turns the models an administrator configured into two things: the definition that the server enforces, and the view
 * that visitors render. The view is built from an allow-list, so a setting that is not known here never gets out.
 */
class Compiler {
  private readonly issues: Issue[] = [];
  private readonly available: Map<string, AdminField>;
  /** Uids of the form items, including the ones in sub-forms and sub-tables, and the fields they stand for. */
  private readonly names = new Map<string, string>();
  private readonly conditional = new Set<string>();
  /** Uids of the items that a linkage rule can enable, so that visitors may fill them in although they are disabled. */
  private readonly enabled = new Set<string>();
  /** Fields that get a value from a linkage rule. */
  private readonly assigned = new Set<string>();
  private readonly readOnly = new Set<string>();

  constructor(
    private readonly design: ModelNode | null,
    private readonly collection: Collection,
    private readonly dataSource: string,
  ) {
    this.available = byName(describeFields(collection, dataSource));
  }

  private report(code: IssueCode, detail: Omit<Issue, 'level' | 'code'> = {}, level: Issue['level'] = 'error') {
    if (
      !this.issues.some(
        (issue) => issue.code === code && issue.field === detail.field && issue.detail === detail.detail,
      )
    ) {
      this.issues.push(compact({ level, code, ...detail }));
    }
  }

  /** Text for visitors. Translations are allowed, anything else between braces would be evaluated. */
  private text(value: unknown, field?: string) {
    if (typeof value !== 'string') {
      return undefined;
    }
    if (/\{\{|\{%/.test(value.replace(TRANSLATION, ''))) {
      this.report('VARIABLE', { field });
      return undefined;
    }
    return value;
  }

  /** Copies plain settings. Code is reported, and so is every variable that is not a value of a published field. */
  private plain(value: unknown, field?: string): unknown {
    if (typeof value === 'string') {
      const rest = value.replace(TRANSLATION, '');
      const variables = [...rest.matchAll(VARIABLE)].map((match) => FORM_VALUE.exec(match[1])?.[1]);
      if (/\{%/.test(rest) || variables.some((name) => !name || !this.isOnForm(name))) {
        this.report('VARIABLE', { field, detail: value.slice(0, 100) });
        return undefined;
      }
      return value;
    }
    if (Array.isArray(value)) {
      return value.map((item) => this.plain(item, field));
    }
    if (isObject(value)) {
      if (typeof value.code === 'string') {
        this.report('CODE', { field });
        return undefined;
      }
      return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, this.plain(item, field)]));
    }
    return value;
  }

  /** Reports settings that have no effect for visitors, so that nobody relies on them. */
  private check(node: ModelNode, field?: string) {
    const { flowRegistry } = node as ModelNode & { flowRegistry?: object };
    if (!isBlank(flowRegistry)) {
      this.report('CODE', { field });
    }
    for (const [flow, steps] of Object.entries(node.stepParams ?? {})) {
      const known = KNOWN_STEPS[flow];
      for (const [name, params] of Object.entries(steps ?? {})) {
        if (known !== true && !known?.includes(name) && !isBlank(params)) {
          this.report('IGNORED', { field, detail: `${flow}.${name}` }, 'warning');
        }
      }
    }
  }

  private pick(node: ModelNode, flow: string, steps: string[], field?: string) {
    const params = steps
      .filter((name) => node.stepParams?.[flow]?.[name] !== undefined)
      .map((name) => [name, this.plain(node.stepParams?.[flow][name], field)]);
    return params.length ? { [flow]: Object.fromEntries(params) } : {};
  }

  compile(): Compiled {
    const form = childOf(this.design ?? undefined, 'form');
    const init = step(form, 'resourceSettings', 'init');
    const isExpected = init.dataSourceKey === this.dataSource && init.collectionName === this.collection.name;
    if (form?.use !== MODELS.form || !isExpected) {
      this.report('NO_FORM');
    }
    const grid = childOf(form, 'grid');
    const items = childrenOf(grid, 'items');
    for (const item of items.filter(({ use }) => use === MODELS.item)) {
      this.names.set(item.uid, pathOf(item));
      nestedItemsOf(childOf(item, 'field')).forEach((inner) => this.names.set(inner.uid, pathOf(inner)));
    }

    const rules = this.linkageRules(step(grid, 'eventSettings', 'linkageRules'), (action) => this.isSupported(action));
    const blockRules = this.linkageRules(step(form, 'cardSettings', 'linkageRules'), (action) =>
      this.isBlockAction(action),
    );
    const { available, collection } = this;
    const { fields, nodes } = this.items(items, { prefix: '', use: MODELS.item, available, collection });
    if (!fields.length) {
      this.report('NO_FIELDS');
    }
    const submit = childrenOf(form, 'actions').find(({ use }) => use === MODELS.submit);
    if (!submit) {
      this.report('NO_SUBMIT');
    }
    const extra = childrenOf(form, 'actions').filter((action) => action !== submit);
    extra.forEach((action) => this.report('ITEM', { detail: action.use }));

    const card = step(form, 'cardSettings', 'titleDescription');
    const title = this.text(card.title)?.trim() ?? '';
    const description = this.text(card.description)?.trim() ?? '';
    if (form) {
      this.check(form);
    }
    if (grid) {
      this.check(grid);
    }
    const success = childOf(this.design ?? undefined, 'success');
    const content = this.text(step(success, 'markdownBlockSettings', 'editMarkdown').content) ?? '';
    if (success) {
      this.check(success);
    }

    const definition: FormDefinition = {
      title,
      description,
      fields,
      workflows: submit ? this.workflows(submit) : [],
    };
    return {
      definition,
      view: {
        form: {
          uid: form?.uid ?? '',
          use: MODELS.form,
          stepParams: {
            resourceSettings: { init: { dataSourceKey: PUBLIC_SOURCE, collectionName: PUBLIC_COLLECTION } },
            cardSettings: {
              titleDescription: { title, description },
              linkageRules: { value: blockRules },
              ...(form ? this.pick(form, 'cardSettings', ['blockHeight']).cardSettings : {}),
            },
          },
          subModels: {
            grid: {
              uid: grid?.uid ?? '',
              use: MODELS.grid,
              stepParams: {
                ...(grid ? this.pick(grid, 'gridSettings', ['grid']) : {}),
                formModelSettings: {
                  ...(grid ? this.pick(grid, 'formModelSettings', ['layout']).formModelSettings : {}),
                  assignRules: { value: this.assignRules(grid) },
                },
                eventSettings: { linkageRules: { value: rules } },
              },
              subModels: { items: nodes },
            },
            actions: submit ? [this.submit(submit)] : [],
          },
        },
        success: {
          uid: success?.uid ?? '',
          use: MODELS.success,
          stepParams: { markdownBlockSettings: { editMarkdown: { content } } },
        },
        collections: publicCollections(fields, this.collection),
      },
      issues: this.issues,
    };
  }

  private submit(node: ModelNode): ModelNode {
    this.check(node);
    return {
      uid: node.uid,
      use: MODELS.submit,
      stepParams: {
        ...this.pick(node, 'buttonSettings', ['general']),
        ...this.pick(node, 'submitSettings', ['confirm']),
      },
    };
  }

  private workflows(node: ModelNode) {
    const { group } = step(node, 'formTriggerWorkflowsActionSettings', 'setTriggerWorkflows');
    const keys = list(group).map((item) => (isObject(item) ? item.workflowKey : undefined));
    return [...new Set(keys.filter((key): key is string => typeof key === 'string' && key !== ''))];
  }

  private activeAssignRules(grid: ModelNode | undefined) {
    return list(step(grid, 'formModelSettings', 'assignRules').value)
      .filter(isObject)
      .filter((rule) => rule.enable !== false && !isBlank(rule.targetPath));
  }

  /** Default values for published fields. Records and files cannot be preset. */
  private assignRules(grid: ModelNode | undefined) {
    return this.activeAssignRules(grid)
      .filter((rule) => this.canAssign(rule.targetPath, rule.mode !== 'default'))
      .map((rule) => this.plain(rule));
  }

  /** The value of a read-only field. One that is worked out in the browser could be sent by anyone. */
  private fixedValue(path: string) {
    const rules = this.activeAssignRules(childOf(childOf(this.design ?? undefined, 'form'), 'grid')).filter(
      ({ targetPath }) => targetPath === path,
    );
    if (!rules.length && !this.assigned.has(path)) {
      return undefined;
    }
    const [{ value, condition }] = rules.length ? rules : [{} as Input];
    const isConditional = isObject(condition) && list(condition.items).length > 0;
    const isConstant = !isObject(value) && !/\{\{|\{%/.test(JSON.stringify(value ?? null));
    if (rules.length !== 1 || this.assigned.has(path) || isConditional || !isConstant) {
      throw new DefinitionError('READ_ONLY', path);
    }
    return value;
  }

  private isOnForm(name: string) {
    return [...this.names.values()].includes(name);
  }

  private canAssign(target: unknown, isFixed: boolean) {
    const kind = this.available.get(String(target))?.kind;
    if (!this.isOnForm(String(target)) || !kind || ['relation', 'nested', 'file'].includes(kind)) {
      this.report('LINKAGE', { detail: String(target) });
      return false;
    }
    if (isFixed && !this.readOnly.has(String(target))) {
      // The browser fills it in, so to the server it is just another value that a visitor sends.
      this.report('FIXED_VALUE', { field: String(target) }, 'warning');
    }
    return true;
  }

  private linkageRules({ value }: Input, isSupported: (action: Input) => boolean) {
    return list(value)
      .filter(isObject)
      .filter((rule) => rule.enable !== false)
      .map((rule) => ({
        ...(this.plain({ ...rule, actions: [] }) as Input),
        actions: list(rule.actions)
          .filter(isObject)
          .filter(isSupported)
          .map((action) => this.plain(action)),
      }));
  }

  /** Hiding the form is only a matter of display, like for its fields. */
  private isBlockAction({ name }: Input) {
    if (name !== 'linkageSetBlockProps') {
      this.report(
        name === 'linkageRunjs' ? 'CODE' : 'LINKAGE',
        name === 'linkageRunjs' ? {} : { detail: String(name) },
      );
      return false;
    }
    return true;
  }

  private isSupported(action: Input) {
    const params = isObject(action.params) ? action.params : {};
    if (action.name === 'linkageRunjs') {
      this.report('CODE');
      return false;
    }
    if (!LINKAGE_ACTIONS.includes(String(action.name))) {
      this.report('LINKAGE', { detail: String(action.name) });
      return false;
    }
    if (action.name !== 'linkageSetFieldProps') {
      return list(params.value)
        .filter(isObject)
        .every((item) => {
          const target = item.targetPath ?? this.names.get(String(item.field));
          this.assigned.add(String(target));
          return this.canAssign(target, action.name === 'linkageAssignField');
        });
    }
    const { state, fields } = isObject(params.value) ? params.value : ({} as Input);
    if (state === 'limitOptions') {
      // Only the browser would enforce it. The options of a field are limited in its own settings instead.
      this.report('LINKAGE', { detail: 'limitOptions' });
      return false;
    }
    if (state === 'hidden' || state === 'hiddenReservedValue' || state === 'notRequired') {
      list(fields).forEach((uid) => this.conditional.add(String(uid)));
    }
    if (state === 'enabled') {
      list(fields).forEach((uid) => this.enabled.add(String(uid)));
    }
    return true;
  }

  private items(items: ModelNode[], level: Level) {
    const fields: FormField[] = [];
    const nodes = items.map((item) => this.item(item, fields, level)).filter((item): item is ModelNode => !!item);
    for (const { name, kind, required } of level.available.values()) {
      const field = `${level.prefix}${name}`;
      if (fields.length && kind && required && !this.isOnForm(field)) {
        this.report('FIELD_MISSING', { field }, 'warning');
      }
    }
    return { fields, nodes };
  }

  private item(node: ModelNode, fields: FormField[], level: Level): ModelNode | null {
    if (node.use === 'DividerItemModel') {
      this.check(node);
      return { uid: node.uid, use: node.use, stepParams: this.pick(node, 'markdownItemSetting', ['title']) };
    }
    if (node.use === 'MarkdownItemModel') {
      this.check(node);
      const content = this.text(step(node, 'markdownBlockSettings', 'editMarkdown').content) ?? '';
      return { uid: node.uid, use: node.use, stepParams: { markdownBlockSettings: { editMarkdown: { content } } } };
    }
    if (node.use !== level.use) {
      this.report(/JS/.test(node.use) ? 'CODE' : 'ITEM', { detail: node.use });
      return null;
    }
    const path = String(this.names.get(node.uid));
    // A path that does not belong here finds no field, whatever it looks like.
    const name = path.startsWith(level.prefix) ? path.slice(level.prefix.length) : path;
    try {
      const inner = this.nested(node, path, level.available.get(name), level.collection);
      if (inner?.isBroken) {
        return null;
      }
      const field = this.field(node, name, level, inner?.fields);
      if (fields.some((item) => item.name === name)) {
        throw new DefinitionError('FIELD_REPEATED', name);
      }
      fields.push(field);
      return this.fieldItem(node, field, path, inner?.nodes);
    } catch (error) {
      if (!(error instanceof DefinitionError)) {
        throw error;
      }
      this.report(error.issue, { field: path, detail: error.detail });
      return null;
    }
  }

  /** Compiles what is inside a sub-form or a sub-table. The available fields end there, so there is only one level. */
  private nested(node: ModelNode, path: string, source: AdminField | undefined, collection: Collection) {
    const component = childOf(node, 'field');
    if (!source?.nested || !component || !nestedComponents(source.nested).includes(component.use)) {
      return undefined;
    }
    const children = nestedItemsOf(component);
    const { fields, nodes } = this.items(children, {
      prefix: `${path}.`,
      use: component.use === MODELS.subTable ? MODELS.column : MODELS.item,
      available: byName(source.nested.fields),
      collection: collection.db.getCollection(source.nested.target),
    });
    // Its own problems have been reported by now.
    return { fields, nodes, isBroken: children.length > 0 && !fields.length };
  }

  private field(node: ModelNode, name: string, level: Level, inner: FormField[] | undefined): FormField {
    const component = childOf(node, 'field');
    const source = level.available.get(name);
    const settings = node.use === MODELS.column ? TABLE_SETTINGS : 'editItemSettings';
    const { pattern } = step(node, settings, 'pattern');
    const path = `${level.prefix}${name}`;
    const readOnly = pattern === 'readPretty' || (pattern === 'disabled' && !this.enabled.has(node.uid));
    if (readOnly) {
      this.readOnly.add(path);
      if (source?.relation || source?.nested || source?.file) {
        throw new DefinitionError('READ_ONLY', name);
      }
    }
    const components = pattern === 'readPretty' ? DISPLAY_COMPONENTS : source ? componentsOf(source) : [];
    if (source?.kind && !components.includes(String(component?.use))) {
      throw new DefinitionError('COMPONENT', name, component?.use);
    }
    const { quickCreate } = step(component, 'selectSettings', 'quickCreate');
    if (quickCreate && quickCreate !== 'none') {
      throw new DefinitionError('QUICK_CREATE', name);
    }
    const target = level.collection.db.getCollection(source?.relation?.target ?? '');
    const sort = list(step(component, 'selectSettings', 'sortingRule').sort).filter(isObject);
    return normalizeField(
      {
        name,
        label: this.text(step(node, settings, 'label').label ?? step(node, settings, 'title').title, path),
        readOnly,
        value: readOnly ? this.fixedValue(path) : undefined,
        required: step(node, settings, 'required').required,
        rules: step(node, settings, 'validation').validation,
        conditional: this.conditional.has(node.uid),
        options: step(node, PUBLIC_SETTINGS, 'options').options,
        nested: inner && { fields: inner, maxRows: step(node, PUBLIC_SETTINGS, 'rows').maxRows },
        file: {
          ...step(node, PUBLIC_SETTINGS, 'files'),
          ...(step(component, 'uploadSettings', 'allowMultiple').multiple === false ? { maxCount: 1 } : {}),
        },
        relation: {
          // The same fallbacks as in the select component, so that what is published is what the designer shows.
          titleField:
            step(component, 'selectSettings', 'fieldNames').label ||
            target?.options.titleField ||
            target?.filterTargetKey,
          limit: step(component, 'selectSettings', 'allowMultiple').allowMultiple === false ? 1 : undefined,
          scope: step(component, 'selectSettings', 'dataScope').filter,
          tree: TREE_COMPONENTS.includes(String(component?.use)),
          sort: sort.map((item) => `${item.direction === 'desc' ? '-' : ''}${item.field}`),
        },
      },
      source,
      level.collection,
    );
  }

  private fieldItem(node: ModelNode, field: FormField, path: string, inner: ModelNode[] | undefined): ModelNode {
    const component = childOf(node, 'field') as ModelNode;
    const init = { dataSourceKey: PUBLIC_SOURCE, collectionName: PUBLIC_COLLECTION, fieldPath: path };
    const isColumn = node.use === MODELS.column;
    this.check(node, path);
    this.check(component, path);
    const settings: ModelNode['stepParams'] = Object.assign(
      {},
      ...Object.entries(FIELD_STEPS).map(([flow, steps]) => this.pick(component, flow, steps, path)),
    );
    if (field.relation) {
      settings.selectSettings = {
        fieldNames: { label: TITLE_FIELD },
        allowMultiple: { allowMultiple: field.relation.limit > 1 },
        quickCreate: { quickCreate: 'none' },
      };
    }
    if (field.file) {
      const { showFileName } = step(component, 'uploadSettings', 'showFileName');
      settings.uploadSettings = {
        quickUpload: { quickUpload: true },
        allowMultiple: { multiple: field.file.maxCount > 1 },
        showFileName: { showFileName: showFileName === true },
        allowSelectExistingRecord: { allowSelectExistingRecord: false },
      };
    }
    if (component.use === MODELS.subTable) {
      Object.assign(settings, this.pick(component, TABLE_SETTINGS, ['enableIndexColumn'], path));
    }
    return {
      uid: node.uid,
      use: node.use,
      stepParams: {
        fieldSettings: { init },
        ...(isColumn
          ? this.pick(node, TABLE_SETTINGS, COLUMN_STEPS, path)
          : this.pick(node, 'editItemSettings', ITEM_STEPS, path)),
        ...(field.nested?.multiple ? { [PUBLIC_SETTINGS]: { rows: { maxRows: field.nested.maxRows } } } : {}),
      },
      subModels: {
        field: {
          uid: component.uid,
          use: component.use,
          props: propsOf(field, component.use),
          stepParams: settings,
          ...(field.nested && inner ? { subModels: this.nestedModels(component, inner, path) } : {}),
        },
      },
    };
  }

  private nestedModels(component: ModelNode, inner: ModelNode[], path: string): ModelNode['subModels'] {
    if (component.use === MODELS.subTable) {
      return { columns: inner };
    }
    const grid = childOf(component, 'grid');
    if (grid) {
      this.check(grid, path);
    }
    return {
      grid: {
        uid: grid?.uid ?? '',
        use: MODELS.grid,
        stepParams: grid ? this.pick(grid, 'gridSettings', ['grid'], path) : {},
        subModels: { items: inner },
      },
    };
  }
}

/** The properties a component gets when it is added to a form. */
function propsOf(field: FormField, component: string) {
  if (component === 'TextareaFieldModel') {
    return { autoSize: { minRows: 3, maxRows: 10 } };
  }
  if (component === 'SelectFieldModel') {
    return { allowClear: true, ...(field.kind === 'multiSelect' ? { mode: 'multiple' } : {}) };
  }
  return {};
}

/**
 * Stand-ins for the real collections. They have the published fields only, relations lead to a list of titles, and
 * the records of a sub-form or a sub-table have a collection of their own.
 */
function publicCollections(
  fields: FormField[],
  collection: Collection,
  name: string = PUBLIC_COLLECTION,
  prefix = '',
): PublicCollection[] {
  const extra: PublicCollection[] = [];
  const own = fields.map((field) => {
    const { type, interface: ui, uiSchema = {}, validation } = collection.getField(field.name).options;
    const base = { name: field.name, uiSchema: { title: field.label } };
    if (field.nested) {
      const target = `${prefix}${field.name}__records`;
      const real = collection.db.getCollection(field.nested.target);
      extra.push(...publicCollections(field.nested.fields, real, target, `${prefix}${field.name}/`));
      return { ...base, type, interface: ui, target, targetKey: 'id' };
    }
    if (field.relation) {
      // A slash cannot be part of a field name, so the path can be read back from it.
      const target = `${prefix}${field.name}__options`;
      extra.push({
        name: target,
        filterTargetKey: KEY_FIELD,
        titleField: TITLE_FIELD,
        ...(field.relation.tree ? { template: 'tree' } : {}),
        fields: [KEY_FIELD, TITLE_FIELD].map((key) => ({ name: key, type: 'string', interface: 'input' })),
      });
      return { ...base, type, interface: ui, target, targetKey: KEY_FIELD };
    }
    if (field.file) {
      const target = `${field.name}__files`;
      extra.push({ name: target, filterTargetKey: 'id', template: 'file', fields: [] });
      const accept = field.file.types.map((item) => `.${item}`).join(',');
      return {
        ...base,
        type,
        interface: ui,
        target,
        uiSchema: { ...base.uiSchema, 'x-component-props': { accept, multiple: field.file.maxCount > 1 } },
      };
    }
    const props = isObject(uiSchema['x-component-props']) ? uiSchema['x-component-props'] : {};
    return {
      ...base,
      type,
      interface: ui,
      ...(isObject(validation) && list(validation.rules).length ? { validation } : {}),
      uiSchema: {
        ...base.uiSchema,
        'x-component-props': Object.fromEntries(
          Object.entries(props).filter(([key, value]) => COMPONENT_PROPS.includes(key) && !/\{\{/.test(String(value))),
        ),
        ...(field.options ? { enum: field.options } : {}),
      },
    };
  });
  return [{ name, filterTargetKey: 'id', fields: own }, ...extra];
}

export function compile(design: ModelNode | null, collection: Collection, dataSource: string): Compiled {
  return new Compiler(design, collection, dataSource).compile();
}
