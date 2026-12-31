/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { FieldKind } from './types';

export const NAMESPACE = 'public-forms-v2';
export const ROUTE_NAME = NAMESPACE;
export const FORM_LIST_PAGE_SIZE = 50;
export const FORM_LIST_PAGE_SIZES = [5, 10, 20, FORM_LIST_PAGE_SIZE, 100, 200];
export const FORM_LIST_MAX_PAGE_SIZE = Math.max(...FORM_LIST_PAGE_SIZES);
/** This plugin has all its texts in these languages, so visitors get them even if the system does not use them. */
export const LANGUAGES = ['zh-CN', 'en-US'];
export const SUCCESS_TEXT = 'Submitted successfully. Thank you!';
/** What a new form contains, depending on the language of the administrator. Until it is edited, it is translated. */
export const SUCCESS_TEXTS = [SUCCESS_TEXT, '提交成功，感谢您的填写！'];
export const SESSION_HEADER = 'X-Public-Forms-V2-Session';
/** Extensions an administrator can allow. The server checks the file content against the same list. */
export const FILE_TYPES = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'pdf', 'docx', 'xlsx', 'pptx', 'zip', 'txt', 'csv'];
export const DEFAULT_FILE_TYPES = ['jpg', 'jpeg', 'png'];
/** The page size that the select component of NocoBase asks for. */
export const OPTIONS_LIMIT = 40;
export const MAX_RELATION_VALUES = 50;
/** A tree is sent as a whole. Of larger ones visitors get a part, and the rest when they search. */
export const MAX_TREE_OPTIONS = 2000;
export const DEFAULT_ROWS = 20;
export const MAX_ROWS = 100;
export const MAX_FILE_COUNT = 20;
export const MAX_FILE_SIZE_MB = 100;

/** Names of the flow models of this plugin. They are stored in the database. */
export const MODELS = {
  design: 'PublicFormV2DesignModel',
  form: 'PublicFormV2BlockModel',
  grid: 'PublicFormV2GridModel',
  item: 'PublicFormV2ItemModel',
  other: 'PublicFormV2OtherItemModel',
  subForm: 'PublicFormV2SubFormModel',
  subFormList: 'PublicFormV2SubFormListModel',
  subTable: 'PublicFormV2SubTableModel',
  cascade: 'PublicFormV2CascadeModel',
  cascadeList: 'PublicFormV2CascadeListModel',
  column: 'PublicFormV2ColumnModel',
  submit: 'PublicFormV2SubmitActionModel',
  success: 'MarkdownBlockModel',
} as const;

/** The flow that holds the settings which only exist for public forms. */
export const PUBLIC_SETTINGS = 'publicFormsV2Settings';

/** Visitors see a private collection with this name, whatever the real one is called. */
export const PUBLIC_COLLECTION = 'form';
export const KEY_FIELD = 'key';
export const TITLE_FIELD = 'title';

/** The components of fields that are only displayed. */
export const DISPLAY_COMPONENTS = [
  'DisplayTextFieldModel',
  'DisplayURLFieldModel',
  'DisplayNumberFieldModel',
  'DisplayPercentFieldModel',
  'DisplayCheckboxFieldModel',
  'DisplayEnumFieldModel',
  'DisplayDateTimeFieldModel',
  'DisplayTimeFieldModel',
  'DisplayColorFieldModel',
];

/** The field components by kind. `componentsOf` adds the ones that create related records. */
export const COMPONENTS: Record<FieldKind, string[]> = {
  text: ['InputFieldModel'],
  textarea: ['TextareaFieldModel'],
  email: ['InputFieldModel'],
  phone: ['InputFieldModel'],
  url: ['InputFieldModel'],
  integer: ['NumberFieldModel'],
  number: ['NumberFieldModel'],
  percent: ['PercentFieldModel'],
  boolean: ['CheckboxFieldModel'],
  select: ['SelectFieldModel', 'RadioGroupFieldModel'],
  multiSelect: ['SelectFieldModel', 'CheckboxGroupFieldModel'],
  date: ['DateOnlyFieldModel'],
  datetime: ['DateTimeTzFieldModel'],
  datetimeNoTz: ['DateTimeNoTzFieldModel'],
  time: ['TimeFieldModel'],
  color: ['ColorFieldModel'],
  relation: ['RecordSelectFieldModel'],
  nested: [],
  file: ['UploadFieldModel'],
};
