/** The page sizes the lists offer. */
export const PAGE_SIZES: readonly number[] = [10, 20, 50];

/** The page size a list starts with; the URL leaves it out and names any other size. */
export const DEFAULT_PAGE_SIZE = 20;

/** The page size a `pageSize` URL parameter names, or the default when it is absent or not offered. */
export function parsePageSize(value: string | null): number {
  const size = Number(value);
  return PAGE_SIZES.includes(size) ? size : DEFAULT_PAGE_SIZE;
}

/** The `pageSize` URL parameter for a chosen size: none for the default. */
export function pageSizeParam(size: number): string | null {
  return size === DEFAULT_PAGE_SIZE ? null : String(size);
}
