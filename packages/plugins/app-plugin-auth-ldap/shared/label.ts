/** Resolving the name of the LDAP method on the sign-in page; shared by the server and the browser. */

/**
 * The name of the method for `locale`, in this order: the `labels` name for that locale; one for the same language in
 * another region (not across Chinese scripts, zh-CN and zh-TW); `label`; the `en-US` name; `undefined` for the
 * translated default. Blank names count as absent.
 */
export function ldapLabelFor(
  label: string | undefined,
  labels: Readonly<Record<string, string>> | undefined,
  locale: string,
): string | undefined {
  const named = (value: unknown): string | undefined =>
    typeof value === 'string' && value.trim() ? value.trim() : undefined;
  const language = locale.split('-')[0];
  const sameLanguage =
    language === 'zh'
      ? undefined
      : Object.entries(labels ?? {}).find(
          ([key, value]) => key.split('-')[0] === language && named(value),
        )?.[1];
  return (
    named(labels?.[locale]) ??
    named(sameLanguage) ??
    named(label) ??
    named(labels?.['en-US'])
  );
}
