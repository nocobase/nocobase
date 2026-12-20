import { ClockIcon } from 'lucide-react';
import type { ReactElement } from 'react';

import { Button } from '#components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '#components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#components/ui/select';
import { useApprovalFlowsTranslation } from '#lib/i18n';

const minutes = Array.from({ length: 60 }, (_, index) =>
  String(index).padStart(2, '0'),
);
const hours = minutes.slice(0, 24);

function TimePart({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string | null;
  options: readonly string[];
  onChange: (value: string) => void;
}): ReactElement {
  return (
    <Select value={value} onValueChange={(next) => next && onChange(next)}>
      <SelectTrigger className='w-full tabular-nums' aria-label={label}>
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} className='max-h-48 min-w-0'>
        {options.map((option) => (
          <SelectItem key={option} value={option}>
            {option}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function TimeControl({
  id,
  value,
  invalid,
  disabled = false,
  canClear = true,
  placeholder,
  onChange,
}: {
  id?: string;
  value: string;
  invalid: boolean;
  disabled?: boolean;
  canClear?: boolean;
  placeholder?: string | undefined;
  onChange: (value: string) => void;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const [hour, minute, seconds] = value.split(':');
  const suffix = seconds === undefined ? '' : ':' + seconds;
  const timeLabel = t('admin.fieldDesigner.kind.time');

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            id={id}
            type='button'
            variant='outline'
            disabled={disabled}
            aria-label={id ? undefined : timeLabel}
            aria-invalid={invalid}
            className='min-w-0 justify-start font-normal tabular-nums'
          />
        }
      >
        <ClockIcon aria-hidden />
        <span className='truncate'>{value || (placeholder ?? timeLabel)}</span>
      </PopoverTrigger>
      <PopoverContent
        align='start'
        aria-label={timeLabel}
        className='w-48 gap-2 p-2'
      >
        <div className='grid grid-cols-2 gap-2'>
          <TimePart
            label={t('timeControl.hour')}
            value={hour || null}
            options={hours}
            onChange={(next) =>
              onChange(next + ':' + (minute ?? '00') + suffix)
            }
          />
          <TimePart
            label={t('timeControl.minute')}
            value={minute ?? null}
            options={minutes}
            onChange={(next) => onChange((hour || '00') + ':' + next + suffix)}
          />
        </div>
        {canClear && value ? (
          <Button variant='ghost' size='sm' onClick={() => onChange('')}>
            {t('admin.layout.clear')}
          </Button>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}
