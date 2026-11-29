import { expect, it } from 'vitest';
import {
  acquireRuntimeStylesheet,
  preloadRuntimeModule,
} from '../src/runtime-modules.js';

it('shares a stylesheet until both consumers release it and retries failed loads', async () => {
  const first = acquireRuntimeStylesheet('/child/ui.css'),
    second = acquireRuntimeStylesheet('/child/ui.css');
  const link = document.head.querySelector<HTMLLinkElement>(
    'link[href$="/child/ui.css"]',
  )!;
  expect(second.ready).toBe(first.ready);
  link.dispatchEvent(new Event('load'));
  await first.ready;
  first.release();
  first.release();
  expect(link.isConnected).toBe(true);
  second.release();
  expect(link.isConnected).toBe(false);
  const attempt = acquireRuntimeStylesheet('/child/ui.css');
  document.head
    .querySelector('link[href$="/child/ui.css"]')!
    .dispatchEvent(new Event('error'));
  await expect(attempt.ready).rejects.toThrow('failed');
  const retry = acquireRuntimeStylesheet('/child/ui.css');
  attempt.release();
  expect(
    document.head.querySelector('link[href$="/child/ui.css"]'),
  ).toBeTruthy();
  retry.release();
});
it('preloads each module once and restricts imports to browser HTTP URLs', () => {
  preloadRuntimeModule('/child/step.js');
  preloadRuntimeModule('/child/step.js');
  expect(
    document.head.querySelectorAll(
      'link[rel="modulepreload"][href$="/child/step.js"]',
    ),
  ).toHaveLength(1);
  expect(() => preloadRuntimeModule('data:text/plain,no')).toThrow(TypeError);
});
