/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { deflateRawSync, inflateRawSync } from 'zlib';

/**
 * kkFileView 5 renders .xlsx in the browser (Luckysheet + LuckyExcel) instead of converting it server-side. LuckyExcel
 * places every cell from its `r` reference, so a workbook written with positional `<row>`/`<c>` elements - no `r`
 * attribute, which quotation/export tools and some generators do produce - parses into an empty sheet. Inline strings
 * (`t="inlineStr"`) additionally come through with a leading apostrophe.
 *
 * The preview proxy therefore hands the preview service a normalized copy: rows and cells get their `r` reference and
 * inline strings are written as `t="str"` values, which is the same data in a shape every reader accepts.
 */
const SPREADSHEET_EXTENSIONS = ['xlsx', 'xlsm'];

/** Largest workbook we buffer and rewrite; bigger files are served untouched. */
const MAX_SPREADSHEET_BYTES = 20 * 1024 * 1024;

const SIGNATURE_EOCD = 0x06054b50;
const SIGNATURE_CENTRAL = 0x02014b50;
const SIGNATURE_LOCAL = 0x04034b50;
const METHOD_STORE = 0;
const METHOD_DEFLATE = 8;

export const isNormalizableSpreadsheet = (extname: string | undefined): boolean =>
  SPREADSHEET_EXTENSIONS.includes(
    String(extname || '')
      .toLowerCase()
      .replace(/^\./, ''),
  );

const columnToIndex = (letters: string): number => {
  let index = 0;
  for (const char of letters) {
    index = index * 26 + (char.charCodeAt(0) - 64);
  }
  return index;
};

const indexToColumn = (index: number): string => {
  let value = index;
  let name = '';
  while (value > 0) {
    const remainder = (value - 1) % 26;
    name = String.fromCharCode(65 + remainder) + name;
    value = Math.floor((value - 1) / 26);
  }
  return name;
};

/** Rewrite one worksheet: inline strings become plain values and every row/cell gains its `r` reference. */
export const normalizeWorksheetXml = (xml: string): string => {
  let out = xml;

  // 1. `<c ... t="inlineStr"><is><t>text</t>...</is></c>` -> `<c ... t="str"><v>text</v></c>`. The inner text is already
  // XML-escaped in the source, so it is copied verbatim.
  out = out.replace(
    /<c\b([^>]*?)\st="inlineStr"([^>]*)>([\s\S]*?)<\/c>/g,
    (match, before: string, after: string, body) => {
      const texts = Array.from(body.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)).map((found) => found[1]);
      if (!texts.length) {
        return match;
      }
      const attributes = `${before}${after}`.replace(/\s+/g, ' ').trim();
      return `<c${attributes ? ` ${attributes}` : ''} t="str"><v>${texts.join('')}</v></c>`;
    },
  );

  // 2. Row references.
  let rowSequence = 0;
  out = out.replace(/<row\b([^>]*?)(\/?)>/g, (match, attributes: string, selfClose: string) => {
    const existing = /\br\s*=\s*"(\d+)"/.exec(attributes);
    if (existing) {
      rowSequence = Number(existing[1]);
      return match;
    }
    rowSequence += 1;
    return `<row r="${rowSequence}"${attributes}${selfClose}>`;
  });

  // 3. Cell references, resolved per row so the column index restarts on every row.
  out = out.replace(/<row\b([^>]*)>([\s\S]*?)<\/row>/g, (match, attributes: string, body: string) => {
    const rowNumber = Number((/\br\s*=\s*"(\d+)"/.exec(attributes) || [])[1] || 0);
    if (!rowNumber) {
      return match;
    }
    let column = 0;
    const rewritten = body.replace(/<c\b([^>]*?)(\/?)>/g, (cell, cellAttributes: string, selfClose: string) => {
      const existing = /\br\s*=\s*"([A-Z]+)\d*"/.exec(cellAttributes);
      if (existing) {
        column = columnToIndex(existing[1]);
        return cell;
      }
      column += 1;
      return `<c r="${indexToColumn(column)}${rowNumber}"${cellAttributes}${selfClose}>`;
    });
    return `<row${attributes}>${rewritten}</row>`;
  });

  return out;
};

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let value = i;
    for (let bit = 0; bit < 8; bit += 1) {
      value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    }
    table[i] = value;
  }
  return table;
})();

