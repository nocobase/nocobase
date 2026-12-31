/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

export type FieldKind =
  | 'text'
  | 'textarea'
  | 'email'
  | 'phone'
  | 'url'
  | 'integer'
  | 'number'
  | 'percent'
  | 'boolean'
  | 'select'
  | 'multiSelect'
  | 'date'
  | 'datetime'
  | 'datetimeNoTz'
  | 'time'
  | 'color'
  | 'relation'
  /** Related records that are filled in together with the form. */
  | 'nested'
  | 'file';

export type ScalarValue = string | number | boolean;

export type FieldOption = { value: ScalarValue; label: string; children?: FieldOption[] };

export type ScopeCondition = { path: string; operator: string; value?: ScalarValue | ScalarValue[] | null };
/** `path` is always a direct field of the target collection. */
export type ScopeGroup = { logic: '$and' | '$or'; items: (ScopeCondition | ScopeGroup)[] };

export type RelationRule = {
  target: string;
  valueKey: string;
  titleField: string;
  /** Whether the association holds several records. */
  multiple: boolean;
  /** How many records a visitor may choose. */
  limit: number;
  scope: ScopeGroup | null;
  sort: string[];
  /**
   * Set when choosing a record changes it: this column of the target then holds the key of the new record. Only
   * records where it is empty can be chosen, so that none is taken from another one.
   */
  foreignKey?: string;
  /** Whether the options are sent as a tree. */
  tree?: boolean;
};

export type FileRule = {
  target: string;
  storage?: string;
  multiple: boolean;
  maxCount: number;
  maxSizeMB: number;
  types: string[];
};

/** Related records that visitors create in a sub-form or a sub-table. Existing ones can never be changed or linked. */
export type NestedRule = {
  target: string;
  multiple: boolean;
  maxRows: number;
  /** One level only: these fields have no nested ones themselves. */
  fields: FormField[];
};

/** Validation rules in the format of the field settings of NocoBase. */
export type FieldRules = { type: string; rules: { name: string; args?: unknown; paramsType?: string }[] };

export type FormField = {
  name: string;
  kind: FieldKind;
  label: string;
  required: boolean;
  /** A linkage rule can hide the field or make it optional, so a missing value is not an error of the visitor. */
  conditional: boolean;
  /** Visitors see the field but cannot fill it in. Whatever they send for it is ignored, and `value` is stored. */
  readOnly?: true;
  value?: unknown;
  rules: FieldRules | null;
  options?: FieldOption[];
  relation?: RelationRule;
  nested?: NestedRule;
  file?: FileRule;
};

/** What the server enforces. It is derived from the configured models when a form is published. */
export type FormDefinition = {
  /** The title of the form block. It has nothing to do with the name of the form. */
  title: string;
  description: string;
  fields: FormField[];
  /** Keys of the post-action workflows triggered by a submission. */
  workflows: string[];
};

/** A flow model as it is stored: only plain JSON. */
export type ModelNode = {
  uid: string;
  use: string;
  props?: Record<string, unknown>;
  stepParams?: Record<string, Record<string, unknown>>;
  subModels?: Record<string, ModelNode | ModelNode[]>;
};

export type PublicCollection = { name: string; filterTargetKey: string; fields: object[]; [option: string]: unknown };

/** What visitors render. It is rebuilt from allow-listed settings and never contains targets, scopes or workflows. */
export type FormView = { form: ModelNode; success: ModelNode; collections: PublicCollection[] };

export type Snapshot = { definition: FormDefinition; view: FormView };

export type PublicField = Pick<FormField, 'name' | 'kind' | 'label'> & {
  /** Set for fields that hold keys of records. */
  multiple?: boolean;
  nested?: { multiple: boolean; fields: PublicField[] };
  file?: Pick<FileRule, 'maxCount' | 'maxSizeMB' | 'types'>;
};

export type PublicForm = {
  title: string;
  version: number;
  fields: PublicField[];
  form: ModelNode;
  collections: PublicCollection[];
};

/** Without `resources` visitors already have the right language. */
export type VisitorLocale = {
  lang: string;
  resources?: Record<string, Record<string, string>>;
  /** The texts of the Ant Design components. */
  antd?: object;
};

