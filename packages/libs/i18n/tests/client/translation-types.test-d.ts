import { expectTypeOf, it } from 'vitest';

import type { useTranslation } from '../../src/client/context.js';
import type { Translator } from '../../src/core/runtime.js';

it('supports dynamic translation keys with optional interpolation options', () => {
  type Result = ReturnType<typeof useTranslation>;

  expectTypeOf<Result['t']>().toExtend<Translator>();
  expectTypeOf<Result[0]>().toExtend<Translator>();
});
