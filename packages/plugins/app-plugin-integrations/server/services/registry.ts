import type {
  ConnectionPlatform,
  ConnectionPlatformRegistry,
} from '../tokens.js';

const PLATFORM_ID = /^[a-z][a-z0-9-]{0,63}$/;

/** The platforms platform plugins registered from their providers' `boot()`. */
export class DefaultConnectionPlatformRegistry implements ConnectionPlatformRegistry {
  private readonly platforms = new Map<string, ConnectionPlatform>();

  public register(platform: ConnectionPlatform): void {
    if (!PLATFORM_ID.test(platform.id)) {
      throw new Error(
        `Connection platform id "${platform.id}" must be lowercase letters, digits and hyphens.`,
      );
    }
    if (this.platforms.has(platform.id)) {
      throw new Error(
        `Connection platform "${platform.id}" is already registered.`,
      );
    }
    const secretFields = new Set(platform.secretFields);
    if (secretFields.size !== platform.secretFields.length) {
      throw new Error(
        `Connection platform "${platform.id}" lists a secret field twice.`,
      );
    }
    this.platforms.set(platform.id, platform);
  }

  public get(id: string): ConnectionPlatform | undefined {
    return this.platforms.get(id);
  }

  public list(): readonly ConnectionPlatform[] {
    return [...this.platforms.values()];
  }
}
