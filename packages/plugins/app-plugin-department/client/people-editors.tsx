import { ClientApplicationContext, useApiClient } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  UserScopeChoiceField,
  type UserScopeParamsEditorProps,
  type UserScopeChoiceOption,
} from '@nocobase/app-plugin-users/client';
import {
  useContext,
  useEffect,
  useId,
  useState,
  type ReactElement,
} from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './components/ui/select.js';
import { Switch } from './components/ui/switch.js';
import { Label } from './components/ui/label.js';
import { departmentClientExtensionsToken } from './extensions.js';
import {
  fromSubject,
  type FixedDepartments,
  type Leaders,
  type Members,
  type SubjectDepartment,
  type Superiors,
} from '../shared/people.js';

const namespace = '@nocobase/app-plugin-department';
export function Departments({
  value,
  onChange,
  disabled,
  error,
  errorId,
  label,
}: UserScopeParamsEditorProps<FixedDepartments>): ReactElement {
  const { t } = useTranslation(namespace);
  const api = useApiClient();
  const [options, setOptions] = useState<UserScopeChoiceOption[]>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    api
      .request<{ data: { id: string; path: string; selectable: boolean }[] }>({
        path: 'departments/options',
      })
      .then(
        ({ data }) => {
          if (active)
            setOptions(
              data
                .filter((d) => d.selectable)
                .map((d) => ({ value: d.id, label: d.path })),
            );
        },
        () => {
          if (active) setFailed(true);
        },
      );
    return () => {
      active = false;
    };
  }, [api]);
  return (
    <div className='flex min-w-0 flex-col gap-2'>
      <UserScopeChoiceField
        options={options}
        multiple
        value={value.departmentIds}
        onChange={(departmentIds) => onChange({ ...value, departmentIds })}
        disabled={disabled}
        error={error}
        errorId={errorId}
        searchLabel={label}
        placeholder={t('choose')}
        emptyText={t('noDepartmentOptions')}
        missingLabel={(id) => t('missing', { id })}
      />
      {failed && (
        <p role='alert' className='text-sm text-destructive'>
          {t('loadError')}
        </p>
      )}
    </div>
  );
}
const DEEPEST = 10;

/** The levels to choose from, up to `DEEPEST`, and a deeper one that was saved. */
function levels(from: number, current: number): number[] {
  const offered = Array.from(
    { length: DEEPEST - from + 1 },
    (_, index) => from + index,
  );
  return offered.includes(current) ? offered : [...offered, current];
}

