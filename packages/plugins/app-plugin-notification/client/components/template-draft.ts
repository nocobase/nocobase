import type { NotificationTemplateEdition } from '@nocobase/notification/shared';

/** An unsaved title and body of a kind's application defaults; an empty part uses the built-in text. */
export interface TemplateDraft {
  readonly title: string;
  readonly body: string;
}

const VARIABLE = /\{\{\s*([\w.]+)\s*\}\}/g;

/** The `{{name}}` placeholders of `text` that name no declared variable, a declared `a.b` or a field of a declared `a`. */
export function unknownVariables(
  text: string,
  variables: readonly { readonly name: string }[],
): readonly string[] {
  const known = new Set(variables.map(({ name }) => name));
  return [
    ...new Set(
      [...text.matchAll(VARIABLE)]
        .filter(
          ([, name]) => !known.has(name) && !known.has(name.split('.')[0]),
        )
        .map(([match]) => match),
    ),
  ];
}

/** The draft equal to the saved application defaults. */
export function savedDraft(
  edition: NotificationTemplateEdition,
): TemplateDraft {
  return {
    title: edition.overrides.title ?? '',
    body: edition.overrides.body ?? '',
  };
}
