import { driveManagerToken } from '@nocobase/app-server/drive';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { databaseManagerToken, type Repository } from '@nocobase/db';
import type { ServiceToken } from '@nocobase/service-provider';

export const appearanceAssetsCollection = 'configAppearanceAssets';

/** Where the brand images live on a disk; nothing else is ever read from or written to it by this plugin. */
const PREFIX = 'appearance';
/** The names an upload generates. */
export const APPEARANCE_ASSET_FILE_PATTERN: RegExp =
  /^[0-9a-f-]{36}\.(png|jpe?g|webp|svg|ico)$/u;

type DriveManager =
  typeof driveManagerToken extends ServiceToken<infer T> ? T : never;
type DriveDisk = ReturnType<DriveManager['use']>;
type Application = Pick<AppPluginApplication, 'config' | 'container'>;

interface AppearanceAssetRecord {
  readonly file: string;
  readonly disk: string;
  readonly size: number;
  readonly createdAt: Date | string;
}

const keyOf = (file: string) => `${PREFIX}/${file}`;

const records = (app: Application): Repository<AppearanceAssetRecord> =>
  app.container
    .resolve(databaseManagerToken)
    .repository<AppearanceAssetRecord>(appearanceAssetsCollection);

/** The default disk with its name, or undefined when the application has none it can use. */
export function defaultAppearanceDisk(
  app: Application,
): { readonly name: string; readonly disk: DriveDisk } | undefined {
  const name = app.config.get<{ readonly default?: string }>('drive')?.default;
  if (!name || !app.container.has(driveManagerToken)) return undefined;
  try {
    return { name, disk: app.container.resolve(driveManagerToken).use(name) };
  } catch {
    return undefined;
  }
}

/** Stores an image on `target` and records the disk that holds it. */
export async function storeAppearanceAsset(
  app: Application,
  target: { readonly name: string; readonly disk: DriveDisk },
  file: string,
  bytes: Uint8Array,
  contentType: string,
): Promise<void> {
  await target.disk.put(keyOf(file), bytes, { contentType });
  try {
    await records(app).createOne({
      values: {
        file,
        disk: target.name,
        size: bytes.byteLength,
        createdAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    await target.disk.delete(keyOf(file)).catch(() => undefined);
    throw error;
  }
}

/**
 * An image's bytes from the disk its record names, or from the default disk when it has no record yet; undefined when
 * there is none.
 */
export async function readAppearanceAsset(
  app: Application,
  file: string,
): Promise<Uint8Array | undefined> {
  if (!app.container.has(driveManagerToken)) return undefined;
  const record = await records(app).findOne({ filter: { file } });
  const disk = record
    ? await app.container
        .resolve(driveManagerToken)
        .useRecorded(record.disk)
        .catch(() => undefined)
    : defaultAppearanceDisk(app)?.disk;
  if (!disk || !(await disk.exists(keyOf(file)))) return undefined;
  return disk.getBytes(keyOf(file));
}

/**
 * Records the images the default disk holds without a record: those uploaded before disks were recorded, or by an
 * instance of an earlier release during a rolling upgrade. The disk is taken when called, so a default disk changed
 * meanwhile does not mislead it, and an image is only recorded where it was found.
 */
export async function recordExistingAppearanceAssets(
  app: Application,
  signal?: AbortSignal,
): Promise<void> {
  const target = defaultAppearanceDisk(app);
  if (!target) return;
  let paginationToken: string | undefined;
  do {
    let page;
    try {
      page = await target.disk.listAll(PREFIX, { paginationToken });
    } catch (error) {
      // A local disk that never held an image has no such directory.
      if (isMissingDirectory(error)) return;
      throw error;
    }
    for (const object of page.objects) {
      if (signal?.aborted) return;
      if (!object.isFile || !APPEARANCE_ASSET_FILE_PATTERN.test(object.name))
        continue;
      const filter = { file: object.name };
      if (await records(app).exists({ filter })) continue;
      const metadata = await object.getMetaData();
      try {
        await records(app).createOne({
          values: {
            file: object.name,
            disk: target.name,
            size: metadata.contentLength,
            createdAt: metadata.lastModified.toISOString(),
          },
        });
      } catch (error) {
        // Another instance starting at the same time may have recorded it.
        if (!(await records(app).exists({ filter }))) throw error;
      }
    }
    paginationToken = page.paginationToken;
  } while (paginationToken && !signal?.aborted);
}

function isMissingDirectory(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const { code, cause } = error as { code?: unknown; cause?: unknown };
  return code === 'ENOENT' || isMissingDirectory(cause);
}
