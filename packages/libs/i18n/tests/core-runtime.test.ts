import { describe, expect, it, vi } from 'vitest';

import {
  APP_NS as APP_NS_SENTINEL,
  BASE_NAMESPACE,
} from '../src/core/registry.js';
import { I18nRuntime } from '../src/core/runtime.js';

const APP_NS = '@acme/app';
const PLUGIN_NS = '@acme/plugin';

function createRuntime() {
  const runtime = new I18nRuntime({
    defaultLocale: 'en-US',
    locales: ['en-US', 'zh-CN'],
    applicationNamespace: APP_NS,
  });

  runtime.registerApplicationNamespace(APP_NS, {
    'en-US': () =>
      Promise.resolve({
        default: { save: 'Save', welcome: 'Welcome', help: 'Help' },
      }),
    'zh-CN': () =>
      Promise.resolve({ default: { save: '保存', welcome: '欢迎', help: '' } }),
  });

  runtime.registerNamespace(PLUGIN_NS, {
    'en-US': () =>
      Promise.resolve({
        default: { trigger: { title: 'Trigger', hint: 'Pick one' } },
      }),
    'zh-CN': () => Promise.resolve({ default: { trigger: { title: '触发' } } }),
  });

  return runtime;
}

describe('I18nRuntime', () => {
  it('translates a namespace key', async () => {
    const runtime = createRuntime();
    await runtime.init('en-US');

    expect(runtime.getFixedT(PLUGIN_NS)('trigger.title')).toBe('Trigger');
  });

  it('resolves nested keys through the dot separator', async () => {
    const runtime = createRuntime();
    await runtime.init('en-US');

    expect(runtime.getFixedT(PLUGIN_NS)('trigger.hint')).toBe('Pick one');
  });

  it('preserves an empty translation when the fallback has text', async () => {
    const runtime = createRuntime();
    await runtime.init('zh-CN');

    expect(runtime.getFixedT(APP_NS)('help')).toBe('');
  });

  it('falls back from a plugin namespace to the application', async () => {
    const runtime = createRuntime();
    await runtime.init('en-US');

    // 'save' exists only in the application namespace.
    expect(runtime.getFixedT(PLUGIN_NS)('save')).toBe('Save');
  });

  it('prefers a plugin key over the application key of the same name', async () => {
    const runtime = new I18nRuntime({
      defaultLocale: 'en-US',
      applicationNamespace: APP_NS,
    });
    runtime.registerApplicationNamespace(APP_NS, {
      'en-US': () => Promise.resolve({ default: { save: 'App save' } }),
    });
    runtime.registerNamespace(PLUGIN_NS, {
      'en-US': () => Promise.resolve({ default: { save: 'Plugin save' } }),
    });
    await runtime.init('en-US');

    expect(runtime.getFixedT(PLUGIN_NS)('save')).toBe('Plugin save');
  });

  it('translates an explicitly named namespace', async () => {
    const runtime = createRuntime();
    await runtime.init('en-US');

    expect(runtime.getFixedT(PLUGIN_NS)('welcome', { ns: APP_NS })).toBe(
      'Welcome',
    );
  });

  it('lets the application override a plugin string', async () => {
    const runtime = new I18nRuntime({
      defaultLocale: 'zh-CN',
      applicationNamespace: APP_NS,
    });
    runtime.registerApplicationNamespace(APP_NS, {
      'zh-CN': () =>
        Promise.resolve({
          default: {
            overrides: { [PLUGIN_NS]: { trigger: { title: '触发条件' } } },
          },
        }),
    });
    runtime.registerNamespace(PLUGIN_NS, {
      'zh-CN': () =>
        Promise.resolve({
          default: { trigger: { title: '触发', hint: '提示' } },
        }),
    });
    await runtime.init('zh-CN');

    const t = runtime.getFixedT(PLUGIN_NS);
    expect(t('trigger.title')).toBe('触发条件');
    // Overriding one key must not drop the rest of the namespace.
    expect(t('trigger.hint')).toBe('提示');
  });

  describe('locale resolution', () => {
    it('matches a language subtag against a configured regional locale', () => {
      const runtime = createRuntime();

      expect(runtime.resolveLocale('zh')).toBe('zh-CN');
      expect(runtime.resolveLocale('zh-Hans-CN')).toBe('zh-CN');
    });

    it('falls back to the default for an unsupported locale', () => {
      const runtime = createRuntime();

      expect(runtime.resolveLocale('fr-FR')).toBe('en-US');
      expect(runtime.resolveLocale(undefined)).toBe('en-US');
    });

    it('takes the first supported entry out of an ordered preference list', () => {
      const runtime = createRuntime();

      expect(runtime.resolvePreferredLocale(['fr-FR', 'zh-CN'])).toBe('zh-CN');
      expect(runtime.resolvePreferredLocale(['fr-FR', 'de-DE'])).toBe('en-US');
    });
  });

  describe('lazy loading', () => {
    it('loads only the initial locale at startup', async () => {
      const chinese = vi.fn(() =>
        Promise.resolve({ default: { save: '保存' } }),
      );
      const runtime = new I18nRuntime({
        defaultLocale: 'en-US',
        locales: ['en-US', 'zh-CN'],
        applicationNamespace: APP_NS,
      });
      runtime.registerApplicationNamespace(APP_NS, {
        'en-US': () => Promise.resolve({ default: { save: 'Save' } }),
        'zh-CN': chinese,
      });

      await runtime.init('en-US');

      expect(chinese).not.toHaveBeenCalled();
    });

    it('loads a locale when the language changes to it', async () => {
      const runtime = createRuntime();
      await runtime.init('en-US');

      await runtime.changeLanguage('zh-CN');

      expect(runtime.getLocale()).toBe('zh-CN');
      expect(runtime.getFixedT(PLUGIN_NS)('trigger.title')).toBe('触发');
    });

    it('switches every namespace together', async () => {
      const runtime = createRuntime();
      await runtime.init('en-US');
      await runtime.changeLanguage('zh-CN');

      // Both namespaces have to be in the new language; a half-translated frame is the failure this guards.
      expect(runtime.getFixedT(APP_NS)('welcome')).toBe('欢迎');
      expect(runtime.getFixedT(PLUGIN_NS)('trigger.title')).toBe('触发');
    });

    it('loads a locale once across repeated requests', async () => {
      const loader = vi.fn(() =>
        Promise.resolve({ default: { save: 'Save' } }),
      );
      const runtime = new I18nRuntime({
        defaultLocale: 'en-US',
        applicationNamespace: APP_NS,
      });
      runtime.registerApplicationNamespace(APP_NS, { 'en-US': loader });

      await runtime.init('en-US');
      await runtime.ensureLocaleLoaded('en-US');
      await runtime.ensureLocaleLoaded('en-US');

      expect(loader).toHaveBeenCalledTimes(1);
    });

    it('retries a locale whose load failed', async () => {
      const loader = vi
        .fn()
        .mockRejectedValueOnce(new Error('network'))
        .mockResolvedValueOnce({ default: { save: 'Save' } });
      const runtime = new I18nRuntime({
        defaultLocale: 'en-US',
        locales: ['en-US', 'zh-CN'],
        applicationNamespace: APP_NS,
      });
      runtime.registerApplicationNamespace(APP_NS, {
        'en-US': () => Promise.resolve({ default: {} }),
        'zh-CN': loader,
      });
      await runtime.init('en-US');

      await expect(runtime.ensureLocaleLoaded('zh-CN')).rejects.toThrow(
        'network',
      );
      // A cached rejection would make the locale unreachable for the rest of the process.
      await expect(
        runtime.ensureLocaleLoaded('zh-CN'),
      ).resolves.toBeUndefined();
      expect(loader).toHaveBeenCalledTimes(2);
    });
  });

  describe('explicit locale', () => {
    it('translates into a locale other than the current one', async () => {
      const runtime = createRuntime();
      await runtime.init('en-US');
      await runtime.ensureLocaleLoaded('zh-CN');

      // Outbound content follows its recipient, not the interface language.
      expect(runtime.getFixedT(PLUGIN_NS, 'zh-CN')('trigger.title')).toBe(
        '触发',
      );
      expect(runtime.getLocale()).toBe('en-US');
    });
  });
});