export type OpenResult =
  | { status: 'closed' }
  | { status: 'password'; title: string }
  | { status: 'open'; session: string; form: PublicForm };

export type SubmitResult = { ok: true; success: ModelNode };

export type UploadResult = { id: string; name: string; size: number };

export type ErrorCode =
  | 'INVALID_REQUEST'
  | 'NOT_FOUND'
  | 'CLOSED'
  | 'SESSION_EXPIRED'
  | 'WRONG_PASSWORD'
  | 'TOO_MANY_REQUESTS'
  | 'FORM_UPDATED'
  | 'INVALID_FIELDS'
  | 'SUBMIT_REJECTED'
  | 'FILE_TOO_LARGE'
  | 'FILE_TYPE_NOT_ALLOWED'
  | 'TOO_MANY_FILES'
  | 'INVALID_DEFINITION'
  | 'DRAFT_CHANGED';

export type FieldErrorCode =
  | 'REQUIRED'
  | 'INVALID'
  | 'TOO_LONG'
  | 'OPTION_UNAVAILABLE'
  | 'FILE_UNAVAILABLE'
  | 'TOO_MANY';

export type AdminField = {
  name: string;
  title: string;
  kind: FieldKind | null;
  required: boolean;
  options?: FieldOption[];
  relation?: {
    target: string;
    targetTitle: string;
    isUsers: boolean;
    multiple: boolean;
    /** Whether a record belongs to the submission once it was chosen, and cannot be chosen again. */
    isExclusive: boolean;
    isTree: boolean;
    titleFields: { name: string; title: string }[];
    scopeFields: { name: string; title: string; kind: FieldKind; options?: FieldOption[] }[];
  };
  /** Set when visitors may create the related records. */
  nested?: { target: string; targetTitle: string; multiple: boolean; fields: AdminField[] };
  file?: { multiple: boolean };
};

export type IssueCode =
  | 'COLLECTION_UNAVAILABLE'
  | 'NO_FORM'
  | 'NO_SUBMIT'
  | 'NO_FIELDS'
  | 'NO_SUB_FIELDS'
  | 'FIELD_UNAVAILABLE'
  | 'FIELD_REPEATED'
  | 'FIELD_MISSING'
  | 'COMPONENT'
  | 'TITLE_FIELD'
  | 'SCOPE'
  | 'QUICK_CREATE'
  | 'READ_ONLY'
  | 'RULES'
  | 'ITEM'
  | 'CODE'
  | 'VARIABLE'
  | 'LINKAGE'
  | 'FIXED_VALUE'
  | 'IGNORED';

/** Something in the configuration that keeps the form from being published, or that visitors will not see. */
export type Issue = { level: 'error' | 'warning'; code: IssueCode; field?: string; detail?: string };

export type AdminForm = {
  key: string;
  dataSource: string;
  collection: string;
  title: string;
  enabled: boolean;
  /** The current configuration. Fields with a problem are left out. */
  draft: FormDefinition | null;
  issues: Issue[];
  /** Identifies the configuration that was looked at, so that exactly this one is published. */
  revision: string;
  published: FormDefinition | null;
  publishedVersion: number;
  publishedAt: string | null;
  hasPassword: boolean;
  passwordFromEnv: boolean;
  sessionMinutes: number;
  ipHourlyLimit: number;
  formHourlyLimit: number;
  dirty: boolean;
  /**
   * Set when the published version no longer matches the collection. Visitors see the form as closed. Without a field,
   * the collection itself cannot be used any more.
   */
  problem: { field: string | null } | null;
};

export type AdminTargets = {
  targets: { key: string; title: string; collections: { name: string; title: string }[] }[];
  visitorIp: string | null;
};

export type AdminFields = {
  fields: AdminField[];
  /** All workflows that a submission can start. `always` marks the ones that need no binding. */
  workflows: { key: string; title: string; always: boolean }[];
};

/** What an administrator has to agree to before a form that needs it can be published. */
export type Confirmations = { publishUsers?: boolean; publishLinks?: boolean };
