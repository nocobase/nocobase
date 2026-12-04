import path from 'node:path';

export const JUST_BASH_BUNDLE_DIR: string = path.resolve(
  import.meta.dirname,
  '../../node_modules/.cache/just-bash-bundle',
);
