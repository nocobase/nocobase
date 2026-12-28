/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { strToU8, zipSync } from 'fflate';
import { loadByWorker } from '../document-loader';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import * as XLSX from 'xlsx';

describe('Document loader worker', () => {
  const tempDirs: string[] = [];

  const createTempFile = async (filename: string, content: string | Buffer) => {
    const tempDir = await mkdtemp(path.join(os.tmpdir(), 'nocobase-document-loader-test-'));
    tempDirs.push(tempDir);
    const filePath = path.join(tempDir, filename);
    await writeFile(filePath, content);
    return filePath;
  };

  afterEach(async () => {
    await Promise.all(tempDirs.splice(0).map((tempDir) => rm(tempDir, { recursive: true, force: true })));
  });

  it('loads text files by path', async () => {
    const filePath = await createTempFile('source.txt', 'hello knowledge base\nsecond line\n');

    const documents = await loadByWorker('.txt', {
      filePath,
      mimeType: 'text/plain',
    });

    expect(documents).toHaveLength(1);
    expect(documents[0].pageContent).toBe('hello knowledge base\nsecond line\n');
    expect(documents[0].metadata.source).toBe(filePath);
  });

  it('loads xlsx files by path', async () => {
    const worksheet = XLSX.utils.aoa_to_sheet([
      ['name', 'value'],
      ['alpha', 1],
    ]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1');
    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    const filePath = await createTempFile('source.xlsx', buffer);

    const documents = await loadByWorker('.xlsx', {
      filePath,
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });

    expect(documents).toHaveLength(1);
    expect(documents[0].pageContent).toBe('Sheet: Sheet1\nname\tvalue\nalpha\t1');
    expect(documents[0].metadata.source).toBe(filePath);
  });

  const createPptx = async (files: Record<string, string>) => {
    const parts = Object.fromEntries(Object.entries(files).map(([name, xml]) => [name, strToU8(xml)]));
    return createTempFile('source.pptx', Buffer.from(zipSync(parts)));
  };

  const slide = (content: string) =>
    `<p:sld xmlns:p="urn:p" xmlns:a="urn:a"><p:cSld><p:spTree>${content}</p:spTree></p:cSld></p:sld>`;
  const paragraph = (text: string) => `<a:p><a:r><a:t>${text}</a:t></a:r></a:p>`;
  const notesLink = (target = '../notesSlides/notesSlide1.xml', mode = 'Internal') =>
    `<Relationships><Relationship Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/notesSlide" Target="${target}" TargetMode="${mode}"/></Relationships>`;
  const alternatives = (choices: string[], fallback: string) =>
    `<mc:AlternateContent xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006">
      ${choices.map((content) => `<mc:Choice Requires="a">${content}</mc:Choice>`).join('')}
      <mc:Fallback>${fallback}</mc:Fallback></mc:AlternateContent>`;
  const notes = (content: string) => `<p:notes xmlns:p="urn:p" xmlns:a="urn:a">${content}</p:notes>`;
  const slideNumber = (value: number) => `<a:p><a:fld type="slidenum"><a:t>${value}</a:t></a:fld></a:p>`;

  it('loads one plain-text document, preserving table text and matching notes by relationship', async () => {
    const filePath = await createPptx({
      'ppt/slides/slide10.xml': slide(paragraph('End')),
      'ppt/slides/slide2.xml': slide(`<a:tbl><a:tr><a:tc>${paragraph('A &amp; B')}</a:tc></a:tr></a:tbl>`),
      'ppt/notesSlides/notesSlide1.xml': notes(paragraph('Follow up')),
      'ppt/slides/_rels/slide2.xml.rels': notesLink(),
      'ppt/slides/slide1.xml': slide(paragraph('Start')),
    });
    const documents = await loadByWorker('.pptx', { filePath });
    expect(documents).toHaveLength(1);
    expect(documents[0].metadata).toEqual({ source: filePath });
    expect(documents[0].pageContent).toBe('Start\nA & B\nFollow up\nEnd');
  });

  it('keeps runs, soft breaks, repeated text and grouped shapes without duplicating fallback text', async () => {
    const content = `<mc:AlternateContent xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006">
      <mc:Choice><p:grpSp><a:p><a:r><a:t>数</a:t></a:r><a:r><a:t>据</a:t></a:r><a:br/><a:r><a:t>1</a:t></a:r></a:p></p:grpSp></mc:Choice>
      <mc:Fallback>${paragraph('Duplicate')}</mc:Fallback></mc:AlternateContent>${paragraph('1')}`;
    const filePath = await createPptx({ 'ppt/slides/slide1.xml': slide(content) });
    const [doc] = await loadByWorker('.pptx', { filePath });
    expect(doc.pageContent).toBe('数据\n1\n1');
  });

  it('reads just one alternative per shape without deduplicating text across shapes', async () => {
    const first = alternatives([paragraph('120'), paragraph('80')], paragraph('Fallback'));
    const second = alternatives([paragraph('120'), paragraph('120')], paragraph('Fallback'));
    const filePath = await createPptx({ 'ppt/slides/slide1.xml': slide(first + second) });
    const [doc] = await loadByWorker('.pptx', { filePath });
    expect(doc.pageContent).toBe('120\n120');
  });

  it('uses the first readable choice and falls back when no choice has text', async () => {
    const first = alternatives(['<p:pic/>', paragraph('Choice')], paragraph('Duplicate'));
    const second = alternatives(['<p:pic/>', paragraph(' ')], paragraph('Fallback'));
    const filePath = await createPptx({ 'ppt/slides/slide1.xml': slide(first + second) });
    const [doc] = await loadByWorker('.pptx', { filePath });
    expect(doc.pageContent).toBe('Choice\nFallback');
  });

  it('selects nested alternatives within a paragraph independently', async () => {
    const run = (text: string) => `<a:r><a:t>${text}</a:t></a:r>`;
    const inner = alternatives([run('A'), run('B')], run('C'));
    const outer = alternatives([inner, run('D')], run('E'));
    const filePath = await createPptx({
      'ppt/slides/slide1.xml': slide(`<a:p>${run('Before')}${outer}${run('After')}</a:p>`),
    });
    const [doc] = await loadByWorker('.pptx', { filePath });
    expect(doc.pageContent).toBe('BeforeAAfter');
  });

  it.each([
    '../notesSlides/notesSlide1.xml',
    '/ppt/notesSlides/notesSlide1.xml',
    '../../ppt/notesSlides/notesSlide1.xml',
    '../notesSlides/./notesSlide1.xml',
    './../notesSlides/notesSlide1.xml',
  ])('keeps speaker notes and the cached number on an empty slide with target %s', async (target) => {
    const filePath = await createPptx({
      'ppt/slides/slide1.xml': slide(''),
      'ppt/slides/_rels/slide1.xml.rels': notesLink(target),
      'ppt/notesSlides/notesSlide1.xml': notes(paragraph('Reminder') + slideNumber(1)),
    });
    const [doc] = await loadByWorker('.pptx', { filePath });
    expect(doc.pageContent).toBe('Reminder\n1');
  });

  it('ignores an external notes relationship even when a matching part exists', async () => {
    const filePath = await createPptx({
      'ppt/slides/slide1.xml': slide(paragraph('Summary')),
      'ppt/slides/_rels/slide1.xml.rels': notesLink('../notesSlides/notesSlide1.xml', 'External'),
      'ppt/notesSlides/notesSlide1.xml': notes(paragraph('Unrelated')),
    });
    const [doc] = await loadByWorker('.pptx', { filePath });
    expect(doc.pageContent).toBe('Summary');
  });

  it('keeps a slide number even when it is the only text', async () => {
    const filePath = await createPptx({
      'ppt/slides/slide1.xml': slide(''),
      'ppt/slides/_rels/slide1.xml.rels': notesLink(),
      'ppt/notesSlides/notesSlide1.xml': notes(slideNumber(7)),
    });
    const [doc] = await loadByWorker('.pptx', { filePath });
    expect(doc.pageContent).toBe('7');
  });

  it('matches notes by part number when slide relationship files are absent', async () => {
    const filePath = await createPptx({
      'ppt/slides/slide1.xml': slide(paragraph('Summary')),
      'ppt/notesSlides/notesSlide1.xml': notes(paragraph('Reminder') + slideNumber(1)),
    });
    const [doc] = await loadByWorker('.pptx', { filePath });
    expect(doc.pageContent).toBe('Summary\nReminder\n1');
  });

  it('does not invent text for a chart or an empty slide', async () => {
    const filePath = await createPptx({
      'ppt/slides/slide1.xml': slide('<p:graphicFrame><a:graphic/></p:graphicFrame>'),
      'ppt/slides/slide2.xml': slide(''),
      'ppt/charts/chart1.xml': '<chart><title>Revenue</title></chart>',
    });
    expect(await loadByWorker('.pptx', { filePath })).toEqual([]);
  });

  it('rejects an unreadable presentation instead of returning an empty document', async () => {
    const filePath = await createTempFile('source.pptx', 'not a presentation');
    await expect(loadByWorker('.pptx', { filePath })).rejects.toThrow();
  });

  it('rejects an invalid slide rather than returning a partial document', async () => {
    const filePath = await createPptx({
      'ppt/slides/slide1.xml': slide(paragraph('Start')),
      'ppt/slides/slide2.xml': '<other/>',
    });
    await expect(loadByWorker('.pptx', { filePath })).rejects.toThrow('Invalid PPTX part');
  });

  it('does not parse legacy ppt files', async () => {
    const filePath = await createTempFile('source.ppt', 'legacy powerpoint content');

    const documents = await loadByWorker('.ppt', {
      filePath,
      mimeType: 'application/vnd.ms-powerpoint',
    });

    expect(documents).toEqual([]);
  });
});
