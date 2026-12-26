/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Readable } from 'node:stream';
import { finished, pipeline } from 'node:stream/promises';
import { createGunzip } from 'node:zlib';
import * as tar from 'tar';

export async function extractTarball(source: Readable, cwd: string, strip = 0) {
  const gunzip = createGunzip();
  await pipeline(source, gunzip, async () => {
    // tar can stop at the end of the archive before gzip has validated its trailer.
    await tar.extract({ input: gunzip.iterator({ destroyOnReturn: false }), cwd, strip });
    await finished(gunzip.resume());
  });
}
