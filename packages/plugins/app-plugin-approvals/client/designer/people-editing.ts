/** What the version page shares with the people of its steps, wherever they are shown. */
import { createContext, type Context } from 'react';

import type { EnvPatch } from '../../shared/definition.js';
import type { ApprovalVersionDetail } from '../../shared/management-views.js';

/** What the page lets this person do with the people of the version it shows. */
export interface PeopleEditing {
  readonly version: ApprovalVersionDetail;
  /** New approvals start on this version, so a change applies at once. */
  readonly live: boolean;
  /** The version's people can be changed here, by this person. */
  readonly editable: boolean;
  /** Copies the version and opens the copy at this step; absent when that is not needed or not allowed. */
  readonly adjust?: ((key: string) => void) | undefined;
  readonly adjusting: boolean;
  /** Saves a change; a failure is thrown after the latest version has been read. */
  readonly save: (patch: EnvPatch) => Promise<void>;
  /** Input has not been saved. */
  readonly dirty: boolean;
  /** Tells the page about input that has not been saved. */
  readonly setDirty: (dirty: boolean) => void;
}

export const PeopleEditingContext: Context<PeopleEditing | undefined> =
  createContext<PeopleEditing | undefined>(undefined);

/** The history state of a link to a step's people: it scrolls there, and `edit` opens the picker. */
export interface PeopleLinkState {
  readonly people: string;
  readonly edit?: boolean;
}