describe('supported locales', () => {
  it('derives them from the application namespace rather than from plugins', () => {
    const runtime = new I18nRuntime({ defaultLocale: 'en-US' });
    runtime.registerApplicationNamespace(APP_NS, {
      'en-US': () => Promise.resolve({ default: {} }),
      'zh-CN': () => Promise.resolve({ default: {} }),
    });
    // A plugin translating a third language does not put that language on offer.
    runtime.registerNamespace(PLUGIN_NS, {
      'en-US': () => Promise.resolve({ default: {} }),
      'ja-JP': () => Promise.resolve({ default: {} }),
    });

    expect(runtime.getLocales()).toEqual(['en-US', 'zh-CN']);
  });

  it('keeps the default locale on offer even when the application does not declare it', () => {
    const runtime = new I18nRuntime({ defaultLocale: 'fr-FR' });
    runtime.registerApplicationNamespace(APP_NS, {
      'en-US': () => Promise.resolve({ default: {} }),
    });

    expect(runtime.getLocales()).toEqual(['en-US', 'fr-FR']);
  });

  it('offers only the default before any namespace has registered', () => {
    const runtime = new I18nRuntime({ defaultLocale: 'en-US' });

    expect(runtime.getLocales()).toEqual(['en-US']);
  });

  it('lets an explicit list win over what the application declares', () => {
    const runtime = new I18nRuntime({
      defaultLocale: 'en-US',
      locales: ['en-US', 'ja-JP'],
    });
    runtime.registerApplicationNamespace(APP_NS, {
      'en-US': () => Promise.resolve({ default: {} }),
      'zh-CN': () => Promise.resolve({ default: {} }),
    });

    expect(runtime.getLocales()).toEqual(['en-US', 'ja-JP']);
  });

  it('resolves a requested locale against the application list alone', () => {
    const runtime = new I18nRuntime({ defaultLocale: 'en-US' });
    runtime.registerApplicationNamespace(APP_NS, {
      'en-US': () => Promise.resolve({ default: {} }),
      'zh-CN': () => Promise.resolve({ default: {} }),
    });
    runtime.registerNamespace(PLUGIN_NS, {
      'ja-JP': () => Promise.resolve({ default: {} }),
    });

    expect(runtime.resolveLocale('zh-CN')).toBe('zh-CN');
    expect(runtime.resolveLocale('ja-JP')).toBe('en-US');
  });
});

