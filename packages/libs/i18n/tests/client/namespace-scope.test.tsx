import { act, render, screen, waitFor } from '@testing-library/react';
import { useMemo, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import { useTranslation } from 'react-i18next';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  I18nProvider,
  NamespaceScope,
  useTranslation as useNocoBaseTranslation,
  withNamespace,
} from '../../src/client/index.js';
import { APP_NS, BASE_NAMESPACE, I18nRuntime } from '../../src/core/index.js';

const APP = '@acme/app';
const PLUGIN = '@acme/plugin';

async function createRuntime(): Promise<I18nRuntime> {
  const runtime = new I18nRuntime({
    defaultLocale: 'en-US',
    locales: ['en-US', 'zh-CN'],
    applicationNamespace: APP,
  });
  runtime.registerApplicationNamespace(APP, {
    'en-US': () =>
      Promise.resolve({ default: { save: 'Save', title: 'App title' } }),
    'zh-CN': () =>
      Promise.resolve({ default: { save: '保存', title: '应用标题' } }),
  });
  runtime.registerNamespace(PLUGIN, {
    'en-US': () => Promise.resolve({ default: { title: 'Plugin title' } }),
    'zh-CN': () => Promise.resolve({ default: { title: '插件标题' } }),
  });
  runtime.registerNamespace(BASE_NAMESPACE, {
    'en-US': () => Promise.resolve({ default: { cancel: 'Cancel' } }),
    'zh-CN': () => Promise.resolve({ default: { cancel: '取消' } }),
  });
  await runtime.init('en-US');
  return runtime;
}

/** Reads whatever namespace is in scope, the way a plugin page does. */
function ScopedTitle(): ReactElement {
  const { t } = useTranslation();
  return <span data-testid='title'>{t('title')}</span>;
}

function ScopedSave(): ReactElement {
  const { t } = useTranslation();
  return <span data-testid='save'>{t('save')}</span>;
}

function ApplicationTitleFromHook(): ReactElement {
  const [t] = useNocoBaseTranslation(APP_NS);
  return <span data-testid='application-title'>{t('title')}</span>;
}

function ApplicationTermsFromPlugin(): ReactElement {
  const { t } = useNocoBaseTranslation(PLUGIN);
  return (
    <>
      <span data-testid='explicit-application-title'>
        {t('title', { ns: APP_NS })}
      </span>
      <span data-testid='application-fallback'>
        {t('cancel', 'Missing cancel', { ns: APP_NS })}
      </span>
      <span data-testid='plugin-fallback'>{t('save')}</span>
    </>
  );
}

let runtime: I18nRuntime;

beforeEach(async () => {
  runtime = await createRuntime();
});

describe('NamespaceScope', () => {
  it('makes the scoped namespace the default for a bare useTranslation', () => {
    render(
      <I18nProvider runtime={runtime}>
        <NamespaceScope ns={PLUGIN}>
          <ScopedTitle />
        </NamespaceScope>
      </I18nProvider>,
    );

    expect(screen.getByTestId('title')).toHaveTextContent('Plugin title');
  });

  it('falls back to the application namespace for a key the plugin lacks', () => {
    render(
      <I18nProvider runtime={runtime}>
        <NamespaceScope ns={PLUGIN}>
          <ScopedSave />
        </NamespaceScope>
      </I18nProvider>,
    );

    // The plugin never defines 'save'; the chain reaches the application.
    expect(screen.getByTestId('save')).toHaveTextContent('Save');
  });

  it('scopes by render tree, so a nested scope wins', () => {
    render(
      <I18nProvider runtime={runtime}>
        <NamespaceScope ns={APP}>
          <NamespaceScope ns={PLUGIN}>
            <ScopedTitle />
          </NamespaceScope>
        </NamespaceScope>
      </I18nProvider>,
    );

    expect(screen.getByTestId('title')).toHaveTextContent('Plugin title');
  });

  it('gives a plugin component rendered outside its scope the surrounding namespace', () => {
    render(
      <I18nProvider runtime={runtime}>
        <NamespaceScope ns={APP}>
          <ScopedTitle />
        </NamespaceScope>
      </I18nProvider>,
    );

    // This is the documented trap: the scope follows the tree, not code ownership.
    expect(screen.getByTestId('title')).toHaveTextContent('App title');
  });

  it('resolves APP_NS to the application namespace', () => {
    render(
      <I18nProvider runtime={runtime}>
        <NamespaceScope ns={APP_NS}>
          <ScopedTitle />
        </NamespaceScope>
      </I18nProvider>,
    );

    expect(screen.getByTestId('title')).toHaveTextContent('App title');
  });
});

