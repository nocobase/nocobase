import { useState, type ReactElement } from 'react';
import { CalendarDays } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { useTranslation } from '@nocobase/i18n/client';
import { mailCalendarLocale } from '../lib/mail-calendar-locale.js';
import { MAIL_PLUGIN_NS } from '../namespace.js';
import { MailCalendar } from './mail-calendar.js';
import { Button } from './ui/button.js';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover.js';

export interface MailSyncPolicyValue {
  readonly receivedAfter: string;
}

export interface MailSyncPolicyFieldsProps {
  readonly value: MailSyncPolicyValue;
  readonly labels: {
    readonly receivedAfter: string;
  };
  readonly disabled?: boolean;
  readonly onChange: (value: MailSyncPolicyValue) => void;
}

export function MailSyncPolicyFields({
  value,
  labels,
  disabled = false,
  onChange,
}: MailSyncPolicyFieldsProps): ReactElement {
  const { t, i18n } = useTranslation(MAIL_PLUGIN_NS);
  const [open, setOpen] = useState(false);
  const locale = mailCalendarLocale(i18n.language);
  const selected = value.receivedAfter
    ? parseISO(value.receivedAfter)
    : undefined;

  return (
    <div className='grid gap-2 text-sm font-medium'>
      <span>{labels.receivedAfter}</span>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={<Button variant='outline' disabled={disabled} />}
          className='w-full justify-start text-left font-normal'
          aria-label={labels.receivedAfter}
        >
          <CalendarDays aria-hidden='true' />
          {selected ? (
            format(selected, 'PPP', { locale })
          ) : (
            <span className='text-muted-foreground'>
              {t('settings.initialSync.pickDate', {
                defaultValue: 'Pick a date',
              })}
            </span>
          )}
        </PopoverTrigger>
        <PopoverContent align='start' className='w-auto p-0'>
          <MailCalendar
            mode='single'
            required
            defaultMonth={selected}
            locale={locale}
            selected={selected}
            onSelect={(date: Date) => {
              onChange({ ...value, receivedAfter: format(date, 'yyyy-MM-dd') });
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}
