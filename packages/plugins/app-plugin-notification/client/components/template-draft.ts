import {
  findUnknownPlaceholders,
  type NotificationTemplateEdition,
} from '@nocobase/notification/shared';

/** An unsaved title and body of a kind's application defaults; an empty part uses the built-in text. */
export interface TemplateDraft {
  readonly title: string;
  readonly body: string;
}

/** The placeholders the server refuses: undeclared variables as `{{name}}`, and unpaired `{{` or `}}`. */
export function invalidPlaceholders(
  draft: TemplateDraft,
  variables: readonly { readonly name: string }[],
): readonly string[] {
  const names = variables.map(({ name }) => name);
  return [
    ...new Set(
      [draft.title, draft.body].flatMap((text) =>
        findUnknownPlaceholders(text, names).map((token) =>
          isBrace(token) ? token : `{{${token}}}`,
        ),
      ),
    ),
  ];
}

export function isBrace(token: string): boolean {
  return token === '{{' || token === '}}';
}

/** Whether a part holds only spaces: not a text to send, nor empty to use the built-in one. */
export function isBlank(text: string): boolean {
  return text.length > 0 && !text.trim();
}

/** Whether the server would accept the draft. */
export function isValidDraft(
  draft: TemplateDraft,
  variables: readonly { readonly name: string }[],
): boolean {
  return (
    !isBlank(draft.title) &&
    !isBlank(draft.body) &&
    !invalidPlaceholders(draft, variables).length
  );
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
