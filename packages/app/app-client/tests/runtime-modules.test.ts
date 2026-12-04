import { afterEach, describe, expect, it } from 'vitest';

import {
  loadRuntimeModule,
  loadRuntimeStyle,
  preloadRuntimeModule,
  runtimeModulesAvailable,
} from '../src/runtime-modules.js';

afterEach(() => {
  document.head.innerHTML = '';
  delete (globalThis as Record<string, unknown>).__NB_SHARED__;
});

describe('runtime modules', () => {
  it('needs the shared-module registry the application build installs', async () => {
    expect(runtimeModulesAvailable()).toBe(false);
    await expect(
      loadRuntimeModule({ js: '/api/x/modules/abc/steps/fin.js' }),
    ).rejects.toThrow('built without runtime modules');
    (globalThis as Record<string, unknown>).__NB_SHARED__ = { load() {} };
    expect(runtimeModulesAvailable()).toBe(true);
  });

  it('inserts a stylesheet once and settles when it loads', async () => {
    const first = loadRuntimeStyle('/api/x/modules/abc/steps.css');
    const second = loadRuntimeStyle('/api/x/modules/abc/steps.css');
    expect(second).toBe(first);
    const links = document.head.querySelectorAll('link[rel="stylesheet"]');
    expect(links).toHaveLength(1);
    links[0]!.dispatchEvent(new Event('load'));
    await expect(first).resolves.toBeUndefined();
  });

  it('forgets a stylesheet that failed, so the next load retries it', async () => {
    const failed = loadRuntimeStyle('/api/x/modules/abc/broken.css');
    document.head
      .querySelector('link[rel="stylesheet"]')!
      .dispatchEvent(new Event('error'));
    await expect(failed).rejects.toThrow('did not load');
    expect(document.head.querySelector('link')).toBeNull();
    expect(loadRuntimeStyle('/api/x/modules/abc/broken.css')).not.toBe(failed);
  });

  it('preloads a module and its stylesheet once', () => {
    const assets = {
      js: '/api/x/modules/abc/steps/fin.js',
      css: '/api/x/modules/abc/steps.css',
    };
    preloadRuntimeModule(assets);
    preloadRuntimeModule(assets);
    expect(
      [...document.head.querySelectorAll('link')].map((link) => [
        link.rel,
        link.getAttribute('href'),
      ]),
    ).toEqual([
      ['modulepreload', assets.js],
      ['preload', assets.css],
    ]);
  });
});
