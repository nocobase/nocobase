import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import {
  useMailCursorLogPage,
  useMailLogPage,
} from '../../client/hooks/use-mail-log-page.js';
import type { MailPage } from '../../client/mail-client.js';

/** A newest-first log of numbered rows, paged by the last row's number as the settings logs page by time and id. */
function log(count: number) {
  const rows = Array.from({ length: count }, (_, index) => count - index);
  return {
    rows,
    add: () => rows.unshift(rows[0] + 1),
    load: async (
      pageToken: string | undefined,
      pageSize: number,
    ): Promise<MailPage<number>> => {
      const after = pageToken === undefined ? Infinity : Number(pageToken);
      const rest = rows.filter((row) => row < after);
      const items = rest.slice(0, pageSize);
      return {
        items,
        total: rows.length,
        ...(rest.length > pageSize ? { nextCursor: String(items.at(-1)) } : {}),
      };
    },
  };
}

describe('numbered list hook', () => {
  it.each([
    { name: 'goes back a page when the last one empties', left: 100, page: 2 },
    { name: 'skips every emptied page', left: 50, page: 1 },
    { name: 'stays while later rows fill the page', left: 101, page: 3 },
    { name: 'shows an empty list once nothing is left', left: 0, page: 1 },
  ])('$name', async ({ left, page }) => {
    let count = 120;
    const load = async (number: number, pageSize: number) => {
      const start = (number - 1) * pageSize;
      const length = Math.max(0, Math.min(pageSize, count - start));
      return {
        items: Array.from({ length }, (_, at) => start + at + 1),
        total: count,
      };
    };
    const shown: string[] = [];
    const { result } = renderHook(() => {
      const list = useMailLogPage(load);
      shown.push(`${list.items.length} of ${list.total}`);
      return list;
    });
    act(() => result.current.setPageSize(50));
    act(() => result.current.setPage(3));
    await waitFor(() => expect(result.current.items[0]).toBe(101));

    count = left;
    shown.length = 0;
    act(() => result.current.reload());
    await waitFor(() => expect(result.current.total).toBe(left));
    const start = (page - 1) * 50;
    expect(result.current).toMatchObject({
      page,
      pageSize: 50,
      loading: false,
    });
    expect(result.current.items).toHaveLength(Math.min(50, left - start));
    // The emptied page is never shown on the way.
    if (left > 0) expect(shown).not.toContain(`0 of ${left}`);
  });
});

describe('cursor-paged log hook', () => {
  it('drops the later pages a changed token derived from, and reaches them again in order', async () => {
    const source = log(65);
    const { result } = renderHook(() => useMailCursorLogPage(source.load));
    await waitFor(() => expect(result.current.items[0]).toBe(65));
    act(() => result.current.setPage(2));
    await waitFor(() => expect(result.current.items[0]).toBe(45));
    act(() => result.current.setPage(3));
    await waitFor(() => expect(result.current.items[0]).toBe(25));
    expect(result.current.maxPage).toBe(4);

    // A new row arrives; the first page now ends one row earlier, so the second page's token changes.
    source.add();
    act(() => result.current.setPage(1));
    await waitFor(() => expect(result.current.items[0]).toBe(66));
    // The pages reached stay offered although their tokens went stale.
    expect(result.current.maxPage).toBe(4);

    // Straight from the first page to the third: the second page is fetched again on the way, not shown.
    act(() => result.current.setPage(3));
    await waitFor(() => expect(result.current.items[0]).toBe(26));
    expect(result.current.page).toBe(3);
    expect(result.current.items).toHaveLength(20);
    expect(result.current.hasNext).toBe(true);
  });

  it('keeps offering the next page when a page left behind answers late', async () => {
    const source = log(65);
    let releaseSlow!: () => void;
    const slow = new Promise<void>((resolve) => {
      releaseSlow = resolve;
    });
    let gated = false;
    const load = async (pageToken: string | undefined, pageSize: number) => {
      // The first request for the second page answers only after the person went back to the first.
      if (pageToken === '46' && !gated) {
        gated = true;
        await slow;
      }
      return source.load(pageToken, pageSize);
    };
    const { result } = renderHook(() => useMailCursorLogPage(load));
    await waitFor(() => expect(result.current.items[0]).toBe(65));
    act(() => result.current.setPage(2));
    act(() => result.current.setPage(1));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.hasNext).toBe(true);
    await act(async () => releaseSlow());
    expect(result.current.page).toBe(1);
    expect(result.current.hasNext).toBe(true);
  });

  it('keeps the next page from skipping a row when an older refresh answers last', async () => {
    const source = log(65);
    let releaseSlow: (() => void) | undefined;
    let slowNext = false;
    const load = async (pageToken: string | undefined, pageSize: number) => {
      // The answer is read now; a gated request only returns it later.
      const answer = await source.load(pageToken, pageSize);
      if (slowNext) {
        slowNext = false;
        await new Promise<void>((resolve) => {
          releaseSlow = resolve;
        });
      }
      return answer;
    };
    const { result } = renderHook(() => useMailCursorLogPage(load));
    await waitFor(() => expect(result.current.items[0]).toBe(65));

    // The first refresh reads the rows before a new one arrives and answers only after the second refresh.
    slowNext = true;
    act(() => result.current.reload());
    await waitFor(() => expect(releaseSlow).toBeDefined());
    source.add();
    act(() => result.current.reload());
    await waitFor(() => expect(result.current.items[0]).toBe(66));
    await act(async () => releaseSlow!());

    act(() => result.current.setPage(2));
    await waitFor(() => expect(result.current.page).toBe(2));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.items[0]).toBe(46);
  });

  it('shows a page past a list that shrank as empty and offers no further pages', async () => {
    const source = log(65);
    const { result } = renderHook(() => useMailCursorLogPage(source.load));
    await waitFor(() => expect(result.current.items[0]).toBe(65));
    for (const page of [2, 3, 4]) {
      act(() => result.current.setPage(page));
      await waitFor(() => expect(result.current.page).toBe(page));
      await waitFor(() => expect(result.current.loading).toBe(false));
    }
    expect(result.current.items).toEqual([5, 4, 3, 2, 1]);
    source.rows.splice(20);
    act(() => result.current.setPage(1));
    await waitFor(() => expect(result.current.items[0]).toBe(65));
    await waitFor(() => expect(result.current.maxPage).toBe(1));
    expect(result.current.hasNext).toBe(false);
  });
});
