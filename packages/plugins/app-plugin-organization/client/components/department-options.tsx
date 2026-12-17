/**
 * The department choices of the member dialogs: a searchable list of every department in tree order, each read as
 * its path from the root, with the ones `disabled` names greyed out. Typing keeps the departments whose own name
 * contains the words typed, so a parent's name does not bring along its whole branch.
 */
import { useMemo, type ReactElement } from 'react';

import { useOrganizationTranslation } from '../lib/i18n.js';
import type { DepartmentNode } from '../lib/tree.js';
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from './ui/combobox.js';

interface Choice {
  readonly id: string;
  readonly name: string;
  /** Names from the root, ending in `name`. */
  readonly path: readonly string[];
}

function flatten(
  nodes: readonly DepartmentNode[],
  above: readonly string[] = [],
): Choice[] {
  return nodes.flatMap((node) => {
    const path = [...above, node.department.name];
    return [
      { id: node.department.id, name: node.department.name, path },
      ...flatten(node.children, path),
    ];
  });
}

const choiceLabel = (choice: Choice) => choice.path.join(' / ');

export function DepartmentSelect({
  roots,
  value,
  disabled,
  label,
  onChange,
}: {
  readonly roots: readonly DepartmentNode[];
  readonly value: string;
  readonly disabled?: ReadonlySet<string>;
  readonly label: string;
  readonly onChange: (id: string) => void;
}): ReactElement {
  const { t } = useOrganizationTranslation();
  const items = useMemo(() => flatten(roots), [roots]);
  const selected = items.find((item) => item.id === value) ?? null;
  return (
    <Combobox<Choice>
      items={items}
      value={selected}
      onValueChange={(next, details) => {
        if (next) onChange(next.id);
        // The field never empties a row's department; that is what Remove is for. Escape on the closed list would
        // clear it and stop there, so let it close the dialog instead, as it does from every other control.
        else if (details.reason === 'escape-key') details.allowPropagation();
      }}
      itemToStringLabel={choiceLabel}
      itemToStringValue={(choice) => choice.id}
      isItemEqualToValue={(a, b) => a.id === b.id}
      filter={(choice, query) => {
        const words = query.trim().toLocaleLowerCase();
        // The field shows the chosen department's path; opening it again lists everything.
        if (!words || (selected && query === choiceLabel(selected)))
          return true;
        return choice.name.toLocaleLowerCase().includes(words);
      }}
    >
      <ComboboxInput
        className='w-full min-w-0'
        aria-label={label}
        placeholder={t('changes.chooseDepartment')}
      />
      <ComboboxContent>
        <ComboboxEmpty>{t('changes.noDepartmentMatches')}</ComboboxEmpty>
        <ComboboxList>
          {(choice: Choice) => (
            <ComboboxItem
              key={choice.id}
              value={choice}
              disabled={
                choice.id !== value && (disabled?.has(choice.id) ?? false)
              }
              // One name for the whole path: the muted ancestors are a separate element.
              aria-label={choiceLabel(choice)}
            >
              <span className='min-w-0 break-words'>
                {choice.path.length > 1 ? (
                  <span className='text-muted-foreground'>
                    {choice.path.slice(0, -1).join(' / ') + ' / '}
                  </span>
                ) : null}
                {choice.name}
              </span>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
