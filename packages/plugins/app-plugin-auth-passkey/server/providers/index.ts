import { authenticatorTypesToken } from '@nocobase/app-plugin-authentication/server';
import type {
  AppPluginApplication,
  AppPluginProviderConstructor,
} from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import { passkeyAuthenticator } from '../authenticator.js';

/** Adds the authenticator type `passkey` to the application. */
export class AuthPasskeyProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@nocobase/app-plugin-auth-passkey';
  private release: (() => void) | undefined;

  public override boot(): Promise<void> {
    this.release = this.app.container
      .resolve(authenticatorTypesToken)
      .register(passkeyAuthenticator);
    return Promise.resolve();
  }

  public override shutdown(): Promise<void> {
    this.release?.();
    this.release = undefined;
    return Promise.resolve();
  }
}

const serviceProviders: readonly AppPluginProviderConstructor[] = [
  AuthPasskeyProvider,
];

export default serviceProviders;