describe('APP_NS', () => {
  it('resolves to the application namespace without naming it', async () => {
    const runtime = createRuntime();
    await runtime.init('en-US');

    // A plugin cannot know the application's package name, so it asks for it through the sentinel.
    expect(
      runtime.getFixedT(PLUGIN_NS)('welcome', { ns: APP_NS_SENTINEL }),
    ).toBe('Welcome');
  });

  it('still finds the base terms when no application is registered', async () => {
    const runtime = new I18nRuntime({ defaultLocale: 'en-US' });
    runtime.registerNamespace(BASE_NAMESPACE, {
      'en-US': () => Promise.resolve({ default: { save: 'Save' } }),
    });
    await runtime.init('en-US');

    expect(runtime.getFixedT(PLUGIN_NS)('save', { ns: APP_NS_SENTINEL })).toBe(
      'Save',
    );
  });
});

describe('fallback language', () => {
  // The application offers Spanish because it translated it; the plugin never did, and its default is Chinese. Falling
  // back to the application's default would show a Spanish-speaking visitor Chinese, so English backs it up.
  it('falls back to English when the plugin has neither the language in use nor the default', async () => {
    const runtime = new I18nRuntime({
      defaultLocale: 'zh-CN',
      applicationNamespace: APP_NS,
    });
    runtime.registerApplicationNamespace(APP_NS, {
      'zh-CN': () => Promise.resolve({ default: { welcome: '欢迎' } }),
      'es-ES': () => Promise.resolve({ default: { welcome: 'Bienvenido' } }),
    });
    // This plugin translated English alone.
    runtime.registerNamespace(PLUGIN_NS, {
      'en-US': () => Promise.resolve({ default: { trigger: 'Trigger' } }),
    });
    await runtime.init('es-ES');

    // The application itself has Spanish.
    expect(runtime.getFixedT(APP_NS)('welcome')).toBe('Bienvenido');
    // The plugin has neither es-ES nor the application's zh-CN default, so English backs it up.
    expect(runtime.getFixedT(PLUGIN_NS)('trigger')).toBe('Trigger');
  });

  it("prefers the application's default over English when the plugin has it", async () => {
    const runtime = new I18nRuntime({
      defaultLocale: 'zh-CN',
      applicationNamespace: APP_NS,
    });
    runtime.registerApplicationNamespace(APP_NS, {
      'zh-CN': () => Promise.resolve({ default: { welcome: '欢迎' } }),
      'es-ES': () => Promise.resolve({ default: { welcome: 'Bienvenido' } }),
    });
    runtime.registerNamespace(PLUGIN_NS, {
      'en-US': () => Promise.resolve({ default: { trigger: 'Trigger' } }),
      'zh-CN': () => Promise.resolve({ default: { trigger: '触发' } }),
    });
    await runtime.init('es-ES');

    expect(runtime.getFixedT(PLUGIN_NS)('trigger')).toBe('触发');
  });
});