describe('withNamespace', () => {
  it('binds a component to its namespace wherever it is rendered', () => {
    const Bound = withNamespace(PLUGIN, ScopedTitle);

    render(
      <I18nProvider runtime={runtime}>
        <NamespaceScope ns={APP}>
          <Bound />
        </NamespaceScope>
      </I18nProvider>,
    );

    // This is the fix for the trap above.
    expect(screen.getByTestId('title')).toHaveTextContent('Plugin title');
  });
});

describe('useTranslation', () => {
  it('resolves APP_NS passed to the hook and reacts to language changes', async () => {
    render(
      <I18nProvider runtime={runtime}>
        <ApplicationTitleFromHook />
      </I18nProvider>,
    );

    expect(screen.getByTestId('application-title')).toHaveTextContent(
      'App title',
    );

    await act(() => runtime.changeLanguage('zh-CN'));

    expect(screen.getByTestId('application-title')).toHaveTextContent(
      '应用标题',
    );
  });

  it('resolves APP_NS in call options and keeps the application fallback chain', () => {
    render(
      <I18nProvider runtime={runtime}>
        <ApplicationTermsFromPlugin />
      </I18nProvider>,
    );

    expect(screen.getByTestId('explicit-application-title')).toHaveTextContent(
      'App title',
    );
    expect(screen.getByTestId('application-fallback')).toHaveTextContent(
      'Cancel',
    );
    expect(screen.getByTestId('plugin-fallback')).toHaveTextContent('Save');
  });
});

describe('a key missing from the language in use', () => {
  function MissingTitle(): ReactElement {
    const { t } = useNocoBaseTranslation(APP);
    // Memoized on `t`, as callers do with column definitions and the like.
    const title = useMemo(() => t('title', { defaultValue: 'Untitled' }), [t]);
    return <span data-testid='title'>{title}</span>;
  }

  async function createOnDemandRuntime(
    english: () => Promise<{ default: { title: string } }>,
  ): Promise<I18nRuntime> {
    const runtime = new I18nRuntime({
      defaultLocale: 'en-US',
      applicationNamespace: APP,
      fallbackLoading: 'onDemand',
    });
    runtime.registerApplicationNamespace(APP, {
      'en-US': english,
      'zh-CN': () => Promise.resolve({ default: { save: '保存' } }),
    });
    await runtime.init('zh-CN');
    return runtime;
  }

  it('renders again once its fallback language has loaded', async () => {
    const english = Promise.withResolvers<{ default: { title: string } }>();
    const runtime = await createOnDemandRuntime(() => english.promise);
    render(
      <I18nProvider runtime={runtime}>
        <MissingTitle />
      </I18nProvider>,
    );
    expect(screen.getByTestId('title')).toHaveTextContent('Untitled');

    await act(async () => {
      english.resolve({ default: { title: 'App title' } });
      await english.promise;
    });

    await waitFor(() =>
      expect(screen.getByTestId('title')).toHaveTextContent('App title'),
    );
  });

  it('renders again when the fallback arrives before the component has subscribed', async () => {
    const runtime = await createOnDemandRuntime(() =>
      Promise.resolve({ default: { title: 'App title' } }),
    );
    // `act()` runs effects before the fallback can arrive, which hides the gap a browser leaves between the two.
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', false);
    const container = document.createElement('div');
    const root = createRoot(container);
    try {
      root.render(
        <I18nProvider runtime={runtime}>
          <MissingTitle />
        </I18nProvider>,
      );
      await vi.waitFor(() => expect(container).toHaveTextContent('App title'));
    } finally {
      root.unmount();
      vi.unstubAllGlobals();
    }
  });
});
