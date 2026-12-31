import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { imageRelease } from './image-release.mjs';

export { Registry } from './image-release.mjs';

const { editions, prepareImages, publishImages, run } = imageRelease({
  editionLabel: 'com.nocobase.studio.edition',
  images: {
    studio: { description: 'NocoBase Studio', prefix: '' },
    'studio-ee': { description: 'NocoBase Studio EE', prefix: 'ee_' },
    'studio-ce': { description: 'NocoBase Studio CE', prefix: 'ce_' },
  },
});
export { editions, prepareImages, publishImages };

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  await run();
}
