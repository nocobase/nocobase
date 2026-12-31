import { fieldOptionKey } from '../../shared/field-display.js';
import { type JsonObject } from '@nocobase/lifecycle';

import type { DocumentFields } from '../documents/lifecycle.js';
import { displayName } from '../documents/users.js';
import type { FlowModel } from '../compiler/index.js';

import { type Id } from './types.js';

export function jsonValue(value: unknown): JsonObject[string] {
  if (value === undefined || value === null) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'bigint') return value.toString();
  if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  )
    return value;
  return JSON.parse(JSON.stringify(value)) as JsonObject[string];
}

function printable(value: JsonObject[string]): string {
  return typeof value === 'object' && value !== null
    ? JSON.stringify(value)
    : String(value);
}

/**
 * The message of `key` in `locale`, else in English, else `key` itself (a literal name): the same rule the designer's
 * canvas (`packageText`) and the version comparison (`textOf`) follow, so every page names a node alike.
 */
export function modelText(
  model: FlowModel,
  key: string,
  locale?: string,
): string {
  for (const candidate of [locale, 'en-US']) {
    const text = candidate ? model.locales.get(candidate)?.[key] : undefined;
    if (typeof text === 'string') return text;
  }
  return key;
}

export const text = (model: FlowModel, key: string): string =>
  modelText(model, key);

/**
 * The label of an option in `locale`, else in English, else in the first other locale by name that has it. Unlike a
 * node's name (`modelText`), a title made from one untranslated template is a single snapshot shared by every reader,
 * so it keeps the only label the package gives rather than showing the stored value.
 */
function optionLabel(
  model: FlowModel,
  key: string,
  locale?: string,
): string | undefined {
  const others = [...model.locales.keys()].sort();
  for (const candidate of [locale, 'en-US', ...others]) {
    const text = candidate ? model.locales.get(candidate)?.[key] : undefined;
    if (typeof text === 'string') return text;
  }
  return undefined;
}

/**
 * What a person reads as a step's name when it cannot be entered: the first non-blank translation in `locale`, in
 * English, then in any other locale by name; else the name itself when it is a literal; else the step's key. Unlike
 * `modelText`, it never shows a message key, such as the `node.<key>` the compiler gives an unnamed step.
 */
export function readableStepName(
  model: FlowModel,
  node: { readonly key: string; readonly name?: string },
  locale?: string,
): string {
  const name = node.name ?? '';
  const others = [...model.locales.keys()].sort();
  for (const candidate of [locale, 'en-US', ...others]) {
    const text = candidate ? model.locales.get(candidate)?.[name] : undefined;
    if (typeof text === 'string' && text.trim()) return text;
  }
  const isKey =
    name === `node.${node.key}` ||
    [...model.locales.values()].some((messages) => name in messages);
  return isKey || !name.trim() ? node.key : name;
}

/** The name of node `key` in `locale`, else `fallback` (a key the model no longer places). */
export function localizedNodeName(
  model: FlowModel,
  key: string,
  fallback: string,
  locale?: string,
): string {
  const node = model.places.get(key)?.node;
  return node ? modelText(model, node.name, locale) : fallback;
}

/** How people refer to a document: its number, or `#` and its id while it has none. */
export const documentReference = (
  id: Id,
  documentNo: string | null | undefined,
): string => documentNo ?? `#${String(id)}`;

/** The title of a document whose approval has no title template, or one its reader may not see. */
export const defaultTitle = (
  model: FlowModel,
  id: Id,
  documentNo: string | null | undefined,
  locale?: string,
): string =>
  `${modelText(model, model.approval.name, locale)} ${documentReference(id, documentNo)}`;

/**
 * `{{field}}` and `{{applicant.field}}` filled in, `{{applicant.nickname}}` with the name the applicant is shown by
 * everywhere else, `{{documentNo}}` with the document's number unless a field has that name; the approval's name and the
 * document's number, or its id without one, without a template.
 */