const crc32 = (buffer: Buffer): number => {
  let crc = -1;
  for (const byte of buffer) {
    crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ -1) >>> 0;
};

interface ZipEntry {
  name: string;
  nameBytes: Buffer;
  flags: number;
  method: number;
  modTime: number;
  modDate: number;
  versionMadeBy: number;
  versionNeeded: number;
  internalAttributes: number;
  externalAttributes: number;
  /** Compressed bytes as stored in the archive. */
  data: Buffer;
  /** Uncompressed size, only needed for the rebuilt local header. */
  uncompressedSize: number;
  crc: number;
}

const findEndOfCentralDirectory = (buffer: Buffer): number => {
  const start = Math.max(0, buffer.length - 22 - 0xffff);
  for (let offset = buffer.length - 22; offset >= start; offset -= 1) {
    if (buffer.readUInt32LE(offset) === SIGNATURE_EOCD) {
      return offset;
    }
  }
  return -1;
};

const readZipEntries = (buffer: Buffer): ZipEntry[] => {
  const eocd = findEndOfCentralDirectory(buffer);
  if (eocd < 0) {
    throw new Error('zip: end of central directory not found');
  }
  const count = buffer.readUInt16LE(eocd + 10);
  let offset = buffer.readUInt32LE(eocd + 16);
  const entries: ZipEntry[] = [];

  for (let i = 0; i < count; i += 1) {
    if (offset + 46 > buffer.length || buffer.readUInt32LE(offset) !== SIGNATURE_CENTRAL) {
      throw new Error('zip: broken central directory');
    }
    const nameLength = buffer.readUInt16LE(offset + 28);
    const extraLength = buffer.readUInt16LE(offset + 30);
    const commentLength = buffer.readUInt16LE(offset + 32);
    const localOffset = buffer.readUInt32LE(offset + 42);
    const nameBytes = Buffer.from(buffer.subarray(offset + 46, offset + 46 + nameLength));

    if (localOffset + 30 > buffer.length || buffer.readUInt32LE(localOffset) !== SIGNATURE_LOCAL) {
      throw new Error('zip: broken local header');
    }
    const localNameLength = buffer.readUInt16LE(localOffset + 26);
    const localExtraLength = buffer.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + localNameLength + localExtraLength;
    const compressedSize = buffer.readUInt32LE(offset + 20);

    entries.push({
      name: nameBytes.toString('utf8'),
      nameBytes,
      flags: buffer.readUInt16LE(offset + 8),
      method: buffer.readUInt16LE(offset + 10),
      modTime: buffer.readUInt16LE(offset + 12),
      modDate: buffer.readUInt16LE(offset + 14),
      versionMadeBy: buffer.readUInt16LE(offset + 4),
      versionNeeded: buffer.readUInt16LE(offset + 6),
      internalAttributes: buffer.readUInt16LE(offset + 36),
      externalAttributes: buffer.readUInt32LE(offset + 38),
      data: Buffer.from(buffer.subarray(dataStart, dataStart + compressedSize)),
      uncompressedSize: buffer.readUInt32LE(offset + 24),
      crc: buffer.readUInt32LE(offset + 16),
    });

    offset += 46 + nameLength + extraLength + commentLength;
  }

  return entries;
};

