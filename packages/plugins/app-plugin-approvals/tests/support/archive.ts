import {
  readZip,
  writeZip,
  type ZipEntry,
} from '../../server/definitions/zip.js';
export function packageArchive(entries: readonly ZipEntry[]) {
  return writeZip(entries);
}
export function archiveEntries(data: Buffer) {
  return readZip(data, 1 << 20);
}
