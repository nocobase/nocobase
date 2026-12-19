# @nocobase/tar

## 3.0.0-beta.1

### Patch Changes

- 29323f4: Speed up single-pass scans of large gzip archives on systems without pigz.
- 1fce6dc: Validate archive entries and read selected files in one pass in a child process.
- 3c72762: Read release archives in one pass inside the calling process, inflating with pigz when it is installed and with Node's zlib otherwise, so no second Node.js process is started, and skip the full entry list when only selected files are needed.
- cf23bfe: Start all NocoBase 3 packages below `3.0.0` on the `3.0.0-beta.x` version line (beginning at `3.0.0-beta.1`) to avoid confusion with NocoBase 2 and avoid `0.x` semver caret breaks after exiting prerelease, and republish `>=3.0.0` packages against the updated workspace dependency ranges.

## 3.0.0-beta.0

## 0.1.0-beta.0

### Minor Changes

- 10b3e72: Add shared tar archive creation, inspection and extraction with native compression, safe entry checks and a Node.js fallback.

## 0.0.1

Initial release.
