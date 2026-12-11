import {
  ClientApplication,
  resolveAssetUrl,
  toasterToken,
} from '@nocobase/app-client';
import type { ClientServiceProviderConstructor } from '@nocobase/app-client/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import { readAppBranding } from './lib/shell-config.js';
import { createToaster } from './lib/toaster.js';

export class DefaultClientServiceProvider extends ServiceProvider<ClientApplication> {
  public readonly name: string = '@nocobase/app-template-default/client';
  private previousDocumentTitle: string | undefined;
  private iconSwap:
    { previous: HTMLLinkElement[]; icon: HTMLLinkElement } | undefined;

  public override register(): void {
    // What plugins and pages report through useToaster() reaches the Toaster in client/react-providers.ts from here.
    this.app.container.instance(toasterToken, createToaster());
  }

  public override boot(): Promise<void> {
    const { title, favicon } = readAppBranding(this.app.config);
    this.previousDocumentTitle = document.title;
    document.title = title;
    // `client.app.favicon` replaces the icons index.html names, before the first page renders.
    if (favicon) {
      const previous = [
        ...document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]'),
      ];
      const icon = document.createElement('link');
      icon.rel = 'icon';
      icon.href = resolveAssetUrl(favicon);
      previous.forEach((link) => link.remove());
      document.head.append(icon);
      this.iconSwap = { previous, icon };
    }
    return Promise.resolve();
  }

  public override shutdown(): Promise<void> {
    if (this.previousDocumentTitle !== undefined) {
      document.title = this.previousDocumentTitle;
    }
    if (this.iconSwap) {
      this.iconSwap.icon.remove();
      document.head.append(...this.iconSwap.previous);
      this.iconSwap = undefined;
    }
    return Promise.resolve();
  }
}

const serviceProviders: readonly ClientServiceProviderConstructor[] = [
  DefaultClientServiceProvider,
];

export default serviceProviders;
