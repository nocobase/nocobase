import { strFromU8, unzipSync, type Unzipped } from 'fflate';
import { SaxesParser } from 'saxes';

export interface TemplateError {
  part: string;
  paragraph: number;
  marker: string;
  message: string;
}

export interface Inspection {
  variables: string[];
  loops: string[];
  errors: TemplateError[];
}

export function isTextPart(name: string): boolean {
  return /^word\/(document|header\d*|footer\d*|footnotes|endnotes)\.xml$/.test(
    name,
  );
}

export function openDocument(template: Buffer): Unzipped {
  const files = unzipSync(template);
  if (!files['word/document.xml'] || !files['[Content_Types].xml'])
    throw new Error('Expected a DOCX template');
  return files;
}

// Read across Word runs, but never join markers in different paragraphs.
function paragraphs(
  xml: string,
  visit: (text: string, index: number) => void,
): void {
  const parser = new SaxesParser();
  let index = 0;
  let text = '';
  let inText = false;
  parser.on('opentag', (tag) => {
    if (tag.name === 'w:p') {
      index++;
      text = '';
    }
    inText = tag.name === 'w:t';
  });
  parser.on('text', (value) => {
    if (inText) text += value;
  });
  parser.on('closetag', (tag) => {
    inText = false;
    if (tag.name === 'w:p') visit(text, index);
  });
  parser.write(xml).close();
}

const expression =
  /^\{\s*(d(?:\.[\p{L}_][\p{L}\d_]*|\[(?:[ijk](?:\+1)?|\d+)\])+)(?::[a-zA-Z_]\w*(?:\((?:'[^']*'|[^'()])*\))?)*\s*\}$/u;

export function inspect(template: Buffer): Inspection {
  const variables = new Set<string>();
  const loops = new Set<string>();
  const errors: TemplateError[] = [];
  for (const [part, bytes] of Object.entries(openDocument(template))) {
    if (!isTextPart(part)) continue;
    paragraphs(strFromU8(bytes), (text, paragraph) => {
      for (const [marker] of text.matchAll(/\{\s*d\b[^{}]*\}?/g)) {
        const match = expression.exec(marker);
        if (!match) {
          errors.push({
            part,
            paragraph,
            marker,
            message: marker.endsWith('}')
              ? 'Invalid data path or formatter syntax'
              : 'Missing closing brace',
          });
          continue;
        }
        const path = match[1].replace(/\[([ijk])\+1\]/g, '[$1]');
        variables.add(path);
        for (const loop of path.matchAll(/\[[ijk]\]/g))
          loops.add(path.slice(0, loop.index));
      }
    });
  }
  return { variables: [...variables], loops: [...loops], errors };
}
