/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Document } from '@langchain/core/documents';
import { posix } from 'node:path';
import { buffer } from 'node:stream/consumers';
import * as zlib from 'node:zlib';

const MAX_PART_BYTES = 8 * 1024 * 1024;
const MAX_XML_BYTES = 64 * 1024 * 1024;
const MC_NAMESPACE = 'http://schemas.openxmlformats.org/markup-compatibility/2006';

// Adapted from the v3 document extractor. Keep the v2 plain-text format, including speaker notes.
function readPart(
  data: Buffer,
  root: 'sld' | 'notes' | 'Relationships',
  parser: import('saxes').SaxesParser<{ xmlns: true }>,
): string {
  const lines: string[] = [];
  const alternatives: { lineCount: number; paragraph: string }[] = [];
  let depth = 0;
  let skipDepth = 0;
  let inText = false;
  let paragraph = '';
  let notePath = '';
  const append = (value: string) => {
    if (inText) paragraph += value;
  };
  parser.on('doctype', () => {
    throw new Error('Unexpected PPTX document type.');
  });
  parser.on('opentag', (tag) => {
    if (++depth > 128) throw new Error('PPTX XML is too deeply nested.');
    if (depth === 1 && tag.local !== root) throw new Error('Invalid PPTX part.');
    if (root === 'Relationships') {
      const { Type, Target, TargetMode } = tag.attributes;
      if (
        tag.local === 'Relationship' &&
        Type?.value.endsWith('/notesSlide') &&
        TargetMode?.value !== 'External' &&
        Target?.value
      ) {
        // Resolve against the slide's directory. ZIP entry names have no leading slash.
        notePath = posix.resolve('/ppt/slides', Target.value).slice(1);
      }
      return;
    }
    if (skipDepth) return;
    if (tag.uri === MC_NAMESPACE) {
      // Prefer the first branch with readable text, including runs inside an unfinished paragraph.
      if (tag.local === 'AlternateContent') {
        alternatives.push({ lineCount: lines.length, paragraph });
      } else if (tag.local === 'Choice' || tag.local === 'Fallback') {
        const start = alternatives.at(-1);
        if (start && (lines.length > start.lineCount || paragraph.slice(start.paragraph.length).trim())) {
          skipDepth = depth;
        } else if (start) {
          paragraph = start.paragraph;
        }
      }
      return;
    }
    inText = tag.local === 't';
    if (tag.local === 'br') paragraph += '\n';
  });
  parser.on('text', append);
  parser.on('cdata', append);
  parser.on('closetag', (tag) => {
    depth--;
    if (skipDepth) {
      if (depth < skipDepth) skipDepth = 0;
      return;
    }
    inText = false;
    if (tag.uri === MC_NAMESPACE && tag.local === 'AlternateContent') alternatives.pop();
    if (tag.local === 'p') {
      if (paragraph.trim()) lines.push(paragraph);
      paragraph = '';
    }
  });
  parser.write(new TextDecoder('utf-8', { fatal: true }).decode(data)).close();
  return root === 'Relationships' ? notePath : lines.join('\n');
}

export async function loadPptx(filePath: string): Promise<Document[]> {
  const { openPromise } = await import('yauzl');
  const { SaxesParser } = await import('saxes');
  const archive = await openPromise(filePath, { autoClose: false });
  const slides = new Map<number, string>();
  const notes = new Map<string, string>();
  const links = new Map<number, string>();
  let remaining = MAX_XML_BYTES;
  try {
    if (archive.entryCount > 100_000) throw new Error('Too many PPTX entries.');
    for await (const entry of archive.eachEntry()) {
      const slide = /^ppt\/slides\/slide(\d+)\.xml$/.exec(entry.fileName);
      const rel = /^ppt\/slides\/_rels\/slide(\d+)\.xml\.rels$/.exec(entry.fileName);
      if (!slide && !rel && !/^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(entry.fileName)) continue;
      remaining -= entry.uncompressedSize;
      if (entry.uncompressedSize > MAX_PART_BYTES || remaining < 0) {
        throw new Error('PPTX XML exceeds its byte budget.');
      }
      const data = await buffer(await archive.openReadStreamPromise(entry));
      if ('crc32' in zlib && typeof zlib.crc32 === 'function' && zlib.crc32(data) !== entry.crc32) {
        throw new Error('Corrupt PPTX part.');
      }
      const parser = new SaxesParser({ xmlns: true });
      if (slide) {
        const number = Number(slide[1]);
        if (!Number.isSafeInteger(number) || slides.has(number)) throw new Error('Invalid PPTX slide number.');
        slides.set(number, readPart(data, 'sld', parser));
      } else if (rel) {
        links.set(Number(rel[1]), readPart(data, 'Relationships', parser));
      } else {
        notes.set(entry.fileName, readPart(data, 'notes', parser));
      }
    }
  } finally {
    archive.close();
  }
  const pageContent = [...slides.keys()]
    .sort((a, b) => a - b)
    .flatMap((n) => {
      // Notes are numbered independently. Only fall back to matching numbers if the deck has no slide relationships.
      const notePath = links.size ? links.get(n) : `ppt/notesSlides/notesSlide${n}.xml`;
      return [slides.get(n), notePath && notes.get(notePath)];
    })
    .filter(Boolean)
    .join('\n');
  return pageContent ? [new Document({ pageContent, metadata: { source: filePath } })] : [];
}
