import { useTranslation } from '@nocobase/i18n/client';

/**
 * The space between a sentence and a link or button inside it: none in Chinese and Japanese, which do not separate
 * words, so a link opening with a corner bracket (「…」) does not get a stray space before it.
 */
export function useWordSpace(): string {
  const { i18n } = useTranslation('@nocobase/app-plugin-agents');
  return /^(zh|ja)\b/iu.test(i18n.language ?? '') ? '' : ' ';
}
