import type { ReactElement } from 'react';

import type {
  DiskFieldDescription,
  DiskFieldValue,
} from '../../../shared/storage.js';
import { Button } from '../../components/ui/button.js';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '../../components/ui/field.js';
import { Input } from '../../components/ui/input.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select.js';
import { Switch } from '../../components/ui/switch.js';
import type { Translate } from './disk-text.js';

/** One setting of a disk, rendered from what its driver says about it. */
export function DiskField({
  field,
  id,
  value,
  onChange,
  disabled,
  note,
  error,
  secretSet,
  t,
}: {
  readonly field: DiskFieldDescription;
  readonly id: string;
  readonly value: DiskFieldValue | null;
  readonly onChange: (value: DiskFieldValue | null) => void;
  readonly disabled: boolean;
  /** Why the field cannot be changed. */
  readonly note?: string;
  readonly error?: string;
  /** Whether a credential is saved, which an empty input keeps. */
  readonly secretSet: boolean;
  readonly t: Translate;
}): ReactElement {
  const errorId = `${id}-error`;
  const descriptionId = `${id}-description`;
  const description = [field.description, note].filter(Boolean).join(' ');
  const control = {
    id,
    disabled,
    'aria-invalid': error ? true : undefined,
    'aria-describedby':
      [description && descriptionId, error && errorId]
        .filter(Boolean)
        .join(' ') || undefined,
  };
  const help = (
    <>
      {description ? (
        <FieldDescription id={descriptionId}>{description}</FieldDescription>
      ) : null}
      {error ? <FieldError id={errorId}>{error}</FieldError> : null}
    </>
  );
  if (field.type === 'boolean')
    return (
      <Field
        className='flex-row items-start gap-3 *:w-auto'
        data-invalid={error ? true : undefined}
      >
        <Switch
          {...control}
          checked={value === true}
          onCheckedChange={(checked) => onChange(checked)}
        />
        <div className='grid min-w-0 flex-1 gap-1'>
          <FieldLabel htmlFor={id}>{field.label}</FieldLabel>
          {help}
        </div>
      </Field>
    );
  const text = value === null ? '' : String(value);
  const kept = field.secret && secretSet;
  const chosen = field.options?.find((option) => option.value === text);
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id} required={field.required && !kept && !note}>
        {field.label}
      </FieldLabel>
      {field.options ? (
        <Select
          items={field.options.map((option) => ({ ...option }))}
          value={text}
          disabled={disabled}
          onValueChange={(next) => {
            if (typeof next === 'string') onChange(next);
          }}
        >
          <SelectTrigger
            {...control}
            className='w-full font-normal data-placeholder:text-foreground'
          >
            {/* An empty value is a choice too, which the select itself would show as nothing chosen. */}
            <SelectValue placeholder={t('storage.form.choose')}>
              {chosen?.label}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {field.options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : field.type === 'number' ? (
        <span className='flex items-center gap-2'>
          <Input
            {...control}
            className='w-32 tabular-nums'
            inputMode='numeric'
            autoComplete='off'
            placeholder={
              field.placeholder ??
              (field.default === null ? undefined : String(field.default))
            }
            value={text}
            onChange={(event) => onChange(event.target.value)}
          />
          {field.unit ? (
            <span className='text-muted-foreground'>{field.unit}</span>
          ) : null}
        </span>
      ) : (
        <span className='flex min-w-0 items-center gap-2'>
          <Input
            {...control}
            disabled={disabled || (kept && value === null)}
            type={field.secret ? 'password' : 'text'}
            autoComplete={field.secret ? 'new-password' : 'off'}
            spellCheck={false}
            placeholder={
              kept
                ? t(
                    value === null
                      ? 'storage.form.secretRemoved'
                      : 'storage.form.secretSet',
                  )
                : (field.placeholder ?? undefined)
            }
            value={text}
            onChange={(event) => onChange(event.target.value)}
          />
          {kept && !field.required && !disabled ? (
            // An empty input keeps the saved credential, so removing it needs a control of its own.
            <Button
              type='button'
              variant='outline'
              aria-label={t(
                value === null
                  ? 'storage.form.keepSecretOf'
                  : 'storage.form.removeSecretOf',
                { field: field.label },
              )}
              onClick={() => onChange(value === null ? '' : null)}
            >
              {t(
                value === null
                  ? 'storage.form.keepSecret'
                  : 'storage.form.removeSecret',
              )}
            </Button>
          ) : null}
        </span>
      )}
      {help}
    </Field>
  );
}
