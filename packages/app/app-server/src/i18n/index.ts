import { I18nRuntime, type Locale, type LocalesModule } from '@nocobase/i18n';

import { createI18nMiddleware } from '@nocobase/i18n/server';
import type { Hono } from 'hono';
import { type AppConfigAccessor } from '../config/index.js';
import {
  ServiceProvider,
  createServiceToken,
  type ServiceContainer,
  type ServiceToken,
} from '@nocobase/service-provider';

import {
  defineHttpMiddleware,
  type AppHttpMiddleware,
} from '../router/index.js';

export const i18nToken: ServiceToken<I18nRuntime> =
  createServiceToken<I18nRuntime>('@nocobase/app/i18n');

const DEFAULT_LOCALE: Locale = 'en-US';

export interface AppI18nConfig {
  readonly defaultLocale: Locale;
}

export interface I18nProviderApplication {
  readonly container: ServiceContainer;
  readonly config: AppConfigAccessor;
}

export interface AppI18nLocaleContribution {
  readonly packageName: string;
  readonly locales: LocalesModule;
}

/**
 * Registers the i18n runtime as a service.
 *
 * Only the default locale's resources are loaded at startup; another locale is imported the first time a request
 * actually needs it, and stays in memory afterwards.
 */
export class I18nProvider<
  TApplication extends I18nProviderApplication = I18nProviderApplication,
> extends ServiceProvider<TApplication> {
  public readonly name: string = 'i18n';

  private unsubscribe?: () => void;

  public override register(): void {
    this.app.container.singleton(i18nToken, () => {
      const config = this.app.config.get<AppI18nConfig>('i18n');
      return new I18nRuntime({
        defaultLocale: config?.defaultLocale ?? DEFAULT_LOCALE,
      });
    });
  }

  /**
   * Follows `i18n.defaultLocale` while the application runs, where the application declares it `live`. The process
   * itself speaks the default language, so its own current language moves with it.
   */
  public override boot(): Promise<void> {
    this.unsubscribe = this.app.config.subscribe<AppI18nConfig | undefined>(
      'i18n',
      async ({ current }) => {
        const runtime = this.app.container.resolve(i18nToken);
        const locale = current?.defaultLocale ?? DEFAULT_LOCALE;
        if (locale === runtime.getDefaultLocale()) return;
        await runtime.setDefaultLocale(locale);
        await runtime.changeLanguage(locale);
      },
    );
    return Promise.resolve();
  }

  public override shutdown(): Promise<void> {
    this.unsubscribe?.();
    return Promise.resolve();
  }
}

/**
 * Registers each plugin's locale loaders against its package name and initializes the runtime.
 */
export async function registerAppLocales(
  runtime: I18nRuntime,
  applicationPackageName: string,
  contributions: readonly AppI18nLocaleContribution[],
): Promise<void> {
  for (const contribution of contributions) {
    if (contribution.packageName === applicationPackageName) {
      runtime.registerApplicationNamespace(
        contribution.packageName,
        contribution.locales,
      );
    } else {
      runtime.registerNamespace(contribution.packageName, contribution.locales);
    }
  }

  await runtime.init();
}

/**
 * Resolves the request's language and puts a translator on the context.
 *
 * Mount it after the session middleware: a visitor's stored choice lives there, and it outranks `Accept-Language`.
 */
export const i18nHttpMiddleware: AppHttpMiddleware<I18nProviderApplication> =
  defineHttpMiddleware({
    name: '@nocobase/app/i18n',
    register(router: Hono, app: I18nProviderApplication): void {
      router.use('*', createI18nMiddleware(app.container.resolve(i18nToken)));
    },
  });
