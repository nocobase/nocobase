import { describe, expect, it } from 'vitest';

import {
  describeLocale,
  getLocaleDirection,
  getLocaleDisplayName,
  getLocaleLabel,
  parseAcceptLanguage,
  resolveSupportedLocale,
} from '../src/core/locales.js';

describe('getLocaleDirection', () => {
  it('reports right-to-left languages', () => {
    expect(getLocaleDirection('ar-EG')).toBe('rtl');
    expect(getLocaleDirection('he')).toBe('rtl');
  });

  it('reports everything else as left-to-right', () => {
    expect(getLocaleDirection('en-US')).toBe('ltr');
    expect(getLocaleDirection('zh-CN')).toBe('ltr');
  });

  it('does not mistake a language that merely starts with those letters', () => {
    // 'her' and 'urd' are not the RTL codes 'he' and 'ur'.
    expect(getLocaleDirection('her')).toBe('ltr');
    expect(getLocaleDirection('urd-Latn')).toBe('ltr');
  });
});

describe('resolveSupportedLocale', () => {
  const supported = ['en-US', 'zh-CN'];

  it('matches exactly, ignoring case', () => {
    expect(resolveSupportedLocale('zh-cn', supported)).toBe('zh-CN');
  });

  it('matches on the language subtag alone', () => {
    expect(resolveSupportedLocale('zh', supported)).toBe('zh-CN');
    expect(resolveSupportedLocale('zh-Hans-CN', supported)).toBe('zh-CN');
  });

  it('keeps the Chinese script when both Simplified and Traditional are offered', () => {
    const both = ['en-US', 'zh-CN', 'zh-TW'];
    expect(resolveSupportedLocale('zh-HK', both)).toBe('zh-TW');
    expect(resolveSupportedLocale('zh-Hant-TW', both)).toBe('zh-TW');
    expect(resolveSupportedLocale('zh-Hant', both)).toBe('zh-TW');
    expect(resolveSupportedLocale('zh-Hans-TW', both)).toBe('zh-CN');
    expect(resolveSupportedLocale('zh-SG', both)).toBe('zh-CN');
    expect(resolveSupportedLocale('zh', both)).toBe('zh-CN');
    expect(resolveSupportedLocale('zh-HK', supported)).toBe('zh-CN');
  });

  it('returns undefined when nothing matches', () => {
    expect(resolveSupportedLocale('fr-FR', supported)).toBeUndefined();
    expect(resolveSupportedLocale(undefined, supported)).toBeUndefined();
  });
});

describe('parseAcceptLanguage', () => {
  it('orders entries by quality, most preferred first', () => {
    expect(parseAcceptLanguage('en-US;q=0.8,zh-CN;q=0.9,fr;q=0.1')).toEqual([
      'zh-CN',
      'en-US',
      'fr',
    ]);
  });

  it('treats an entry without a quality as most preferred', () => {
    expect(parseAcceptLanguage('zh-CN,en-US;q=0.9')).toEqual([
      'zh-CN',
      'en-US',
    ]);
  });

  it('drops entries the client explicitly refuses', () => {
    expect(parseAcceptLanguage('zh-CN,en-US;q=0')).toEqual(['zh-CN']);
  });

  it('drops the wildcard', () => {
    expect(parseAcceptLanguage('zh-CN,*')).toEqual(['zh-CN']);
  });

  it('returns nothing for a missing or empty header', () => {
    expect(parseAcceptLanguage(undefined)).toEqual([]);
    expect(parseAcceptLanguage('')).toEqual([]);
  });
});

describe('getLocaleLabel', () => {
  const shipped = {
    'en-US': 'English',
    'zh-CN': '简体中文',
    'zh-TW': '繁體中文',
    'ja-JP': '日本語',
    'ko-KR': '한국어',
    'de-DE': 'Deutsch',
    'fr-FR': 'Français',
    'es-ES': 'Español',
    'pt-BR': 'Português',
    'ru-RU': 'Русский',
    'id-ID': 'Bahasa Indonesia',
    'vi-VN': 'Tiếng Việt',
  };

  it.each(Object.entries(shipped))(
    'gives %s its fixed name, alone or beside the others',
    (locale, label) => {
      expect(getLocaleLabel(locale)).toBe(label);
      expect(getLocaleLabel(locale, Object.keys(shipped))).toBe(label);
    },
  );

  it('names any other locale in its own language, without the region', () => {
    expect(getLocaleLabel('it-IT', ['en-US', 'it-IT'])).toBe('italiano');
  });

  it('keeps the region of another locale that shares its language', () => {
    expect(getLocaleLabel('pt-PT', ['pt-BR', 'pt-PT'])).toBe(
      'português europeu',
    );
    expect(getLocaleLabel('pt-PT', ['en-US', 'pt-PT'])).toBe('português');
  });

  it('returns a code it cannot name', () => {
    expect(getLocaleLabel('not_a_locale')).toBe('not_a_locale');
  });
});

describe('describeLocale', () => {
  it('prefers the label the caller gives over the fixed name', () => {
    expect(describeLocale('zh-CN', '中文').label).toBe('中文');
    expect(describeLocale('zh-CN').label).toBe('简体中文');
  });
});

describe('getLocaleDisplayName', () => {
  it('tells the two Chinese locales apart by script', () => {
    expect(getLocaleDisplayName('zh-CN', 'en-US')).toBe('Simplified Chinese');
    expect(getLocaleDisplayName('zh-TW', 'en-US')).toBe('Traditional Chinese');
    expect(getLocaleDisplayName('zh-CN', 'zh-CN')).toBe('简体中文');
    expect(getLocaleDisplayName('zh-TW', 'zh-CN')).toBe('繁体中文');
  });

  it('names other locales in the display language, or by their code', () => {
    expect(getLocaleDisplayName('fr-CA', 'en-US')).toBe('Canadian French');
    expect(getLocaleDisplayName('not_a_locale', 'en-US')).toBe('not_a_locale');
  });
});
