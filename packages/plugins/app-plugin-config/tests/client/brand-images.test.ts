import { expect, it, vi } from 'vitest';

import { imageSrc } from '../../client/pages/settings/brand-images.js';

// A build whose static files are published on a CDN, below the mount path /main: the template's build test proves that
// resolveAssetUrl answers this way there; this pins which of the two each brand image uses.
vi.mock('@nocobase/app-client', () => ({
  resolveAssetUrl: (path: string) =>
    /^[a-z]+:/iu.test(path)
      ? path
      : `https://cdn.example.com/releases/v1${path}`,
  resolveAppUrl: (path: string) =>
    /^[a-z]+:/iu.test(path) ? path : `/main${path}`,
}));

it('loads uploaded images from the application and shipped ones from the build', () => {
  expect(imageSrc('/api/config/appearance/assets/a.svg')).toBe(
    '/main/api/config/appearance/assets/a.svg',
  );
  expect(imageSrc('/logo.svg')).toBe(
    'https://cdn.example.com/releases/v1/logo.svg',
  );
  // A path that only starts like the API is a shipped file.
  expect(imageSrc('/apis/logo.svg')).toBe(
    'https://cdn.example.com/releases/v1/apis/logo.svg',
  );
  expect(imageSrc('https://images.example.com/a.png')).toBe(
    'https://images.example.com/a.png',
  );
  expect(imageSrc('')).toBe('');
});
