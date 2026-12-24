import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { imageRelease } from './image-release.mjs';

export { Registry } from './image-release.mjs';

const { editions, prepareImages, publishImages, run } = imageRelease({
  editionLabel: 'com.nocobase.multi-tenant-platform.edition',
  images: {
    'multi-tenant-platform': {
      description: 'NocoBase Multi-tenant Platform',
      prefix: '',
    },
  },
});
export { editions, prepareImages, publishImages };

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  await run();
}
