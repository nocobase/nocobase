import { act, renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import { useFirstLoadFailure, type FirstLoadQuery } from '../src/index.js';

const down = new Error('down');
const refetch = vi.fn(async () => undefined);
const query = (state: Partial<FirstLoadQuery> = {}): FirstLoadQuery => ({
  data: undefined,
  error: null,
  isFetching: false,
  refetch,
  ...state,
});

function watch(initial: FirstLoadQuery, key?: string) {
  const { result, rerender } = renderHook(
    (props: { readonly query: FirstLoadQuery; readonly key?: string }) =>
      useFirstLoadFailure(props.query, props.key),
    { initialProps: { query: initial, key } },
  );
  return {
    failure: () => result.current,
    update: (next: FirstLoadQuery, nextKey?: string) =>
      rerender({ query: next, key: nextKey }),
  };
}

it('keeps the failure of a first load while it is read again, until data arrives', () => {
  const { failure, update } = watch(query({ isFetching: true }));
  expect(failure()).toBeNull();
  update(query({ error: down }));
  expect(failure()).toMatchObject({ error: down, retrying: false });
  act(() => failure()?.retry());
  expect(refetch).toHaveBeenCalledOnce();
  update(query({ isFetching: true }));
  expect(failure()).toMatchObject({ error: down, retrying: true });
  const other = new Error('still down');
  update(query({ error: other }));
  expect(failure()).toMatchObject({ error: other, retrying: false });
  update(query({ data: [] }));
  expect(failure()).toBeNull();
  // The settled failure does not come back with a later read.
  update(query({ isFetching: true }));
  expect(failure()).toBeNull();
});

it('reports no failure of a refresh that kept its data', () => {
  expect(watch(query({ data: [1], error: down })).failure()).toBeNull();
});

it('drops the failure once another key is read', () => {
  const { failure, update } = watch(query({ error: down }), 'failed');
  update(query({ isFetching: true }), 'all');
  expect(failure()).toBeNull();
  update(query({ isFetching: true }), 'failed');
  expect(failure()).toBeNull();
});

it('treats the rows of another query as no answer to this one', () => {
  const { failure } = watch(
    query({ data: ['old'], isPlaceholderData: true, error: down }),
  );
  expect(failure()).toMatchObject({ error: down });
});