describe('fallback language loaded on demand', () => {
  function createOnDemand() {
    const english = {
      app: vi.fn(() =>
        Promise.resolve({
          default: {
            welcome: 'Welcome',
            bye: 'Bye',
            overrides: { [UNTRANSLATED]: { title: 'Renamed' } },
          },
        }),
      ),
      plugin: vi.fn(() =>
        Promise.resolve({ default: { title: 'Trigger', hint: 'Pick one' } }),
      ),
    };
    const runtime = new I18nRuntime({
      defaultLocale: 'en-US',
      applicationNamespace: APP_NS,
      fallbackLoading: 'onDemand',
    });
    runtime.registerApplicationNamespace(APP_NS, {
      'en-US': english.app,
      'zh-CN': () => Promise.resolve({ default: { welcome: '欢迎' } }),
    });
    runtime.registerNamespace(PLUGIN_NS, {
      'en-US': english.plugin,
      'zh-CN': () => Promise.resolve({ default: { title: '触发' } }),
    });
    return { english, runtime };
  }
  const UNTRANSLATED = '@acme/untranslated';

  it('downloads only the language in use until a key is missing', async () => {
    const { english, runtime } = createOnDemand();
    await runtime.init('zh-CN');
    const translate = runtime.getFixedT(PLUGIN_NS);

    expect(translate('title')).toBe('触发');
    expect(english.app).not.toHaveBeenCalled();
    expect(english.plugin).not.toHaveBeenCalled();

    expect(translate('hint', { defaultValue: 'Choose' })).toBe('Choose');
    await vi.waitFor(() => expect(translate('hint')).toBe('Pick one'));
    // A key no language has asks for nothing more.
    expect(translate('unknown')).toBe('unknown');
    expect(english.plugin).toHaveBeenCalledTimes(1);
  });

  it('loads the fallback of an untranslated namespace before the first render, with its overrides', async () => {
    const { english, runtime } = createOnDemand();
    runtime.registerNamespace(UNTRANSLATED, {
      'en-US': () =>
        Promise.resolve({ default: { title: 'Original', hint: 'Hint' } }),
    });
    await runtime.init('zh-CN');

    expect(runtime.getFixedT(UNTRANSLATED)('title')).toBe('Renamed');
    expect(runtime.getFixedT(UNTRANSLATED)('hint')).toBe('Hint');
    expect(english.plugin).not.toHaveBeenCalled();
  });

  it('asks again after a fallback failed to load', async () => {
    const { english, runtime } = createOnDemand();
    english.plugin.mockRejectedValueOnce(new Error('Offline'));
    await runtime.init('zh-CN');
    const translate = runtime.getFixedT(PLUGIN_NS);

    expect(translate('hint')).toBe('hint');
    await vi.waitFor(() => expect(translate('hint')).toBe('Pick one'));
    expect(english.plugin).toHaveBeenCalledTimes(2);
  });

  it('announces a fallback language that loaded even when the next one failed', async () => {
    const runtime = new I18nRuntime({
      defaultLocale: 'fr-FR',
      applicationNamespace: APP_NS,
      fallbackLoading: 'onDemand',
    });
    runtime.registerApplicationNamespace(APP_NS, {
      'en-US': () => Promise.reject(new Error('Offline')),
      'fr-FR': () => Promise.resolve({ default: { welcome: 'Bienvenue' } }),
      'zh-CN': () => Promise.resolve({ default: { bye: '再见' } }),
    });
    await runtime.init('zh-CN');
    const listener = vi.fn();
    runtime.onFallbackLoaded(listener);

    expect(runtime.getFixedT(APP_NS)('welcome')).toBe('welcome');
    await vi.waitFor(() => expect(listener).toHaveBeenCalledTimes(1));
    expect(runtime.getFallbackRevision()).toBe(1);
    expect(runtime.getFixedT(APP_NS)('welcome')).toBe('Bienvenue');
  });
});

