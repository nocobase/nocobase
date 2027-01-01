/** What the version page shares with the people of its steps, wherever they are shown. */
import { createContext, type Context } from 'react';

import type { EnvPatch } from '../../shared/definition.js';
import type { ApprovalVersionDetail } from '../../shared/management-views.js';

/** What the page lets this person do with the people of the version it shows. */
export interface PeopleEditing {
  readonly version: ApprovalVersionDetail;
  /** The version's people can be changed here, by this person. */
  readonly editable: boolean;
  /** Saves a change; a failure is thrown after the latest version has been read. */
  readonly save: (patch: EnvPatch) => Promise<void>;
  /** A change of people is unfinished, on its way or could not be saved. */
  readonly dirty: boolean;
  /** Tells the page about a change that is unfinished or could not be saved, and whether saving it failed. */
  readonly setDirty: (dirty: boolean, saveFailed?: boolean) => void;
}

export const PeopleEditingContext: Context<PeopleEditing | undefined> =
  createContext<PeopleEditing | undefined>(undefined);

/** The history state of a link to a step's people: the page scrolls there. */
export interface PeopleLinkState {
  readonly people: string;
}
