/**
 * The department choices of the member dialogs: every department in tree order, indented by level, with the ones
 * `disabled` names greyed out. A native select keeps them reachable with the keyboard and on a phone.
 */
import type { ReactElement } from 'react';

import { useOrganizationTranslation } from '../lib/i18n.js';
import type { DepartmentNode } from '../lib/tree.js';
import { NativeSelect } from './ui/native-select.js';

function flatten(nodes: readonly DepartmentNode[]): DepartmentNode[] {
  return nodes.flatMap((node) => [node, ...flatten(node.children)]);
}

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
  return (
    <NativeSelect
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    >
      <option value=''>{t('changes.chooseDepartment')}</option>
      {flatten(roots).map(({ department, depth }) => (
        <option
          key={department.id}
          value={department.id}
          disabled={
            department.id !== value && (disabled?.has(department.id) ?? false)
          }
        >
          {'　'.repeat(depth)}
          {department.name}
        </option>
      ))}
    </NativeSelect>
  );
}