function Choice<T extends string | number>({
  id,
  label,
  value,
  options,
  onChange,
  disabled,
  errorId,
  invalid,
}: {
  id: string;
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
  disabled?: boolean | undefined;
  invalid?: boolean;
  errorId?: string | undefined;
}): ReactElement {
  return (
    <div className='flex min-w-0 flex-col gap-1.5'>
      <Label htmlFor={id}>{label}</Label>
      <Select
        items={options}
        value={value}
        disabled={disabled}
        onValueChange={(next) => {
          if (next !== null) onChange(next);
        }}
      >
        <SelectTrigger
          id={id}
          className='w-full bg-background'
          aria-invalid={invalid}
          aria-describedby={errorId}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

const grid = 'grid min-w-0 gap-3 sm:grid-cols-2';

function DepartmentLevel({
  value,
  onChange,
  disabled,
  error,
  errorId,
  scene,
}: UserScopeParamsEditorProps<SubjectDepartment>): ReactElement {
  const { t } = useTranslation(namespace);
  const id = useId();
  const up = value.up ?? 0;
  return (
    <Choice
      id={id}
      label={t('userScopes.edit.department', { subject: scene.subjectLabel })}
      value={up}
      options={levels(0, up).map((level) => ({
        value: level,
        label: level
          ? t('userScopes.edit.up', { up: level })
          : t('userScopes.edit.own'),
      }))}
      onChange={(next) => onChange({ ...value, up: next })}
      disabled={disabled}
      invalid={!!error}
      errorId={errorId}
    />
  );
}

export function LeadersEditor(
  props: UserScopeParamsEditorProps<Leaders>,
): ReactElement {
  const { t } = useTranslation(namespace);
  const id = useId();
  const { value, onChange, disabled, scene } = props;
  if (!fromSubject(value))
    return <Departments {...props} value={value} onChange={onChange} />;
  return (
    <div className='flex min-w-0 flex-col gap-2'>
      <div className={grid}>
        <DepartmentLevel
          {...props}
          value={value}
          onChange={(next) => onChange({ ...value, ...next })}
        />
        <Choice
          id={id}
          label={t('userScopes.edit.onVacant')}
          value={value.onVacant ?? 'ascend'}
          options={(['ascend', 'stop'] as const).map((onVacant) => ({
            value: onVacant,
            label: t(`userScopes.edit.${onVacant}`),
          }))}
          onChange={(onVacant) => onChange({ ...value, onVacant })}
          disabled={disabled}
        />
      </div>
      <p className='text-xs text-muted-foreground'>
        {t('userScopes.edit.ledBySubject', { subject: scene.subjectLabel })}
      </p>
    </div>
  );
}

export function MembersEditor(
  props: UserScopeParamsEditorProps<Members>,
): ReactElement {
  const { t } = useTranslation(namespace);
  const { value, onChange, disabled } = props;
  return (
    <div className='flex min-w-0 flex-col gap-3'>
      {fromSubject(value) ? (
        <div className={grid}>
          <DepartmentLevel
            {...props}
            value={value}
            onChange={(next) => onChange({ ...value, ...next })}
          />
        </div>
      ) : (
        <Departments {...props} value={value} onChange={onChange} />
      )}
      <Label>
        <Switch
          disabled={disabled}
          checked={value.includeDescendants ?? false}
          onCheckedChange={(includeDescendants) =>
            onChange({ ...value, includeDescendants })
          }
        />
        {t('below')}
      </Label>
    </div>
  );
}

/** A choice that is no longer offered: it has nothing to set, so it says what it does. */
export function PrimaryLeaders({
  scene,
}: UserScopeParamsEditorProps<Record<string, never>>): ReactElement {
  const { t } = useTranslation(namespace);
  return (
    <p className='text-xs text-muted-foreground'>
      {t('userScopes.edit.primaryOnly', { subject: scene.subjectLabel })}
    </p>
  );
}

/** Whether members can have a direct superior here, which a plugin adding that field to the member editor provides. */
function useDirectSuperiors(): boolean {
  const services = useContext(ClientApplicationContext)?.services;
  return !!(
    services?.has(departmentClientExtensionsToken) &&
    services
      .resolve(departmentClientExtensionsToken)
      .memberEditorSections.list()
      .some(({ key }) => key === 'direct')
  );
}

export function SuperiorEditor({
  value,
  onChange,
  disabled,
  error,
  errorId,
  scene,
}: UserScopeParamsEditorProps<Superiors>): ReactElement {
  const { t } = useTranslation(namespace);
  const id = useId();
  const direct = useDirectSuperiors() || value.type === 'direct';
  return (
    <div className={grid}>
      <Choice
        id={`${id}-level`}
        label={t('userScopes.edit.superior', { subject: scene.subjectLabel })}
        value={value.level}
        options={levels(1, value.level).map((level) => ({
          value: level,
          label:
            level === 1
              ? t('userScopes.edit.directSuperior')
              : t('userScopes.edit.superiorLevel', { level }),
        }))}
        onChange={(level) => onChange({ ...value, level })}
        disabled={disabled}
        invalid={!!error}
        errorId={errorId}
      />
      {direct && (
        <Choice
          id={`${id}-type`}
          label={t('userScopes.edit.findBy')}
          value={value.type ?? 'department'}
          options={[
            {
              value: 'department',
              label: t('userScopes.edit.byDepartment'),
            },
            { value: 'direct', label: t('userScopes.edit.direct') },
          ]}
          onChange={(type) => onChange({ ...value, type })}
          disabled={disabled}
        />
      )}
    </div>
  );
}
