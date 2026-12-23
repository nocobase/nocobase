import { useApiClient } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  UserScopeChoiceField,
  type UserScopeParamsEditorProps,
  type UserScopeChoiceOption,
} from '@nocobase/app-plugin-users/client';
import { useEffect, useState, type ReactElement } from 'react';
import { Input } from './components/ui/input.js';
import { Switch } from './components/ui/switch.js';
import { Label } from './components/ui/label.js';
import { type Members, type Superiors } from '../shared/people.js';

const namespace = '@nocobase/app-plugin-department';
export function Departments({
  value,
  onChange,
  disabled,
  error,
  errorId,
  label,
  descendants,
}: UserScopeParamsEditorProps<Members> & {
  descendants?: boolean;
}): ReactElement {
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
      {descendants && (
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
      )}
    </div>
  );
}
/** Departments, with the choice to include the ones below them. */
export function MembersEditor(
  props: UserScopeParamsEditorProps<Members>,
): ReactElement {
  return <Departments {...props} descendants />;
}

export function SuperiorEditor({
  value,
  onChange,
  disabled,
  error,
  errorId,
}: UserScopeParamsEditorProps<Superiors>): ReactElement {
  const { t } = useTranslation(namespace);
  return (
    <div className='flex flex-wrap items-center gap-3'>
      <Label>
        {t('level')}
        <Input
          className='w-20'
          type='number'
          step={1}
          aria-invalid={!!error}
          aria-describedby={errorId}
          disabled={disabled}
          value={value.level || ''}
          onChange={(event) =>
            onChange({ ...value, level: Number(event.target.value) })
          }
        />
      </Label>
      <Label>
        <Switch
          disabled={disabled}
          checked={value.type === 'direct'}
          onCheckedChange={(direct) =>
            onChange({ ...value, type: direct ? 'direct' : 'department' })
          }
        />
        {t('direct')}
      </Label>
    </div>
  );
}
