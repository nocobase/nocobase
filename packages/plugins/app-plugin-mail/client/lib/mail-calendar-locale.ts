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

const CALENDAR_LOCALES: Readonly<Record<string, typeof enUS>> = {
  'en-US': enUS,
  'zh-CN': zhCN,
  'zh-TW': zhTW,
  'ja-JP': ja,
  'es-ES': es,
  'pt-BR': ptBR,
  'fr-FR': fr,
  'de-DE': de,
  'vi-VN': vi,
  'id-ID': id,
  'ko-KR': ko,
  'ru-RU': ru,
};

/** The calendar's locale for an interface language, for month names, the first day of the week and date formats. */
export function mailCalendarLocale(language: string | undefined): typeof enUS {
  return CALENDAR_LOCALES[language ?? 'en-US'] ?? enUS;
}
