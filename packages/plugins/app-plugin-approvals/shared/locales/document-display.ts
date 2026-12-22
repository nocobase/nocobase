import enUS from './document-display.en-US.js';
import zhCN from './document-display.zh-CN.js';
import zhTW from './document-display.zh-TW.js';
import jaJP from './document-display.ja-JP.js';
import deDE from './document-display.de-DE.js';
import esES from './document-display.es-ES.js';
import frFR from './document-display.fr-FR.js';
import idID from './document-display.id-ID.js';
import ptBR from './document-display.pt-BR.js';
import viVN from './document-display.vi-VN.js';
import koKR from './document-display.ko-KR.js';
import ruRU from './document-display.ru-RU.js';
import type { DocumentDisplay } from './document-display.en-US.js';

const displays: Readonly<Record<string, DocumentDisplay>> = {
  'en-US': enUS,
  'zh-CN': zhCN,
  'zh-TW': zhTW,
  'ja-JP': jaJP,
  'de-DE': deDE,
  'es-ES': esES,
  'fr-FR': frFR,
  'id-ID': idID,
  'pt-BR': ptBR,
  'vi-VN': viVN,
  'ko-KR': koKR,
  'ru-RU': ruRU,
};

/** The status and yes/no texts of a language, for text composed outside the locale resources. */
export const documentDisplay = (locale: string): DocumentDisplay =>
  displays[locale] ?? enUS;
