import { currentValue } from '../../lib/format.js';
import type { ConfigItemView } from './api.js';

export type ConfigDraft =
  { readonly op: 'set'; readonly value: unknown } | { readonly op: 'unset' };

export interface SettingsFormProps {
  readonly section: 'client' | 'i18n';
  readonly items: readonly ConfigItemView[];
  readonly drafts: Readonly<Record<string, ConfigDraft>>;
  readonly onDraft: (path: string, change: ConfigDraft | undefined) => void;
  readonly canEdit: boolean;
  /** The settings whose value the last save was refused for. */
  readonly refused: ReadonlySet<string>;
}

export interface Field {
  readonly path: string;
  readonly item: ConfigItemView | undefined;
  /** What the control shows: the draft when there is one, else the value a save would replace. */
  readonly value: unknown;
  readonly editable: boolean;
  readonly draft: ConfigDraft | undefined;
  /** The last save was refused for this value. */
  readonly refused: boolean;
  readonly set: (next: unknown) => void;
  /** Drops the stored value for the one config.yml or the defaults give; undefined when there is nothing to drop. */
  readonly reset: (() => void) | undefined;
  /** What Reset to default returns to, where that is not the value config.yml or the defaults give. */
  readonly resetHint?: string;
  /**
   * Sets the empty value, for a setting where empty means something of its own, such as no watermark, rather than
   * the value config.yml or the defaults give.
   */
  readonly clear: () => void;
}

const isEmpty = (value: unknown) =>
  value === undefined || value === null || value === '';

/** Reads and writes one setting of the section through the page's drafts. */
export function fieldsOf(props: SettingsFormProps): (path: string) => Field {
  const byPath = new Map(props.items.map((item) => [item.path, item]));
  return (rel) => {
    const path = `${props.section}.${rel}`;
    const item = byPath.get(path);
    const draft = props.drafts[path];
    const original = item ? currentValue(item) : undefined;
    const value =
      draft?.op === 'set'
        ? draft.value
        : draft?.op === 'unset'
          ? item?.baseValue
          : original;
    const editable = props.canEdit && !!item?.actions.includes('set');
    const resettable =
      editable && item?.source === 'store' && item.actions.includes('reset');
    const set = (next: unknown) => {
      if (!item) return;
      // Back to the value in use is no change. Clearing a stored value returns to the value without the store only
      // when that is empty too: were it config.yml's, the field would show it again while the user is retyping.
      if (Object.is(next, original) || (isEmpty(next) && isEmpty(original)))
        props.onDraft(path, undefined);
      else if (isEmpty(next) && resettable && isEmpty(item.baseValue))
        props.onDraft(path, { op: 'unset' });
      else props.onDraft(path, { op: 'set', value: next });
    };
    const reset =
      resettable && draft?.op !== 'unset'
        ? () => props.onDraft(path, { op: 'unset' })
        : undefined;
    const clear = () => {
      if (!item) return;
      if (original === '' || original === false) props.onDraft(path, undefined);
      else props.onDraft(path, { op: 'set', value: '' });
    };
    return {
      path,
      item,
      value,
      editable,
      draft,
      refused: props.refused.has(path),
      set,
      reset,
      clear,
    };
  };
}
