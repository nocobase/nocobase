/** User-facing licensing and installation notice for commercial database drivers. */
export function commercialDatabaseNotice(dialect: string): string | undefined {
  if (!['dameng', 'kingbase', 'oceanbase'].includes(dialect)) return undefined;
  return `@nocobase/db-${dialect} is a NocoBase Pro commercial package. You need a commercial license. Before installing the driver, configure authentication for the private package registry at https://pkg-v3.nocobase.com/`;
}

export function withCommercialDatabaseNotice(
  dialect: string,
  message: string,
): string {
  const notice = commercialDatabaseNotice(dialect);
  return notice ? `${message} ${notice}` : message;
}
