import { useLocale } from '@nocobase/i18n/client';
import { useMemo } from 'react';

export interface DateFormat {
  /** A date in the interface language, or "—" for a missing or invalid value. */
  readonly date: (iso: string | null | undefined) => string;
  /** A date and time in the interface language, or "—". */
  readonly dateTime: (iso: string | null | undefined) => string;
}

function parse(iso: string | null | undefined): Date | undefined {
  if (!iso) return undefined;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/** Date formatting that follows the interface language. */
export function useDateFormat(): DateFormat {
  const { locale } = useLocale();
  return useMemo(() => {
    const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });
    const dateTime = new Intl.DateTimeFormat(locale, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
    return {
      date: (iso) => {
        const value = parse(iso);
        return value ? date.format(value) : '—';
      },
      dateTime: (iso) => {
        const value = parse(iso);
        return value ? dateTime.format(value) : '—';
      },
    };
  }, [locale]);
}
