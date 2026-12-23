import { useLocale } from '@nocobase/i18n/client';
import { CalendarIcon } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import {
  de,
  enUS,
  es,
  fr,
  id,
  ja,
  ko,
  ptBR,
  ru,
  vi,
  zhCN,
  zhTW,
} from 'react-day-picker/locale';

import { Button } from '#components/ui/button';
import { Calendar } from '#components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '#components/ui/popover';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import { TimeControl } from './time-control.js';

const locales = {
  'de-DE': de,
  'en-US': enUS,
  'es-ES': es,
  'fr-FR': fr,
  'id-ID': id,
  'ja-JP': ja,
  'ko-KR': ko,
  'pt-BR': ptBR,
  'ru-RU': ru,
  'vi-VN': vi,
  'zh-CN': zhCN,
  'zh-TW': zhTW,
};

function dayKey(date: Date): string {
  return [
    String(date.getFullYear()).padStart(4, '0'),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

export function DateControl({
  id,
  value,
  withTime,
  invalid,
  placeholder,
  onChange,
}: {
  id: string;
  /** A date or local date-time in ISO notation. */
  value: string;
  withTime: boolean;
  invalid: boolean;
  placeholder?: string | undefined;
  onChange: (raw: string) => void;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const { locale } = useLocale();
  const [open, setOpen] = useState(false);
  const [day, time = '00:00'] = value.split('T');
  const date = day ? new Date(day + 'T12:00:00') : undefined;
  const selected = date && Number.isFinite(date.getTime()) ? date : undefined;
  const select = (next?: Date) => {
    setOpen(false);
    onChange(next ? dayKey(next) + (withTime ? 'T' + time : '') : '');
  };

  return (
    <div className='flex min-w-0 flex-wrap gap-2'>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button
              id={id}
              variant='outline'
              aria-invalid={invalid}
              className='min-w-0 flex-1 justify-start font-normal'
            />
          }
        >
          <CalendarIcon aria-hidden />
          <span className='truncate'>
            {selected
              ? new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(
                  selected,
                )
              : (placeholder ?? t('admin.fieldDesigner.kind.date'))}
          </span>
        </PopoverTrigger>
        <PopoverContent align='start' className='w-auto max-w-full p-0'>
          <Calendar
            mode='single'
            autoFocus
            locale={locales[locale as keyof typeof locales] ?? enUS}
            selected={selected}
            defaultMonth={selected}
            onSelect={select}
          />
          {selected ? (
            <div className='border-t p-2'>
              <Button
                variant='ghost'
                size='sm'
                className='w-full'
                onClick={() => select()}
              >
                {t('admin.layout.clear')}
              </Button>
            </div>
          ) : null}
        </PopoverContent>
      </Popover>
      {withTime ? (
        <TimeControl
          invalid={invalid}
          disabled={!selected}
          canClear={false}
          value={selected ? time.slice(0, 5) : ''}
          onChange={(next) => onChange(day + 'T' + next)}
        />
      ) : null}
    </div>
  );
}
