import { useLocale } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';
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

import { Calendar } from '#components/ui/calendar';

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

/** One day in the interface language, focused when it appears. */
export default function LocalizedCalendar({
  selected,
  onSelect,
}: {
  selected: Date | undefined;
  onSelect: (day?: Date) => void;
}): ReactElement {
  const { locale } = useLocale();
  return (
    <Calendar
      mode='single'
      autoFocus
      locale={locales[locale as keyof typeof locales] ?? enUS}
      selected={selected}
      defaultMonth={selected}
      onSelect={onSelect}
    />
  );
}
