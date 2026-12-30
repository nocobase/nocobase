# Custom drivers

There are two ways to use storage that `fs`, `s3` and `oss` do not cover:

- **A driver from a plugin** is a storage type. Administrators add disks of it on the file storage settings page, and its settings live in configuration like those of a built-in driver. Choose it when the settings should be editable, or several applications need the storage.
- **A factory** is one disk written in the application's code. The settings page shows it and can check it, but cannot change or delete it. Choose it for a single disk whose options stay in code.

## Custom driver factories

Each entry in `AppDriveConfig.disks` accepts either an existing `fs`, `s3`, or `oss` configuration object, or a synchronous factory returning a Flydrive `DriverContract`. The disk name is the key in `disks`; `default` selects one of those names. A configuration may contain only factories or mix them with object configurations.

### Configure an application

Implement `CustomDriver` in your application or import it from a driver package. It must implement `DriverContract` from `flydrive/types`, including streaming, metadata, visibility, URLs, and listing as well as ordinary reads and writes. See [Flydrive's custom driver guide](https://flydrive.dev/docs/advanced/custom_drivers) and the installed interface for the full contract. Declare the driver package and any directly imported runtime dependencies in the application's dependencies.

In `server/config/drive.ts`, keep the existing configuration factory and add your disk. The example assumes an application-owned `CustomDriver` that accepts a `location` option:

```ts
import {
  defineAppConfig,
  type AppConfigFactory,
} from '@nocobase/app-server/config';
import type { AppDriveConfig } from '@nocobase/drive';
import { CustomDriver } from '../storage/custom-driver.js';

const drive: AppConfigFactory<AppDriveConfig> = defineAppConfig(
  ({ paths }) => ({
    default: 'custom',
    disks: {
      local: {
        driver: 'fs',
        location: paths.storage('local'),
        visibility: 'private',
      },
      custom() {
        return new CustomDriver({ location: paths.storage('custom') });
      },
    },
  }),
);

export default drive;
```

`custom() { ... }`, `custom: function () { ... }`, and `custom: () => ...` are equivalent factory declarations. The factory receives no arguments and no bound `this`. Return a driver synchronously; a Promise or a driver instance assigned directly to `disks.custom` does not satisfy the contract. Capture the driver's options in a closure. Captured values are not replaced by configuration-file overrides or when the configuration changes at runtime.

The application's existing `DriveProvider` binds the manager to `driveManagerToken` from `@nocobase/app-server/drive`. Consumers resolve that token and call `drive.use('custom')`, or `drive.use()` for the default disk. File Repository uses the same manager and can select the custom disk by name. A factory needs no replacement Provider and no registration.

### Creation and initialization

Configuration loading, `createDriveManager()`, and `prepareDriveStorage()` do not invoke factories. The first `drive.use(name)` creates the driver and caches the resulting Disk after successful creation. Subsequent uses of that name return the same Disk. A factory exception propagates to the caller; unused factories do not affect other disks.

`prepareDriveStorage()` only creates directories declared by object configurations with `driver: 'fs'`. A custom driver owns any required preparation and asynchronous SDK initialization, including directories for filesystem drivers returned by a factory. Factories do not add initialization or shutdown hooks: resources needing application lifecycle management should be owned by an application Provider. The default Provider also preserves a factory named `s3` when filtering the template's empty S3 placeholder.

Standalone callers use the same configuration with `createDriveManager(config, { fakes: { location } })`. Flydrive's `fake()` and `restore()` continue to work: faking an unused disk does not invoke its factory, and restoring a previously created disk returns its cached instance.

### Serializable configuration boundaries

Factories belong in TypeScript configuration. YAML and JSON can store driver options but cannot represent the factory. `AppDriveDiskConfig` continues to describe object configurations; `DriveDriverFactory` describes the function, and `AppDriveDiskDefinition` is their union. Code reading `config.disks[name].driver` must first narrow out functions.

`parseDriveDiskConfig()` validates object configurations and never invokes factories. Storage passed to another process, such as a standalone Host's `host.artifact`, needs an object configuration of `fs`, `s3` or `oss`.

## Drivers from plugins

A plugin adds a storage type in three steps: describe the driver, declare its settings as a configuration variant, and register it when the plugin starts. Neither `@nocobase/drive` nor the File plugin changes.

```ts
import {
  defineDriveDriverVariant,
  driveDriversToken,
  type DriveDiskSettings,
  type DriveDriverDefinition,
} from '@nocobase/app-server/drive';

export interface WebdavDisk extends DriveDiskSettings {
  driver: 'webdav';
  url: string;
  password?: string;
}

declare module '@nocobase/drive' {
  interface DriveDiskConfigs {
    webdav: WebdavDisk;
  }
}

export const webdav: DriveDriverDefinition<WebdavDisk> = {
  driver: 'webdav',
  label: {
    ns: '@acme/app-plugin-webdav',
    key: 'label',
    defaultValue: 'WebDAV',
  },
  parse: parseWebdavDisk, // throws DriveDiskConfigError naming the field
  createDriver: (disk) => new WebdavDriver(disk), // a Flydrive driver
  immutableFields: ['url'],
  // Called for incomplete disks too, so a missing or invalid address must not throw.
  describeLocation: ({ url }) =>
    url && URL.canParse(url) ? { summary: new URL(url).host } : {},
  fields: [
    { path: 'url', type: 'string', label: 'Address', required: true },
    { path: 'password', type: 'string', label: 'Password', secret: true },
  ],
};
```

In the server plugin, declare the variant. It validates stored disks even where no plugin has started, such as in `config check`:

```ts
defineServerPlugin({
  // ...
  requiredConfigSections: ['drive'],
  configVariants: [defineDriveDriverVariant(webdav)],
});
```

In its service provider, register the driver and remove it again on shutdown:

```ts
override async boot(): Promise<void> {
  this.remove = this.app.container.resolve(driveDriversToken).register(webdav);
}

override async shutdown(): Promise<void> {
  this.remove?.();
}
```

- `fields` drives the form on the settings page and the rules of the configuration. Mark every credential `secret: true`: it is stored encrypted and only ever reported as set or not set.
- `immutableFields` lists what decides where the files are, such as an address or a bucket. Those fields cannot change after the disk is added, because existing files would no longer be found.
- `describeLocation` must not return credentials or absolute server paths.
- `when` shows a field only for certain values of another. `formOnly` marks a choice only the form knows, which is never saved.
- The name `custom` is reserved for factories.
- To show an icon or a form of its own, the plugin's client provider registers `{ driver, icon, settingsForm }` with `clientDriveDriversToken` from `@nocobase/app-plugin-file/client`. The dialog still validates, tests and saves the disk.

Verify a plugin driver by adding a disk on the settings page, uploading and downloading a file, then changing a setting that is not immutable and downloading the file again.
