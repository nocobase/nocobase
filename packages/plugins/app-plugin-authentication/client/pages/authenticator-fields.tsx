import { InfoIcon, TriangleAlertIcon } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';

import { Input } from '../components/ui/input.js';
import { Label } from '../components/ui/label.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select.js';
import { Switch } from '../components/ui/switch.js';
import type { AuthenticatorFieldView } from '../settings/authenticators.js';
import { useAuthenticationTranslation } from './i18n.js';

const NOTICE_TONES = {
  warning:
    'border-(--status-warning)/30 bg-(--status-warning-background) text-(--status-warning)',
  info: 'bg-muted/40 text-muted-foreground',
} as const;

/** What the reader should know about the settings below it. */
export function Notice({
  tone,
  children,
}: {
  readonly tone: keyof typeof NOTICE_TONES;
  readonly children: ReactNode;
}): ReactElement {
  const Icon = tone === 'info' ? InfoIcon : TriangleAlertIcon;
  return (
    <div
      role='note'
      className={`flex items-start gap-2 rounded-lg border px-4 py-2.5 text-sm ${NOTICE_TONES[tone]}`}
    >
      <Icon aria-hidden className='mt-0.5 size-4 shrink-0' />
      <span className='min-w-0 break-words'>{children}</span>
    </div>
  );
}

/** An input with its label, hint and problem. */
export function FormField({
  id,
  label,
  required = false,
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
    <div className='grid gap-1.5'>
      <Label htmlFor={id} required={required}>
        {label}
      </Label>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className='text-xs text-muted-foreground'>
          {hint}
        </p>
      ) : null}
      {problem ? (
        <p role='alert' className='text-xs text-destructive'>
          {problem}
        </p>
      ) : null}
    </div>
  );
}

/** One setting, drawn as its type asks for. */
export function SettingField({
  id,
  field,
  value,
  onChange,
  disabled,
  locked,
  problem,
  secretSet,
}: {
  readonly id: string;
  readonly field: AuthenticatorFieldView;
  readonly value: unknown;
  readonly onChange: (value: unknown) => void;
  readonly disabled: boolean;
  /** The deployment sets this field, so it cannot be changed here. */
  readonly locked: boolean;
  readonly problem?: string;
  readonly secretSet: boolean;
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  const hint = [
    field.description,
    locked ? t('authenticatorUi.form.locked') : undefined,
  ]
    .filter(Boolean)
    .join(' ');
  const common = {
    id,
    disabled,
    'aria-invalid': problem ? (true as const) : undefined,
    'aria-describedby': hint ? `${id}-hint` : undefined,
  };
  if (field.type === 'boolean')
    return (
      <div className='flex items-start gap-3'>
        <Switch
          {...common}
          checked={value === true}
          onCheckedChange={(checked) => onChange(checked)}
        />
        <div className='grid gap-1'>
          <Label htmlFor={id}>{field.label}</Label>
          {hint ? (
            <p id={`${id}-hint`} className='text-xs text-muted-foreground'>
              {hint}
            </p>
          ) : null}
        </div>
      </div>
    );
  const text =
    typeof value === 'string' || typeof value === 'number' ? `${value}` : '';
  return (
    <FormField
      id={id}
      label={field.label}
      required={field.required && !disabled && !(field.secret && secretSet)}
      hint={
        field.type === 'array'
          ? [hint, t('authenticatorUi.form.onePerLine')]
              .filter(Boolean)
              .join(' ')
          : hint
      }
      problem={problem}
    >
      {field.options ? (
        <OptionSelect
          {...common}
          options={field.options}
          value={text}
          placeholder={t('authenticatorUi.form.choose')}
          onChange={onChange}
        />
      ) : field.type === 'array' ? (
        <textarea
          {...common}
          rows={3}
          className='w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm dark:bg-input/30'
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
            field.secret && secretSet
              ? t('authenticatorUi.form.keepSecret')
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

export function OptionSelect({
  options,
  value,
  placeholder,
  onChange,
  disabled,
  ...trigger
}: {
  readonly id: string;
  readonly options: readonly {
    readonly value: string;
    readonly label: string;
  }[];
  readonly value: string;
  readonly placeholder?: string;
  readonly onChange: (value: string) => void;
  readonly disabled?: boolean;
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
      <SelectTrigger {...trigger} className='w-full font-normal'>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
