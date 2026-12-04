import { expect, it } from 'vitest';
import * as api from '../src/index.ts';

it('exports exactly the five shared error constructors and preserves causes', () => {
  const names = [
    'ConcurrentAbortError',
    'ConcurrentAcquireError',
    'ConcurrentCloseError',
    'ConcurrentConfigurationError',
    'ConcurrentReleaseError',
  ] as const;
  expect(Object.keys(api).sort()).toEqual([...names].sort());
  const cause = new Error('original');
  for (const name of names) {
    const ErrorClass = api[name];
    const error = new ErrorClass('message', { cause });
    expect(error).toBeInstanceOf(Error);
    expect(error.cause).toBe(cause);
    expect(error.name).toBe(ErrorClass.name);
  }
});