describe('changing the default language while running', () => {
  async function createRunning(): Promise<I18nRuntime> {
    const runtime = new I18nRuntime({
      defaultLocale: 'en-US',
      applicationNamespace: APP_NS,
    });
    runtime.registerApplicationNamespace(APP_NS, {
      'en-US': () => Promise.resolve({ default: { welcome: 'Welcome' } }),
      'zh-CN': () => Promise.resolve({ default: { welcome: '欢迎' } }),
      'es-ES': () => Promise.resolve({ default: { other: 'Otro' } }),
    });
    await runtime.init();
    return runtime;
  }

  it('moves who has no choice of their own and keeps a chosen language', async () => {
    const runtime = await createRunning();

    await runtime.setDefaultLocale('zh-CN');

    expect(runtime.getDefaultLocale()).toBe('zh-CN');
    expect(runtime.resolvePreferredLocale([])).toBe('zh-CN');
    expect(runtime.resolveLocale('es-ES')).toBe('es-ES');
    expect(runtime.resolvePreferredLocale(['en-US'])).toBe('en-US');
    expect(runtime.getLocales()).toEqual(['en-US', 'zh-CN', 'es-ES']);
  });

  it('falls back to the new default for a key the language in use lacks', async () => {
    const runtime = await createRunning();
    await runtime.ensureLocaleLoaded('es-ES');
    const translate = runtime.getFixedT(APP_NS, 'es-ES');
    expect(translate('welcome')).toBe('Welcome');

    await runtime.setDefaultLocale('zh-CN');

    expect(translate('welcome')).toBe('欢迎');
  });

  it('keeps the previous default when the new one cannot be loaded', async () => {
    const runtime = await createRunning();
    runtime.registerNamespace(PLUGIN_NS, {
      'zh-CN': () => Promise.reject(new Error('Not found')),
    });

    await expect(runtime.setDefaultLocale('zh-CN')).rejects.toThrow(
      'Not found',
    );
    expect(runtime.getDefaultLocale()).toBe('en-US');
  });
});
