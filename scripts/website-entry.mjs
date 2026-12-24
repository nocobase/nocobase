import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import process from 'node:process';

/**
 * A string field of an existing entry file's front matter, or undefined when there is none to keep.
 * @param {string | undefined} content
 * @param {string} field
 */
export function existingField(content, field) {
  const matter =
    content && /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/u.exec(content);
  if (!matter) return undefined;
  const line = new RegExp(`^${field}:[ \\t]*(.+?)[ \\t]*$`, 'mu').exec(
    matter[1],
  );
  if (!line) return undefined;
  let value = line[1];
  try {
    if (value.startsWith('"')) value = JSON.parse(value);
    else if (value.startsWith("'"))
      value = value.slice(1, -1).replaceAll("''", "'");
  } catch {
    return undefined;
  }
  return typeof value === 'string' && value ? value : undefined;
}

/** The current time in the entry's format, `2026-11-23T08:31:00Z`. */
export function now() {
  return new Date().toISOString().replace(/\.\d{3}Z$/u, 'Z');
}

export function serializeEntry(entry, locale, fields) {
  // A JSON string is a valid YAML double-quoted scalar, so no value can break the front matter or change type.
  const matter = fields.map(
    (field) => `${field}: ${JSON.stringify(entry[field])}`,
  );
  return `---\n${matter.join('\n')}\n---\n\n${entry.notes[locale].trimEnd()}\n`;
}

export function readEntry(outDir, name) {
  const file = outDir && path.join(outDir, name);
  return file && existsSync(file) ? readFileSync(file, 'utf8') : undefined;
}

export function writeEntries(outDir, names, files, missingReason) {
  if (!outDir) {
    process.stdout.write(files[names.en]);
    return;
  }
  mkdirSync(outDir, { recursive: true });
  const touched = [];
  for (const name of Object.values(names)) {
    const file = path.join(outDir, name);
    const content = files[name];
    const previous = readEntry(outDir, name);
    if (content === undefined) {
      if (previous === undefined) continue;
      rmSync(file);
      console.error(`Removed ${file}: ${missingReason}`);
    } else if (content === previous) {
      console.error(`${file} is already up to date.`);
    } else {
      writeFileSync(file, content);
      console.error(`Wrote ${file}.`);
    }
    touched.push(file);
  }
  process.stdout.write(`${touched.join('\n')}\n`);
}
