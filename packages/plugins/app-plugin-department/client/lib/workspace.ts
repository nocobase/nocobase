import { createContext, type ComponentType, type Context } from 'react';

import type { DepartmentApi } from './api.js';
import type { DepartmentDirectoryClient } from './directory.js';

/**
 * What the department pages read and write, for a host that shows them over another source than the application's
 * current directory. Without a `DepartmentWorkspaceProvider` they use the plugin's HTTP API.
 */
export interface DepartmentWorkspace {
  /**
   * The management calls of the pages and their drawers. Keep it the same object while the source stays the same, and
   * give the provider a `key` naming the source, so another source starts from fresh pages.
   */
  readonly api: DepartmentApi;
  /** The directory the pickers and names below read, as `DepartmentDirectoryProvider` supplies it. */
  readonly directory: DepartmentDirectoryClient;
  /**
   * Hides every control that changes something, whatever the viewer's permissions; searching and browsing stay. It
   * governs the interface only: the server behind `api` refuses writes itself.
   */
  readonly readOnly: boolean;
  /**
   * How the button adding a department or a job title looks; left out, the pages look as they do without a provider.
   * With either value Add members is an outline button, so a page shows at most one primary button.
   */
  readonly createButton?: 'primary' | 'outline';
  /** Takes over saving in the dialogs and drawers; left out, they save through `api` and report it as usual. */
  readonly editors?: DepartmentEditorExtension;
}

export interface DepartmentEditorExtension {
  /**
   * Called once an editor has loaded its object. The session belongs to that editor and is dropped when it closes, or
   * when it loads the object again; return nothing to leave the editor alone. Only read here: React may call it twice
   * in development.
   */
  open(target: DepartmentEditorTarget): DepartmentEditorSession | undefined;
}

export interface DepartmentEditorTarget {
  readonly kind: 'department' | 'person' | 'jobTitle';
  readonly id: string;
  readonly mode: 'edit' | 'remove';
  /** The object the editor read: what `api` answers for a department or a member, or the job title's row. */
  readonly data: unknown;
}

export interface DepartmentEditorSession {
  /** Shown above the form, or in the question before a job title is deleted or disabled. */
  readonly Header?: ComponentType;
  /**
   * Saves instead of `api`, with the input the matching `api` method takes after the ID; deleting a job title has none.
   * A rejection is reported like a failed `api` call.
   */
  submit?(input: unknown): Promise<DepartmentEditorResult>;
}

export type DepartmentEditorResult =
  /** Closes the editor; `message` replaces the usual success message. */
  | { readonly status: 'saved'; readonly message?: string }
  /**
   * Nothing was saved yet: the editor stays open with everything the viewer entered. Deleting a job title asks its
   * question again, and enabling or disabling one from the list, which has no editor, changes nothing.
   */
  | { readonly status: 'open' };

/** The workspace a `DepartmentWorkspaceProvider` supplies to the pages below it. */
export const WorkspaceContext: Context<DepartmentWorkspace | null> =
  createContext<DepartmentWorkspace | null>(null);

/** Saves through the session when it takes over, otherwise with `save`. */
export async function submitEditor(
  session: DepartmentEditorSession | undefined,
  input: unknown,
  save: () => Promise<unknown>,
): Promise<DepartmentEditorResult> {
  if (session?.submit) return session.submit(input);
  await save();
  return { status: 'saved' };
}

/** The variant of a button adding a department or a job title, `usual` being the one it has without a workspace. */
export function createButtonVariant(
  style: DepartmentWorkspace['createButton'],
  usual: 'default' | 'outline',
): 'default' | 'outline' {
  if (!style) return usual;
  return style === 'primary' ? 'default' : 'outline';
}
