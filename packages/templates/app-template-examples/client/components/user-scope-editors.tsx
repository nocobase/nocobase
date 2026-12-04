import {
  UserScopeChoiceField,
  type UserScopeParamsEditorProps,
} from '@nocobase/app-plugin-users/client';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#components/ui/select';

import {
  EXAMPLE_DEPARTMENTS,
  MAX_LEADER_LEVELS,
} from '../../shared/user-scopes.js';

export interface DepartmentParams {
  readonly departmentIds: readonly string[];
  readonly multiple?: boolean;
}

export interface LeaderParams {
  readonly levels: number;
}

/** One department, or several with Multiple departments, the way the built-in role condition chooses roles. */
export function DepartmentEditor({
  value,
  onChange,
  disabled,
  error,
  errorId,
  label,
}: UserScopeParamsEditorProps<DepartmentParams>): ReactElement {
  const { t } = useTranslation();
  return (
    <UserScopeChoiceField
      options={EXAMPLE_DEPARTMENTS.map((item) => ({
        value: item.id,
        label: t(`userScopeExample.departments.${item.titleKey}`),
      }))}
      value={value.departmentIds}
      multiple={value.multiple === true}
      disabled={disabled}
      error={error}
      errorId={errorId}
      searchLabel={t('userScopeExample.searchDepartmentsFor', { label })}
      placeholder={t('userScopeExample.searchDepartments')}
      emptyText={t('userScopeExample.noDepartments')}
      multipleLabel={t('userScopeExample.multipleDepartments')}
      missingLabel={(id) => t('userScopeExample.missingDepartment', { id })}
      onChange={(departmentIds, multiple) =>
        onChange({ departmentIds, ...(multiple ? { multiple: true } : {}) })
      }
    />
  );
}

export function LeaderEditor({
  value,
  onChange,
  disabled,
  error,
  errorId,
  label,
}: UserScopeParamsEditorProps<LeaderParams>): ReactElement {
  const { t } = useTranslation();
  const levels = Array.from({ length: MAX_LEADER_LEVELS }, (_, i) => i + 1);
  return (
    <Select
      value={value.levels}
      disabled={disabled}
      onValueChange={(next) => onChange({ levels: Number(next) })}
    >
      <SelectTrigger
        className='w-full sm:w-64'
        aria-label={t('userScopeExample.levelsFor', { label })}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
      >
        <SelectValue>
          {(count: number) => t('userScopeExample.levels', { count })}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {levels.map((count) => (
          <SelectItem key={count} value={count}>
            {t('userScopeExample.levels', { count })}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
