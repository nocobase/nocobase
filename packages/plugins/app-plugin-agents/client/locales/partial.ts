import type { TranslationOverrides } from '@nocobase/i18n';

/**
 * A translation that need not cover every key: a missing one falls back to English. Unlike `PartialLocaleResource`, it
 * accepts the plural forms a language has beyond the source's (`_few`, `_many`).
 */
export type PartialTranslation<TSource> = Shape<TSource> & {
  readonly overrides?: TranslationOverrides;
};

type Shape<TSource> = TSource extends string
  ? string
  : {
      readonly [Key in keyof TSource]?: Shape<TSource[Key]>;
    } & PluralForms<TSource>;

type PluralForms<TSource> = {
  readonly [
    Key in keyof TSource & string as Key extends `${infer Base}_other`
      ? `${Base}_${'zero' | 'one' | 'two' | 'few' | 'many' | 'other'}`
      : never
  ]?: string;
};
