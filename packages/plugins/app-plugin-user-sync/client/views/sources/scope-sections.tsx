import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

import type { SettingFieldView } from '../../../shared/contracts.js';
import { valueAt, withValue } from '../../../shared/values.js';
import { Input } from '../../components/ui/input.js';
import { Switch } from '../../components/ui/switch.js';
import { useLoad, useUserSyncApi } from '../../lib/api.js';
import { USER_SYNC_NAMESPACE } from '../../namespace.js';
import type { SectionProps } from './connection-section.js';
import {
  FormField,
  FormSection,
  Problem,
  SettingField,
  SwitchField,
} from './fields.js';
import { ParentDepartmentField } from './parent-department.js';

/** Scope: the settings the kind of source declares besides its connection, such as the part of a directory to sync. */
export function OptionsSection({
  values,
  fields,
  secrets,
  secretDefaults,
  problems,
  disabled,
  onChange,
}: SectionProps & {
  readonly fields: readonly SettingFieldView[];
  /** Secrets that have a default, which cannot be shown and has to be entered. */
  readonly secretDefaults: readonly string[];
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  return (
    <FormSection title={t('form.scope')}>
      {fields.map((field) => {
        const path = `options.${field.path}`;
        return (
          <SettingField
            key={path}
            id={`source-${path}`}
            field={field}
            value={valueAt(values.options, field.path)}
            disabled={disabled}
            lockedHint={
              secretDefaults.includes(field.path)
                ? t('form.secretDefault')
                : undefined
            }
            problem={problems[path]}
            secretSaved={secrets.has(path)}
            onChange={(value) =>
              onChange(
                { options: withValue(values.options, field.path, value) },
                path,
              )
            }
          />
        );
      })}
    </FormSection>
  );
}

export function UsersSection({
  values: { users },
  problems,
  disabled,
  onChange,
}: SectionProps): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const linked = users.linkByUsername || users.linkByEmail;
  // While users are synced with both ways of linking off, nothing would be synced unless accounts are created.
  const update = (change: Partial<typeof users>, path: string) => {
    const next = { ...users, ...change };
    onChange(
      {
        users:
          !next.enabled || next.linkByUsername || next.linkByEmail
            ? next
            : { ...next, createAccounts: true },
      },
      path,
    );
  };
  const problem = problems['users.enabled'];
  return (
    <FormSection
      title={t('form.users')}
      action={
        <Switch
          aria-label={t('form.users')}
          aria-invalid={problem ? true : undefined}
          checked={users.enabled}
          disabled={disabled}
          onCheckedChange={(enabled) => update({ enabled }, 'users.enabled')}
        />
      }
    >
      {users.enabled ? (
        <>
          <SwitchField
            id='source-link-username'
            label={t('form.linkByUsername')}
            hint={t('form.linkByUsernameHint')}
            checked={users.linkByUsername}
            disabled={disabled}
            onChange={(linkByUsername) =>
              update({ linkByUsername }, 'users.createAccounts')
            }
          />
          <SwitchField
            id='source-link-email'
            label={t('form.linkByEmail')}
            hint={t('form.linkByEmailHint')}
            checked={users.linkByEmail}
            disabled={disabled}
            onChange={(linkByEmail) =>
              update({ linkByEmail }, 'users.createAccounts')
            }
          />
          <SwitchField
            id='source-create-accounts'
            label={t('form.createAccounts')}
            hint={t(
              linked ? 'form.createAccountsHint' : 'form.createAccountsLocked',
            )}
            problem={problems['users.createAccounts']}
            checked={users.createAccounts}
            disabled={disabled || !linked}
            onChange={(createAccounts) =>
              update({ createAccounts }, 'users.createAccounts')
            }
          />
        </>
      ) : problem ? (
        <Problem>{problem}</Problem>
      ) : null}
    </FormSection>
  );
}

export function DepartmentsSection({
  values: { departments, name },
  source,
  problems,
  disabled,
  available,
  onChange,
}: SectionProps & {
  /** Whether a department plugin is enabled. */
  readonly available: boolean;
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const api = useUserSyncApi();
  const parents = useLoad(
    () => api.parentDepartments(source?.id),
    'parentDepartments',
    available && departments.enabled,
  );
  const fixed = disabled || !available;
  const update = (
    change: Partial<typeof departments>,
    ...paths: readonly string[]
  ) => onChange({ departments: { ...departments, ...change } }, ...paths);
  const parentProblem =
    problems['departments.parentId'] ??
    (source?.problems.includes('parentMissing') &&
    departments.parentId === source.departments.parentId
      ? t('problem.parentMissing')
      : undefined);
  const enabledProblem = problems['departments.enabled'];
  const nameProblem = problems['departments.departmentName'];
  return (
    <FormSection
      title={t('form.departments')}
      action={
        <Switch
          aria-label={t('form.departments')}
          aria-invalid={enabledProblem ? true : undefined}
          checked={departments.enabled}
          // What is on can be turned off without the department plugin, but not on again.
          disabled={disabled || (!available && !departments.enabled)}
          onCheckedChange={(enabled) =>
            update({ enabled }, 'departments.enabled', 'users.enabled')
          }
        />
      }
    >
      {available && !departments.enabled ? null : (
        <>
          {available ? null : (
            <div className='grid gap-1.5 text-sm text-muted-foreground'>
              {t('form.departmentsUnavailable')}
              <Problem>{enabledProblem}</Problem>
            </div>
          )}
          {departments.enabled ? (
            <>
              <FormField
                id='source-parent'
                label={t('form.parent')}
                hint={t('form.parentHint')}
                problem={parentProblem}
              >
                <ParentDepartmentField
                  id='source-parent'
                  value={departments.parentId}
                  departments={parents}
                  disabled={fixed}
                  invalid={!!parentProblem}
                  onChange={(parentId) =>
                    update(
                      {
                        parentId,
                        ...(parentId ? {} : { createDepartment: false }),
                      },
                      'departments.parentId',
                    )
                  }
                />
              </FormField>
              <div className='grid gap-3'>
                <SwitchField
                  id='source-create-department'
                  label={t('form.createDepartment')}
                  hint={t(
                    departments.parentId
                      ? 'form.createDepartmentHint'
                      : 'form.createDepartmentNeedsParent',
                  )}
                  checked={departments.createDepartment}
                  disabled={fixed || !departments.parentId}
                  onChange={(createDepartment) =>
                    update(
                      {
                        createDepartment,
                        departmentName:
                          departments.departmentName?.trim() || name.trim(),
                      },
                      'departments.departmentName',
                    )
                  }
                />
                {departments.createDepartment ? (
                  <FormField
                    id='source-department-name'
                    label={t('form.departmentName')}
                    required
                    problem={nameProblem}
                  >
                    <Input
                      id='source-department-name'
                      value={departments.departmentName ?? ''}
                      maxLength={100}
                      autoComplete='off'
                      aria-required
                      disabled={fixed}
                      aria-invalid={nameProblem ? true : undefined}
                      onChange={(event) =>
                        update(
                          { departmentName: event.target.value },
                          'departments.departmentName',
                        )
                      }
                    />
                  </FormField>
                ) : null}
              </div>
            </>
          ) : null}
        </>
      )}
    </FormSection>
  );
}
