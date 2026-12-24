/**
 * Fields the add flow and the settings panel share: who may chat with an agent (all members, or some roles), and its
 * reasoning effort.
 */
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

import { AgMultiSelect } from '../../components/ag-multi-select.js';
import { Field, FieldError, FieldLabel } from '../../components/ui/field.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select.js';
import {
  chatRolesMissing,
  DEFAULT_EFFORT,
  PROVIDER_DEFAULT_EFFORT,
  type ChatRolesValue,
} from './agent-settings.js';
import { useChatRoles, useRoleTitle } from './chat-roles.js';

export function EffortField({
  id,
  efforts,
  value,
  onChange,
  defaultLabel,
  disabled,
}: {
  readonly id: string;
  readonly efforts: readonly string[];
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly defaultLabel: string;
  readonly disabled?: boolean;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  // "The provider's default" is what leaving the effort unset means already, so it is no second choice beside it.
  const items = [
    { value: DEFAULT_EFFORT, label: defaultLabel },
    ...efforts
      .filter((effort) => effort !== PROVIDER_DEFAULT_EFFORT)
      .map((effort) => ({
        value: effort,
        label: t(`agents.effort.${effort}`, { defaultValue: effort }),
      })),
  ];
  return (
    <Field className='min-w-0'>
      <FieldLabel htmlFor={id}>{t('agents.columns.effort')}</FieldLabel>
      <Select
        items={items}
        value={value === PROVIDER_DEFAULT_EFFORT ? DEFAULT_EFFORT : value}
        disabled={disabled}
        onValueChange={(next: string | null) =>
          onChange(next ?? DEFAULT_EFFORT)
        }
      >
        <SelectTrigger id={id} className='w-full' data-testid={id}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

export function ChatRolesField({
  id,
  value,
  onChange,
  showError,
  disabled,
}: {
  readonly id: string;
  readonly value: ChatRolesValue;
  readonly onChange: (value: ChatRolesValue) => void;
  readonly showError: boolean;
  readonly disabled?: boolean;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const roles = useChatRoles();
  const roleTitle = useRoleTitle(roles.data);
  const items = [
    { value: 'everyone', label: t('agents.chatRoles.everyone') },
    { value: 'roles', label: t('agents.chatRoles.roles') },
  ];
  const missing = showError && chatRolesMissing(value);
  return (
    <Field
      className='min-w-0'
      data-invalid={missing ? true : undefined}
      data-testid='agent-chat-roles'
    >
      <FieldLabel htmlFor={id}>{t('agents.chatRoles.label')}</FieldLabel>
      <Select
        items={items}
        value={value.audience}
        disabled={disabled}
        onValueChange={(next: string | null) =>
          onChange({
            ...value,
            audience: next === 'roles' ? 'roles' : 'everyone',
          })
        }
      >
        <SelectTrigger id={id} className='w-full' data-testid={id}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {value.audience === 'roles' ? (
        <AgMultiSelect
          aria-label={t('agents.chatRoles.roles')}
          options={(roles.data ?? []).map((role) => ({
            value: role.key,
            label: roleTitle(role.key),
          }))}
          value={value.roles}
          disabled={disabled}
          onChange={(next) => onChange({ ...value, roles: next })}
          placeholder={t('agents.chatRoles.placeholder')}
        />
      ) : null}
      {missing ? (
        <FieldError>{t('agents.chatRoles.required')}</FieldError>
      ) : null}
    </Field>
  );
}
