import { useTranslation } from '@nocobase/i18n/client';
import { format, parseISO } from 'date-fns';
import { CalendarDays } from 'lucide-react';
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type ComponentType,
  type ReactElement,
  type Ref,
} from 'react';

import { mailCalendarLocale } from '../lib/mail-calendar-locale.js';
import {
  defaultScheduleTime,
  isPastDay,
  joinSchedule,
  splitSchedule,
  type MailScheduleParts,
} from '../lib/mail-schedule.js';
import { MAIL_PLUGIN_NS } from '../namespace.js';
import { Button } from './ui/button.js';
import { Calendar, CalendarDayButton } from './ui/calendar.js';
import { Field, FieldError } from './ui/field.js';
import { Input } from './ui/input.js';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover.js';

type DayButtonProps = ComponentProps<typeof CalendarDayButton>;
// Its remaining props, `ref` included (a plain prop in React 19), reach the underlying Button.
const CalendarDayButtonWithRef = CalendarDayButton as ComponentType<
  DayButtonProps & { readonly ref: Ref<HTMLButtonElement> }
>;

/** The calendar's own day button attaches no ref, so arrow keys would leave the browser's focus behind. */
function FocusedDayButton(props: DayButtonProps): ReactElement {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (props.modifiers.focused) ref.current?.focus();
  }, [props.modifiers.focused]);
  return <CalendarDayButtonWithRef {...props} ref={ref} />;
}

/**
 * When a message is sent: a day from a calendar and a time, reported as one local `yyyy-MM-ddTHH:mm`, or as an empty
 * string while either is missing.
 */
export function MailScheduleField({
  label,
  value,
  onChange,
  disabled = false,
  error,
}: {
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly disabled?: boolean;
  readonly error?: string;
}): ReactElement {
  const { t, i18n } = useTranslation(MAIL_PLUGIN_NS);
  const id = useId();
  const locale = mailCalendarLocale(i18n.language);
  const calendarRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  // Half of a send time has no `value` yet, so the parts are kept here until `value` changes from outside.
  const [known, setKnown] = useState(value);
  const [parts, setParts] = useState(() => splitSchedule(value));
  if (known !== value) {
    setKnown(value);
    setParts(splitSchedule(value));
  }
  const update = (next: MailScheduleParts): void => {
    const joined = joinSchedule(next);
    setParts(next);
    setKnown(joined);
    if (joined !== value) onChange(joined);
  };
  const day = parts.date ? parseISO(parts.date) : undefined;
  const described = {
    'aria-invalid': Boolean(error) || undefined,
    'aria-describedby': error ? `${id}-error` : undefined,
  };
  return (
    <Field aria-labelledby={`${id}-label`}>
      <span id={`${id}-label`} className='text-sm font-medium'>
        {label}
      </span>
      <div className='flex flex-wrap gap-2'>
        <Popover
          open={open && !disabled}
          onOpenChange={(next) => setOpen(next && !disabled)}
        >
          <PopoverTrigger
            render={<Button disabled={disabled} variant='outline' />}
            {...described}
            aria-labelledby={`${id}-label ${id}-date`}
            className='min-w-44 flex-1 justify-start font-normal data-[empty=true]:text-muted-foreground'
            data-empty={!day}
            id={`${id}-date`}
          >
            <CalendarDays aria-hidden='true' />
            {day
              ? format(day, 'PPP', { locale })
              : t('settings.initialSync.pickDate', {
                  defaultValue: 'Pick a date',
                })}
          </PopoverTrigger>
          <PopoverContent
            align='start'
            className='w-auto p-0'
            // Start on the calendar's one tabbable day, so arrow keys move between days.
            initialFocus={() =>
              calendarRef.current?.querySelector<HTMLElement>(
                '[role=grid] button[tabindex="0"]',
              ) ?? true
            }
          >
            <div ref={calendarRef}>
              <Calendar
                mode='single'
                required
                components={{ DayButton: FocusedDayButton }}
                defaultMonth={day}
                disabled={isPastDay}
                locale={locale}
                onSelect={(next: Date) => {
                  update({
                    date: format(next, 'yyyy-MM-dd'),
                    time: parts.time || defaultScheduleTime(next),
                  });
                  setOpen(false);
                }}
                selected={day}
              />
            </div>
          </PopoverContent>
        </Popover>
        <Input
          {...described}
          aria-label={t('workspace.scheduledTime', { defaultValue: 'Time' })}
          className='w-32'
          disabled={disabled}
          onChange={(event) => update({ ...parts, time: event.target.value })}
          type='time'
          value={parts.time}
        />
      </div>
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </Field>
  );
}
