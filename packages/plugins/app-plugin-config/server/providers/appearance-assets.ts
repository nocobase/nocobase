import { serverFileRepositoryManagerToken } from '@nocobase/app-plugin-file/server';
import { driveManagerToken } from '@nocobase/app-server/drive';
import { loggingToken } from '@nocobase/app-server/logging';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { databaseManagerToken } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';

import { CONFIG_PACKAGE } from '../../shared/access.js';
import {
  appearanceAssetsCollection,
  recordExistingAppearanceAssets,
} from '../appearance-assets.js';

/** Lists the brand images on the file storage page and records the disk of those uploaded before it was recorded. */
export class AppearanceAssetsProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = `${CONFIG_PACKAGE}/appearance-assets`;
  private readonly stopped = new AbortController();

  public override boot(): Promise<void> {
    const { container } = this.app;
    if (container.has(serverFileRepositoryManagerToken))
      container.resolve(serverFileRepositoryManagerToken).registerUsage({
        id: 'config.appearanceImages',
        title: {
          key: 'fileUsage',
          ns: CONFIG_PACKAGE,
          defaultValue: 'Brand images',
        },
        plugin: CONFIG_PACKAGE,
        collection: appearanceAssetsCollection,
        disk: { default: true },
        download: 'public',
        objectKey: { field: 'file', prefix: 'appearance/' },
      });
    return Promise.resolve();
  }

  public override start(): Promise<void> {
    const { container } = this.app;
    if (container.has(driveManagerToken) && container.has(databaseManagerToken))
      // Not awaited: listing an object storage that does not answer must not hold up the start.
      void recordExistingAppearanceAssets(this.app, this.stopped.signal).catch(
        (error: unknown) => this.warn(error),
      );
    return Promise.resolve();
  }

  public override shutdown(): Promise<void> {
    this.stopped.abort();
    return Promise.resolve();
  }

  private warn(error: unknown): void {
    if (this.stopped.signal.aborted) return;
    const message =
      'Could not record which disk holds the existing brand images; the next start tries again. Keep the default disk until then.';
    const { container } = this.app;
    if (container.has(loggingToken))
      container
        .resolve(loggingToken)
        .getLogger('config')
        .warn({ err: error }, message);
    else console.warn(message, error);
  }
}
