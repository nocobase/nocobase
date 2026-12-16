/**
 * English wording a language has no translation of yet, given every plural form that language uses: each `<key>_other`
 * is copied to the language's other categories (Spanish `_many`, Russian `_few` and `_many`) the keys lack, so a count
 * picks the English wording instead of falling back to another language.
 */
type Tree = { readonly [key: string]: string | Tree };

export function withPluralForms<T extends object>(
  english: T,
  locale: string,
): T {
  const categories = new Intl.PluralRules(locale)
    .resolvedOptions()
    .pluralCategories.filter((category) => category !== 'other');
  const fill = (tree: Tree): Tree => {
    const filled: Record<string, string | Tree> = {};
    for (const [key, value] of Object.entries(tree)) {
      filled[key] = typeof value === 'string' ? value : fill(value);
      if (typeof value !== 'string' || !key.endsWith('_other')) continue;
      const base = key.slice(0, -'_other'.length);
      for (const category of categories)
        if (!(`${base}_${category}` in tree))
          filled[`${base}_${category}`] = value;
    }
    return filled;
  };
  return fill(english as Tree) as T;
}
