/**
 * The building blocks of a step's settings in the designer's node panel (ui.md 5.5): sections, labelled rows, hints,
 * switches with what they do, choice cards and selects. The community version page shows settings read-only with
 * them, and Approvals Pro builds its editable settings from the same blocks.
 */
import { cn } from 'cn';
import { Info, TriangleAlert } from 'lucide-react';
import { useId, type ReactElement, type ReactNode } from 'react';

import { Label } from '#components/ui/label';
import { RadioGroup, RadioGroupItem } from '#components/ui/radio-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#components/ui/select';
import { Switch } from '#components/ui/switch';

export function Section({
  title,
  aside,
  children,
}: {
  title: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
}): ReactElement {
  return (
    <section className='grid gap-2.5'>
      <h3 className='flex items-center gap-2 text-xs font-semibold text-muted-foreground'>
        {title}
        {aside}
      </h3>
      {children}
    </section>
  );
}

export function Row({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: ReactNode;
  htmlFor?: string;
  hint?: ReactNode;
  children: ReactNode;
}): ReactElement {
  return (
    <div className='grid gap-1.5'>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint ? <p className='text-xs text-muted-foreground'>{hint}</p> : null}
    </div>
  );
}

export function Hint({
  children,
  tone,
}: {
  children: ReactNode;
  tone?: 'warning';
}): ReactElement {
  const Icon = tone === 'warning' ? TriangleAlert : Info;
  return (
    <p
      className={cn(
        'flex gap-2 text-xs text-muted-foreground',
        tone === 'warning' && 'text-(--status-warning)',
      )}
    >
      <Icon aria-hidden className='mt-px size-3.5 shrink-0' />
      <span>{children}</span>
    </p>
  );
}

/** A switch with its label and what it does; rows separated by lines, settings nested under one. */
export function Toggle({
  label,
  hint,
  checked,
  onChange,
  disabled,
  children,
}: {
  label: ReactNode;
  hint?: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled: boolean;
  /** Shown under the switch while it is on. */
  children?: ReactNode;
}): ReactElement {
  const id = useId();
  return (
    <div className='py-2.5 [&+&]:border-t'>
      <div className='flex items-start gap-3'>
        <div className='min-w-0 flex-1 space-y-0.5'>
          <Label htmlFor={id} className='font-medium'>
            {label}
          </Label>
          {hint ? (
            <p className='text-xs text-muted-foreground'>{hint}</p>
          ) : null}
        </div>
        <Switch
          id={id}
          className='mt-0.5'
          checked={checked}
          disabled={disabled}
          onCheckedChange={(next) => onChange(next)}
        />
      </div>
      {checked && children ? (
        <div className='mt-2 grid gap-2 rounded-lg bg-muted px-3 py-2.5'>
          {children}
        </div>
      ) : null}
    </div>
  );
}

export function Toggles({ children }: { children: ReactNode }): ReactElement {
  return <div className='-my-2.5 grid'>{children}</div>;
}

/** Settings nobody can change here, each with what it does and its value. */
export function Facts({
  children,
}: {
  readonly children: ReactNode;
}): ReactElement {
  return <dl className='-my-2.5 grid'>{children}</dl>;
}

export function Fact({
  label,
  hint,
  value,
}: {
  readonly label: ReactNode;
  readonly hint?: ReactNode;
  readonly value: ReactNode;
}): ReactElement {
  return (
    <div className='flex items-start justify-between gap-4 py-2.5 text-sm [&+&]:border-t'>
      <dt className='min-w-0 flex-1 space-y-0.5'>
        <span className='block'>{label}</span>
        {hint ? (
          <span className='block text-xs text-muted-foreground'>{hint}</span>
        ) : null}
      </dt>
      <dd className='max-w-[60%] text-right font-medium break-words'>
        {value}
      </dd>
    </div>
  );
}

/** Choices as cards with what each one means. */
export function RadioCards<T extends string>({
  label,
  value,
  options,
  onChange,
  disabled,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: string; hint?: string }[];
  onChange: (value: T) => void;
  disabled: boolean;
}): ReactElement {
  const id = useId();
  return (
    <RadioGroup
      aria-label={label}
      value={value}
      disabled={disabled}
      onValueChange={(next) => onChange(next as T)}
      className='grid-cols-2 gap-1.5 max-md:grid-cols-1'
    >
      {options.map((option) => (
        <label
          key={option.value}
          htmlFor={`${id}-${option.value}`}
          data-on={option.value === value}
          className='flex cursor-pointer items-start gap-2.5 rounded-lg border border-input bg-card px-3 py-2.5 data-[on=true]:border-primary data-[on=true]:bg-accent/60'
        >
          <RadioGroupItem
            id={`${id}-${option.value}`}
            value={option.value}
            className='mt-0.5'
          />
          <span className='min-w-0'>
            <span className='block text-sm font-medium'>{option.label}</span>
            {option.hint ? (
              <span className='block text-xs text-muted-foreground'>
                {option.hint}
              </span>
            ) : null}
          </span>
        </label>
      ))}
    </RadioGroup>
  );
}

export function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
  disabled,
}: {
  label: ReactNode;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
  disabled: boolean;
}): ReactElement {
  const id = useId();
  return (
    <Row label={label} htmlFor={id}>
      <Select
        value={value}
        disabled={disabled}
        onValueChange={(next) => onChange(next as T)}
      >
        <SelectTrigger id={id} className='w-full'>
          <SelectValue>
            {options.find((option) => option.value === value)?.label}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Row>
  );
}
