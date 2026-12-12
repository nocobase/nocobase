/** Resolving the name of the LDAP method on the sign-in page; shared by the server and the browser. */

/**
 * The name of the method for `locale`: the `labels` name for that locale, else `label`, else the `en-US` name, else the
 * first name `labels` has; `undefined` without any.
 */
export function ldapLabelFor(
  label: string | undefined,
  labels: Readonly<Record<string, string>> | undefined,
  locale: string,
): string | undefined {
  return (
    labels?.[locale] ??
    label ??
    labels?.['en-US'] ??
    (labels ? Object.values(labels)[0] : undefined)
  );
}
