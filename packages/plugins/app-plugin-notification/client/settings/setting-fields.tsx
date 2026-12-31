import { cn } from 'cn';
import { KeyRoundIcon } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';

import type { NotificationSettingFieldView } from '../../shared/settings.js';
import { Button } from '../components/ui/button.js';
import { Input } from '../components/ui/input.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select.js';
import { Switch } from '../components/ui/switch.js';
import { useNotificationText } from '../text.js';
import { generateP256PrivateKey, type SettingDraft } from './setting-values.js';

/** Units that follow the number typed before them; the unit the server sends fits only a plural. */
const COUNTED_UNITS: Readonly<Record<string, string>> = {
  'notification.logs.retentionDays': 'settings.runtime.days',
  'notification.retry.maxAttempts': 'settings.runtime.attempts',
  'notification.retry.intervalMs': 'settings.runtime.seconds',
};

/** The number a field holds, or 0 while it is empty or not a number, for choosing a plural form. */
function numberOf(value: string): number {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

/** One choice of an `OptionSelect`. */
export interface SelectOption {
  readonly value: string;
  readonly label: ReactNode;
}

/** A Select with its options as data, so its trigger shows the chosen option's label. `''` is a choice like any. */
export function OptionSelect({
  value,
  onValueChange,
  options,
  placeholder,
  disabled,
  className,
  id,
  ...labelling
}: {
  readonly value: string;
  readonly onValueChange: (value: string) => void;
  readonly options: readonly SelectOption[];
  readonly placeholder?: ReactNode;
  readonly disabled?: boolean;
  readonly className?: string;
  readonly id?: string;
  readonly 'aria-label'?: string;
  readonly 'aria-labelledby'?: string;
  readonly 'aria-describedby'?: string;
  readonly 'aria-invalid'?: boolean;
}): ReactElement {
  const chosen = options.some((option) => option.value === value);
  return (
    <Select
      items={options.map(({ value: item, label }) => ({ value: item, label }))}
      value={chosen ? value : null}
      disabled={disabled}
      onValueChange={(next) => {
        if (typeof next === 'string') onValueChange(next);
      }}
    >
      <SelectTrigger
        {...labelling}
        id={id}
        className={cn(
          'w-full font-normal',
          chosen && 'data-placeholder:text-foreground',
          className,
        )}
      >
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

/** The input of one setting, as its declaration asks for. */
export function SettingInput({
  field,
  value,
  onChange,
  id,
  disabled,
  invalid,
  describedBy,
  secretSet,
  options,
}: {
  readonly field: NotificationSettingFieldView;
  readonly value: SettingDraft;
  readonly onChange: (value: SettingDraft) => void;
  readonly id: string;
  readonly disabled?: boolean;
  readonly invalid?: boolean;
  readonly describedBy?: string;
  /** Whether a secret already has a value, which an empty field keeps. */
  readonly secretSet?: boolean;
  /** The choices of a select, when the form adds its own, such as "Default". */
  readonly options?: readonly SelectOption[];
}): ReactElement {
  const { t } = useNotificationText();
  const common = {
    id,
    disabled,
    'aria-invalid': invalid || undefined,
    'aria-describedby': describedBy,
  };
  if (field.input === 'readonly')
    return (
      <span id={id} aria-describedby={describedBy} className='break-all'>
        {typeof value === 'string' && value !== ''
          ? value
          : t('settings.form.useDefault')}
      </span>
    );
  if (field.input === 'switch')
    return (
      <Switch
        {...common}
        checked={value === true}
        onCheckedChange={(checked) => onChange(checked)}
      />
    );
  if (field.input === 'select')
    return (
      <OptionSelect
        {...common}
        value={typeof value === 'string' ? value : ''}
        onValueChange={onChange}
        options={
          options ??
          (field.options ?? []).map((option) => ({
            value: option.value,
            label: option.label,
          }))
        }
        // A choice that may be left empty reads as its default until one is picked.
        placeholder={
          options?.find((option) => option.value === '')?.label ??
          t('settings.form.choose')
        }
      />
    );
  if (field.input === 'rateLimit') {
    const limit =
      typeof value === 'object' ? value : { max: '', windowSeconds: '' };
    return (
      <span className='flex flex-wrap items-center gap-2'>
        <Input
          {...common}
          aria-label={`${field.label}, ${t('settings.runtime.requests')}`}
          className='w-24 tabular-nums'
          inputMode='numeric'
          autoComplete='off'
          value={limit.max}
          onChange={(event) => onChange({ ...limit, max: event.target.value })}
        />
        <span className='text-muted-foreground'>
          {t('settings.runtime.requestsPer', { count: numberOf(limit.max) })}
        </span>
        <Input
          {...common}
          id={`${id}-window`}
          aria-label={`${field.label}, ${t('settings.runtime.window')}`}
          className='w-24 tabular-nums'
          inputMode='numeric'
          autoComplete='off'
          value={limit.windowSeconds}
          onChange={(event) =>
            onChange({ ...limit, windowSeconds: event.target.value })
          }
        />
        <span className='text-muted-foreground'>
          {t('settings.runtime.seconds', {
            count: numberOf(limit.windowSeconds),
          })}
        </span>
      </span>
    );
  }
  const text = typeof value === 'string' ? value : '';
  if (field.input === 'number')
    return (
      <span className='flex items-center gap-2'>
        <Input
          {...common}
          className='w-28 tabular-nums'
          inputMode='numeric'
          autoComplete='off'
          placeholder={field.placeholder}
          value={text}
          onChange={(event) => onChange(event.target.value)}
        />
        {field.unit ? (
          <span className='text-muted-foreground'>
            {Object.hasOwn(COUNTED_UNITS, field.key)
              ? t(COUNTED_UNITS[field.key], { count: numberOf(text) })
              : field.unit}
          </span>
        ) : null}
      </span>
    );
  const secret = field.input === 'secret';
  const input = (
    <Input
      {...common}
      type={secret ? 'password' : 'text'}
      autoComplete={secret ? 'new-password' : 'off'}
      placeholder={
        secret
          ? secretSet
            ? // "Unchanged" only means something to someone who can type a new one.
              t(disabled ? 'channels.config.set' : 'settings.form.keepSecret')
            : (field.placeholder ?? t('settings.form.notSet'))
          : field.placeholder
      }
      value={text}
      onChange={(event) => onChange(event.target.value)}
    />
  );
  if (!field.generate) return input;
  return (
    <span className='flex w-full min-w-0 flex-wrap gap-2 sm:flex-nowrap'>
      {input}
      <Button
        type='button'
        variant='outline'
        disabled={disabled}
        onClick={() => {
          void generateP256PrivateKey().then(onChange, () => undefined);
        }}
      >
        <KeyRoundIcon aria-hidden />
        {t('settings.form.generate')}
      </Button>
    </span>
  );
}