const writeZip = (entries: ZipEntry[]): Buffer => {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let localOffset = 0;

  for (const entry of entries) {
    const header = Buffer.alloc(30);
    header.writeUInt32LE(SIGNATURE_LOCAL, 0);
    header.writeUInt16LE(entry.versionNeeded, 4);
    header.writeUInt16LE(entry.flags & ~0x08, 6);
    header.writeUInt16LE(entry.method, 8);
    header.writeUInt16LE(entry.modTime, 10);
    header.writeUInt16LE(entry.modDate, 12);
    header.writeUInt32LE(entry.crc, 14);
    header.writeUInt32LE(entry.data.length, 18);
    header.writeUInt32LE(entry.uncompressedSize, 22);
    header.writeUInt16LE(entry.nameBytes.length, 26);
    header.writeUInt16LE(0, 28);

    localParts.push(header, entry.nameBytes, entry.data);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(SIGNATURE_CENTRAL, 0);
    central.writeUInt16LE(entry.versionMadeBy, 4);
    central.writeUInt16LE(entry.versionNeeded, 6);
    central.writeUInt16LE(entry.flags & ~0x08, 8);
    central.writeUInt16LE(entry.method, 10);
    central.writeUInt16LE(entry.modTime, 12);
    central.writeUInt16LE(entry.modDate, 14);
    central.writeUInt32LE(entry.crc, 16);
    central.writeUInt32LE(entry.data.length, 20);
    central.writeUInt32LE(entry.uncompressedSize, 24);
    central.writeUInt16LE(entry.nameBytes.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(entry.internalAttributes, 36);
    central.writeUInt32LE(entry.externalAttributes, 38);
    central.writeUInt32LE(localOffset, 42);

    centralParts.push(central, entry.nameBytes);
    localOffset += 30 + entry.nameBytes.length + entry.data.length;
  }

  const centralDirectory = Buffer.concat(centralParts);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(SIGNATURE_EOCD, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralDirectory.length, 12);
  end.writeUInt32LE(localOffset, 16);
  end.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDirectory, end]);
};

const isWorksheet = (name: string): boolean => /^xl\/worksheets\/[^/]+\.xml$/.test(name);

/**
 * Normalize every worksheet of a workbook. Returns `null` when nothing had to change, the file is not a workbook we can
 * rewrite, or the rewritten archive does not read back cleanly - callers then serve the original bytes.
 */
export const normalizeWorkbook = (buffer: Buffer): Buffer | null => {
  if (!buffer || buffer.length < 22 || buffer.length > MAX_SPREADSHEET_BYTES) {
    return null;
  }
  // Every xlsx starts with a local file header; bail out early for anything else.
  if (buffer.readUInt32LE(0) !== SIGNATURE_LOCAL) {
    return null;
  }

  let entries: ZipEntry[];
  try {
    entries = readZipEntries(buffer);
  } catch {
    return null;
  }

  let changed = false;
  for (const entry of entries) {
    if (!isWorksheet(entry.name)) {
      continue;
    }
    if (entry.method !== METHOD_STORE && entry.method !== METHOD_DEFLATE) {
      // Exotic compression: leave the archive alone instead of risking a corrupt package.
      return null;
    }
    let xml: string;
    try {
      const raw = entry.method === METHOD_DEFLATE ? inflateRawSync(entry.data) : entry.data;
      xml = raw.toString('utf8');
    } catch {
      return null;
    }
    const normalized = normalizeWorksheetXml(xml);
    if (normalized === xml) {
      continue;
    }
    const raw = Buffer.from(normalized, 'utf8');
    entry.method = METHOD_DEFLATE;
    entry.data = deflateRawSync(raw, { level: 6 });
    entry.uncompressedSize = raw.length;
    entry.crc = crc32(raw);
    changed = true;
  }

  if (!changed) {
    return null;
  }

  let output: Buffer;
  try {
    output = writeZip(entries);
    // Read the archive back so a bug in the writer can never reach the preview service.
    readZipEntries(output);
  } catch {
    return null;
  }
  return output;
};
