import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

/**
 * A copy of an App that a control plane creates on a node claims the App's volume first. The volume is created for the
 * claim alone, so one someone left under the same ID is refused rather than reused, and the claim, kept inside the
 * volume, is what later proves the volume was created for it: releasing the copy removes the volume only then.
 */
const marker = '.nocobase-volume-claim';

/** What claiming needs from the node's App Host. */
export interface VolumeClaimHost {
  getStatus(input: { scope?: string; appIds: string[] }): Promise<{
    deployments: readonly { appId: string; scopeId?: string | null }[];
  }>;
  removeDeployment(
    appId: string,
    options: { purgeData: boolean },
  ): Promise<unknown>;
}

function coded(message: string, code: string): Error {
  return Object.assign(new Error(message), { code });
}

async function claimedBy(volume: string, claim: string): Promise<boolean> {
  try {
    return (await readFile(path.join(volume, marker), 'utf8')) === claim;
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === 'ENOENT' || code === 'ENOTDIR') return false;
    throw error;
  }
}

/**
 * Whether this scope runs the App, refusing an App another controller runs. The Host answers a query by scope from its
 * own record of which scope deployed the App, which holds even while the App's first deployment has failed and its
 * status carries no scope yet. An App without a scope that the scoped query does not show is this one's only when its
 * volume carries this claim.
 */
async function registered(
  host: VolumeClaimHost,
  scopeId: string,
  volume: string,
  appId: string,
  claim: string,
): Promise<boolean> {
  const own = await host.getStatus({ scope: scopeId, appIds: [appId] });
  if (own.deployments.some((item) => item.appId === appId)) return true;
  const app = (await host.getStatus({ appIds: [appId] })).deployments.find(
    (item) => item.appId === appId,
  );
  if (!app) return false;
  if (app.scopeId === scopeId) return true;
  if (!app.scopeId && (await claimedBy(volume, claim))) return true;
  throw coded('App belongs to another scope.', 'APP_OWNED_BY_OTHER_SCOPE');
}

/**
 * Creates `<volumesDir>/<appId>` for the claim, or confirms the claim already created it. A directory holding anything,
 * a file or a link under the ID is refused with `APP_VOLUME_OCCUPIED`; only an empty directory is taken over. The
 * volume appears with its claim already inside, so an interrupted claim never leaves a volume it cannot prove.
 */
export async function claimAppVolume(
  host: VolumeClaimHost,
  scopeId: string,
  volumesDir: string,
  appId: string,
  claim: string,
): Promise<void> {
  const volume = path.join(volumesDir, appId);
  await registered(host, scopeId, volume, appId, claim);
  if (await claimedBy(volume, claim)) return;
  const staging = path.join(volumesDir, `.claim-${claim}`);
  await mkdir(staging, { recursive: true, mode: 0o700 });
  try {
    await writeFile(path.join(staging, marker), claim, { mode: 0o600 });
    // Renaming a directory never replaces one that holds anything, nor a file or a link.
    await rename(staging, volume);
  } catch (error) {
    await rm(staging, { recursive: true, force: true });
    const code = (error as NodeJS.ErrnoException).code;
    if (code !== 'EEXIST' && code !== 'ENOTEMPTY' && code !== 'ENOTDIR')
      throw error;
    if (await claimedBy(volume, claim)) return;
    throw coded(
      'Another volume is kept under the App ID.',
      'APP_VOLUME_OCCUPIED',
    );
  }
}

/**
 * Removes the App's copy, and its volume only when the claim created it; a volume the claim cannot prove stays with
 * everything in it. Answers whether the volume was removed.
 */
export async function releaseAppVolume(
  host: VolumeClaimHost,
  scopeId: string,
  volumesDir: string,
  appId: string,
  claim: string,
): Promise<boolean> {
  const volume = path.join(volumesDir, appId);
  const known = await registered(host, scopeId, volume, appId, claim);
  const owned = await claimedBy(volume, claim);
  if (known) await host.removeDeployment(appId, { purgeData: owned });
  else if (owned) await rm(volume, { recursive: true, force: true });
  await rm(path.join(volumesDir, `.claim-${claim}`), {
    recursive: true,
    force: true,
  });
  return owned;
}
