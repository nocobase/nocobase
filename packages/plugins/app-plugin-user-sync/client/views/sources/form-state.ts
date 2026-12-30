import type {
  ConnectionMode,
  DepartmentSettings,
  SettingFieldView,
  SettingValues,
  SourceDetail,
  SourceInput,
  SourceTypeView,
  UserSettings,
} from '../../../shared/contracts.js';
import { isEmpty, valueAt, withValue } from '../../../shared/values.js';

/** Everything the form edits. A saved secret is empty here; leaving it empty keeps it. */
export interface SourceFormValues {
  readonly name: string;
  readonly sourceType: string;
  readonly connectionMode: ConnectionMode;
  readonly authenticator: string;
  readonly connection: SettingValues;
  readonly options: SettingValues;
  readonly users: UserSettings;
  readonly departments: DepartmentSettings;
}

/** What is wrong with a field, by its path, such as `connection.baseUrl`. */
export type SourceFormProblems = Readonly<Record<string, string>>;

/** A new source. With one kind of source there is nothing to choose, so it is chosen already. */
export function newSource(
  types: readonly SourceTypeView[],
  departmentsAvailable: boolean,
): SourceFormValues {
  const values: SourceFormValues = {
    name: '',
    sourceType: '',
    connectionMode: 'authenticator',
    authenticator: '',
    connection: {},
    options: {},
    users: {
      enabled: true,
      linkByUsername: true,
      linkByEmail: true,
      createAccounts: true,
    },
    departments: {
      enabled: departmentsAvailable,
      parentId: null,
      createDepartment: false,
      departmentName: null,
    },
  };
  return types.length === 1 ? withType(values, types[0]) : values;
}

export function savedSource(
  source: SourceDetail,
  type: SourceTypeView | undefined,
): SourceFormValues {
  const { name, sourceType, connectionMode, users, departments } = source;
  return {
    name,
    sourceType,
    connectionMode,
    authenticator: source.authenticator ?? '',
    connection: withoutSecrets(type?.connectionFields, source.connection),
    options: withoutSecrets(type?.optionFields, source.options),
    users,
    departments,
  };
}

/** Another kind of source has other settings, so those start over. */
export function withType(
  values: SourceFormValues,
  type: SourceTypeView,
): SourceFormValues {
  return {
    ...values,
    sourceType: type.type,
    connectionMode: type.supportsAuthenticator ? 'authenticator' : 'standalone',
    authenticator: '',
    connection: {},
    options: {},
  };
}

function withoutSecrets(
  fields: readonly SettingFieldView[] = [],
  values: SettingValues,
): SettingValues {
  return fields.reduce(
    (shown, { path, secret }) => (secret ? withValue(shown, path, '') : shown),
    values,
  );
}

/** Paths of the secrets that are saved, so their fields may stay empty. */
export function savedSecrets(
  source: SourceDetail | undefined,
  type: SourceTypeView | undefined,
): ReadonlySet<string> {
  const saved = (
    group: 'connection' | 'options',
    fields: readonly SettingFieldView[] = [],
  ) =>
    fields.flatMap(({ path, secret }) =>
      secret && !isEmpty(valueAt(source?.[group], path))
        ? [`${group}.${path}`]
        : [],
    );
  return new Set([
    ...saved('connection', type?.connectionFields),
    ...saved('options', type?.optionFields),
  ]);
}

/** The declared settings that hold something. Whatever is left out is removed, except for a saved secret. */
export function filledSettings(
  fields: readonly SettingFieldView[],
  values: SettingValues,
): SettingValues {
  return fields.reduce<SettingValues>((filled, { path }) => {
    const value = valueAt(values, path);
    return isEmpty(value) ? filled : withValue(filled, path, value);
  }, {});
}

export function sourceInput(
  values: SourceFormValues,
  type: SourceTypeView,
): SourceInput {
  const standalone = values.connectionMode === 'standalone';
  const { departments } = values;
  return {
    name: values.name.trim(),
    sourceType: values.sourceType,
    connectionMode: values.connectionMode,
    authenticator: standalone ? null : values.authenticator,
    ...(standalone
      ? { connection: filledSettings(type.connectionFields, values.connection) }
      : {}),
    options: filledSettings(type.optionFields, values.options),
    users: values.users,
    departments: {
      ...departments,
      departmentName: departments.departmentName?.trim() || null,
    },
  };
}

/** The options that apply to what the source syncs. */
export function shownOptions(
  type: SourceTypeView | undefined,
  synced: Pick<SourceFormValues, 'users' | 'departments'>,
): readonly SettingFieldView[] {
  return (type?.optionFields ?? []).filter(
    ({ onlyFor }) => !onlyFor || synced[onlyFor].enabled,
  );
}

/** Whether the form shows a field for a path, and with it what is wrong there. */
export function showsProblem(
  path: string,
  values: SourceFormValues,
  type: SourceTypeView | undefined,
  departmentsAvailable: boolean,
): boolean {
  const { connectionMode, users, departments } = values;
  const declares = (
    group: 'connection' | 'options',
    fields: readonly SettingFieldView[] = [],
  ) => fields.some((field) => path === `${group}.${field.path}`);
  switch (path) {
    case 'name':
    case 'sourceType':
      return true;
    case 'connectionMode':
      return !!type?.supportsAuthenticator && type.supportsStandalone;
    case 'authenticator':
      return !!type && connectionMode === 'authenticator';
    case 'users.enabled':
      return !users.enabled;
    case 'users.createAccounts':
      return users.enabled;
    case 'departments.enabled':
      return !departmentsAvailable;
    case 'departments.parentId':
      return departments.enabled;
    case 'departments.departmentName':
      return departments.enabled && departments.createDepartment;
    default:
      return (
        (connectionMode === 'standalone' &&
          declares('connection', type?.connectionFields)) ||
        declares('options', shownOptions(type, values))
      );
  }
}

type Translate = (key: string, values?: Record<string, unknown>) => string;

/** What is missing, in the order of the form. The server checks everything else. */
export function missingSettings(
  t: Translate,
  values: SourceFormValues,
  type: SourceTypeView | undefined,
  secrets: ReadonlySet<string>,
): SourceFormProblems {
  const problems: Record<string, string> = {};
  const required = (path: string, label: string) => {
    problems[path] = t('validation.required', { label });
  };
  const settings = (
    group: 'connection' | 'options',
    fields: readonly SettingFieldView[] = [],
  ) => {
    for (const field of fields) {
      const path = `${group}.${field.path}`;
      if (
        field.required &&
        isEmpty(valueAt(values[group], field.path)) &&
        !secrets.has(path)
      )
        required(path, field.label);
    }
  };
  if (!values.name.trim()) required('name', t('form.name'));
  if (!values.sourceType) required('sourceType', t('form.type'));
  else if (values.connectionMode === 'standalone')
    settings('connection', type?.connectionFields);
  else if (!values.authenticator)
    required('authenticator', t('form.authenticator'));
  settings('options', shownOptions(type, values));
  if (!values.users.enabled && !values.departments.enabled)
    problems['users.enabled'] = t('validation.nothingToSync');
  if (
    values.departments.enabled &&
    values.departments.createDepartment &&
    !values.departments.departmentName?.trim()
  )
    required('departments.departmentName', t('form.departmentName'));
  return problems;
}