export function documentTitle(
  model: FlowModel,
  record: Readonly<Record<string, unknown>>,
  applicant: Readonly<Record<string, unknown>> | undefined,
  documentId: string,
  template: string | undefined = model.approval.title,
  /** The language of the template, for the labels of the options it shows. */
  locale?: string,
  documentNo?: string | null,
): string {
  const fallback = defaultTitle(model, documentId, documentNo, locale);
  if (!template) return fallback;
  // An option reads as its label, as the summary and the form show it, rather than its stored value.
  const label = (path: string, value: unknown): string | undefined => {
    if (typeof value !== 'string') return undefined;
    return optionLabel(model, fieldOptionKey(path, value), locale);
  };
  return (
    template
      .replace(/\{\{\s*([A-Za-z0-9_.]+)\s*\}\}/g, (_match, path: string) => {
        const [head, field] = path.split('.', 2);
        if (head === 'applicant' && field !== undefined) {
          const value =
            applicant && field === 'nickname'
              ? displayName(applicant)
              : applicant?.[field];
          return value === null || value === undefined
            ? ''
            : printable(jsonValue(value));
        }
        if (
          path === 'documentNo' &&
          !Object.hasOwn(model.documentModel.properties, path)
        )
          return documentNo ?? '';
        const value = Object.hasOwn(record, path) ? record[path] : undefined;
        if (value === null || value === undefined) return '';
        if (Array.isArray(value) && value.some((item) => label(path, item)))
          return value
            .map((item) => label(path, item) ?? printable(jsonValue(item)))
            .join(', ');
        return label(path, value) ?? printable(jsonValue(value));
      })
      .trim() || fallback
  );
}

/** Never weaken a frozen version's field boundary through a stored title, including a locale fallback. */
export function visibleTitle(
  model: FlowModel,
  row: Pick<DocumentFields, 'title' | 'localizedTitles' | 'documentNo'>,
  id: Id,
  locale?: string,
  fallback?: string,
): string {
  const language = [locale, fallback].find(
    (lang) => lang && Object.hasOwn(row.localizedTitles ?? {}, lang),
  );
  const member = language ? 'localizedTitles/' + language : 'title';
  if (
    model.unsafeReferences.has(member) ||
    (language && !Object.hasOwn(model.approval.localizedTitles ?? {}, language))
  )
    return defaultTitle(model, id, row.documentNo, locale);
  return language ? row.localizedTitles![language] : row.title;
}

export function templateReference(
  model: FlowModel,
  record: Readonly<Record<string, unknown>>,
): string | null {
  return (
    model.approval.refKey?.replace(
      /\{\{\s*([^}]*?)\s*\}\}/g,
      (_match, field: string) => {
        const value = Object.hasOwn(record, field) ? record[field] : undefined;
        return value == null ? '' : printable(jsonValue(value));
      },
    ) || null
  );
}

/** D21. Keep opaque keys for internal write-back. Publish only proven template values or numbered business IDs. */
export function visibleReference(
  model: FlowModel,
  refKey: string | null,
  record: Readonly<Record<string, unknown>>,
): string | null {
  if (!refKey || model.unsafeReferences.has('refKey')) return null;
  if (model.approval.refKey)
    return templateReference(model, record) === refKey ? refKey : null;
  if (!/^(?:[a-zA-Z][\w-]*:){1,2}[0-9]+$/.test(refKey)) return null;
  // Reject private text copied as a key or segment, including digit strings.
  // Numeric measures (e.g. two leave days) can coincide with unrelated record IDs.
  const parts = refKey.split(':');
  for (const [field, value] of Object.entries(record)) {
    if (
      !model.sharedFields.has(field) &&
      typeof value === 'string' &&
      (value === refKey || parts.includes(value))
    )
      return null;
  }
  return refKey;
}

export function titleSnapshots(
  model: FlowModel,
  record: JsonObject,
  applicant: Readonly<Record<string, unknown>> | undefined,
  id: string,
  defaultLocale: string | undefined,
  documentNo: string | null | undefined,
): Pick<DocumentFields, 'title' | 'localizedTitles'> {
  const templates = Object.entries(model.approval.localizedTitles ?? {});
  return {
    title: documentTitle(
      model,
      record,
      applicant,
      id,
      model.approval.title,
      defaultLocale,
      documentNo,
    ),
    localizedTitles: templates.length
      ? Object.fromEntries(
          templates.map(([locale, template]) => [
            locale,
            documentTitle(
              model,
              record,
              applicant,
              id,
              template,
              locale,
              documentNo,
            ),
          ]),
        )
      : null,
  };
}

export function documentSummary(
  model: FlowModel,
  record: Readonly<Record<string, unknown>>,
): JsonObject {
  return Object.fromEntries(
    (model.approval.summary ?? []).map((field) => [
      field,
      jsonValue(record[field]),
    ]),
  );
}

/** Values from a request, as the JSON an operation keeps. */
export function jsonObject(
  values: Readonly<Record<string, unknown>> | undefined,
): JsonObject {
  return values ? (JSON.parse(JSON.stringify(values)) as JsonObject) : {};
}
