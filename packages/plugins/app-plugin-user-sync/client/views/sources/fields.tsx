import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement, ReactNode } from 'react';

import type { SettingFieldView } from '../../../shared/contracts.js';
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from '../../components/ui/card.js';
import { Input } from '../../components/ui/input.js';
import { Label } from '../../components/ui/label.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select.js';
import { Switch } from '../../components/ui/switch.js';
import { Textarea } from '../../components/ui/textarea.js';
import { USER_SYNC_NAMESPACE } from '../../namespace.js';

/** One card of the form. `action` is the switch that turns the whole section on. */
export function FormSection({
  title,
  action,
  children,
}: {
  readonly title: string;
  readonly action?: ReactNode;
  readonly children?: ReactNode;
}): ReactElement {
  return (
    <Card size='sm' role='group' aria-label={title} className='gap-0 py-0'>
      <CardHeader className='bg-muted/50 py-(--card-spacing)'>
        <CardTitle className='font-semibold'>{title}</CardTitle>
        {action ? <CardAction>{action}</CardAction> : null}
      </CardHeader>
      {children ? (
        <CardContent className='divide-y border-t *:py-3'>
          {children}
        </CardContent>
      ) : null}
    </Card>
  );
}

function Hint({
  id,
  children,
}: {
  readonly id: string;
  readonly children?: ReactNode;
}): ReactElement | null {
  return children ? (
    <p id={`${id}-hint`} className='text-sm text-muted-foreground'>
      {children}
    </p>
  ) : null;
}

export function Problem({
  children,
}: {
  readonly children?: string;
}): ReactElement | null {
  return children ? (
    <p role='alert' className='text-sm text-destructive'>
      {children}
    </p>
  ) : null;
}

/** An input with its label above and its hint and problem below. */
export function FormField({
  id,
  label,
  required,
  hint,
  problem,
  children,
}: {
  readonly id: string;
  readonly label: string;
  readonly required?: boolean;
  readonly hint?: ReactNode;
  readonly problem?: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <div className='grid gap-2'>
      <Label id={`${id}-label`} htmlFor={id} required={required}>
        {label}
      </Label>
      {children}
      <Problem>{problem}</Problem>
      <Hint id={id}>{hint}</Hint>
    </div>
  );
}

export function SwitchField({
  id,
  label,
  hint,
  problem,
  checked,
  disabled,
  onChange,
}: {
  readonly id: string;
  readonly label: string;
  readonly hint?: ReactNode;
  readonly problem?: string;
  readonly checked: boolean;
  readonly disabled?: boolean;
  readonly onChange: (checked: boolean) => void;
}): ReactElement {
  return (
    <div className='flex items-start justify-between gap-4'>
      <div className='grid min-w-0 gap-1.5'>
        <Label htmlFor={id} className='leading-normal'>
          {label}
        </Label>
        <Hint id={id}>{hint}</Hint>
        <Problem>{problem}</Problem>
      </div>
      <Switch
        id={id}
        checked={checked}
        disabled={disabled}
        aria-invalid={problem ? true : undefined}
        aria-describedby={hint ? `${id}-hint` : undefined}
        onCheckedChange={(next) => onChange(next)}
      />
    </div>
  );
}

export interface Choice {
  readonly value: string;
  readonly label: string;
  /** Why this one cannot be chosen, shown below its label. */
  readonly unavailable?: string;
}

export function ChoiceSelect({
  options,
  value,
  placeholder,
  disabled,
  onChange,
  ...trigger
}: {
  readonly id: string;
  readonly options: readonly Choice[];
  readonly value: string;
  readonly placeholder?: string;
  readonly disabled?: boolean;
  readonly onChange: (value: string) => void;
  readonly 'aria-required'?: boolean;
  readonly 'aria-invalid'?: true;
  readonly 'aria-describedby'?: string;
}): ReactElement {
  return (
    <Select
      items={[...options]}
      value={options.some((option) => option.value === value) ? value : null}
      disabled={disabled}
      onValueChange={(next) => {
        if (typeof next === 'string') onChange(next);
      }}
    >
      <SelectTrigger
        {...trigger}
        // Without options the placeholder is the message, so it stays readable while dimmed.
        className={
          options.length ? 'w-full' : 'w-full data-placeholder:text-foreground'
        }
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent
        align='start'
        alignItemWithTrigger={false}
        // Focused itself while no option can be.
        className='outline-none'
      >
        {options.map((option) => (
          <SelectItem
            key={option.value}
            value={option.value}
            disabled={option.unavailable !== undefined}
          >
            <span className='grid whitespace-normal wrap-anywhere'>
              <span>{option.label}</span>
              {option.unavailable ? (
                <span className='text-xs'>{option.unavailable}</span>
              ) : null}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** One setting a source plugin declared, drawn as its type asks for. */
export function SettingField({
  id,
  field,
  value,
  disabled,
  lockedHint,
  problem,
  secretSaved,
  onChange,
}: {
  readonly id: string;
  readonly field: SettingFieldView;
  readonly value: unknown;
  readonly disabled: boolean;
  /** Why this field alone cannot be changed. */
  readonly lockedHint?: string;
  readonly problem?: string;
  readonly secretSaved: boolean;
  readonly onChange: (value: unknown) => void;
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const hint = [
    field.description,
    field.type === 'array' && !field.options ? t('form.onePerLine') : undefined,
    lockedHint,
  ]
    .filter(Boolean)
    .join(' ');
  if (field.type === 'boolean')
    return (
      <SwitchField
        id={id}
        label={field.label}
        hint={hint}
        problem={problem}
        checked={value === true}
        disabled={disabled}
        onChange={onChange}
      />
    );
  const common = {
    id,
    disabled,
    'aria-required': field.required,
    'aria-invalid': problem ? (true as const) : undefined,
    'aria-describedby': hint ? `${id}-hint` : undefined,
  };
  const text =
    typeof value === 'string' || typeof value === 'number' ? `${value}` : '';
  const { options } = field;
  return (
    <FormField
      id={id}
      label={field.label}
      required={field.required && !(field.secret && secretSaved)}
      hint={hint}
      problem={problem}
    >
      {options && field.type !== 'array' ? (
        <ChoiceSelect
          {...common}
          options={options}
          value={text}
          placeholder={field.placeholder ?? t('form.choose')}
          onChange={(next) =>
            onChange(field.type === 'number' ? Number(next) : next)
          }
        />
      ) : field.type === 'array' ? (
        <Textarea
          {...common}
          rows={3}
          placeholder={field.placeholder}
          value={Array.isArray(value) ? value.join('\n') : ''}
          onChange={(event) => onChange(event.target.value.split('\n'))}
        />
      ) : (
        <Input
          {...common}
          type={
            field.secret
              ? 'password'
              : field.type === 'number'
                ? 'number'
                : 'text'
          }
          autoComplete={field.secret ? 'new-password' : 'off'}
          placeholder={
            // A refused secret cannot be kept, such as after the server address changed.
            field.secret && secretSaved && !problem
              ? t('form.secretKept')
              : field.placeholder
          }
          value={text}
          onChange={(event) =>
            onChange(
              field.type === 'number' && event.target.value !== ''
                ? Number(event.target.value)
                : event.target.value,
            )
          }
        />
      )}
    </FormField>
  );
}
