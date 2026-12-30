/** What is chosen about departments whose name is taken, and the names they would get. */
import type {
  DepartmentAction,
  DepartmentChoiceInput,
  ReviewDepartment,
  RunReview,
} from '../../../shared/runs.js';
import type { TreeItem } from '../../lib/picker-tree.js';

export interface DepartmentChoice {
  readonly action: DepartmentAction;
  /** The new name of the existing department. */
  readonly newName?: string;
}

/** By the position of the department. One without a choice is ignored this time. */
export type DepartmentChoices = ReadonlyMap<number, DepartmentChoice>;

export type DepartmentReview = Pick<RunReview, 'departments' | 'levels'>;

export const renameTo = ({
  suggestedName,
}: ReviewDepartment): DepartmentChoice => ({
  action: 'rename',
  newName: suggestedName,
});

/** The choices made before, when they did not succeed. */
export function presetDepartments(
  departments: readonly ReviewDepartment[],
): DepartmentChoices {
  return new Map(
    departments.flatMap((department) => {
      const { position, preset } = department;
      if (!preset) return [];
      return [
        [
          position,
          preset.action === 'rename'
            ? {
                action: 'rename',
                newName: preset.newName ?? department.suggestedName,
              }
            : { action: preset.action },
        ] as const,
      ];
    }),
  );
}

/** Whether the source's department is synced, and why not. */
export type DepartmentFate = 'synced' | 'once' | 'always';

interface Decided {
  readonly fate: DepartmentFate;
  /** Because of a department above it. */
  readonly follows: boolean;
}

export interface ReviewLine extends TreeItem {
  /** Has to be reviewed. */
  readonly department?: ReviewDepartment;
  /** Comes from the source; the others only show where these are. */
  readonly fromSource: boolean;
}

/** The departments to review with what is above and below them. */
export function reviewLines(
  departments: readonly ReviewDepartment[],
  locale: string,
): readonly ReviewLine[] {
  const lines = new Map<string, ReviewLine>();
  const idOf = (externalId: string) => `item:${externalId}`;
  const known = new Set(
    departments.flatMap(({ externalId, children }) => [
      externalId,
      ...children.map((child) => child.externalId),
    ]),
  );
  const place = (path: readonly string[]): string | null => {
    if (path.length === 0) return null;
    const id = `place:${JSON.stringify(path)}`;
    if (!lines.has(id))
      lines.set(id, {
        id,
        name: path[path.length - 1],
        parentId: place(path.slice(0, -1)),
        fromSource: false,
      });
    return id;
  };
  for (const department of departments) {
    const { externalId, parentId, name, parentPath, children } = department;
    lines.set(idOf(externalId), {
      id: idOf(externalId),
      name,
      parentId:
        parentId !== null && known.has(parentId)
          ? idOf(parentId)
          : place(parentPath),
      department,
      fromSource: true,
    });
    for (const child of children)
      lines.set(idOf(child.externalId), {
        id: idOf(child.externalId),
        name: child.name,
        parentId: idOf(child.parentId),
        fromSource: true,
      });
  }
  const { compare } = new Intl.Collator(locale, { numeric: true });
  return [...lines.values()].sort((left, right) =>
    compare(left.name, right.name),
  );
}

/** What happens to each line, by its ID. Whatever is below an ignored department follows it. */
export function fatesOf(
  lines: readonly ReviewLine[],
  choices: DepartmentChoices,
): ReadonlyMap<string, Decided> {
  const byId = new Map(lines.map((line) => [line.id, line]));
  const fates = new Map<string, Decided>();
  const visit = (line: ReviewLine): Decided => {
    const seen = fates.get(line.id);
    if (seen) return seen;
    const parent = byId.get(line.parentId ?? '');
    const above = parent ? visit(parent).fate : 'synced';
    const action = line.department
      ? (choices.get(line.department.position)?.action ?? 'ignoreOnce')
      : 'rename';
    const result: Decided =
      above !== 'synced'
        ? { fate: above, follows: true }
        : {
            fate: (
              {
                rename: 'synced',
                ignoreOnce: 'once',
                ignoreAlways: 'always',
              } as const
            )[action],
            follows: false,
          };
    fates.set(line.id, result);
    return result;
  };
  for (const line of lines) visit(line);
  return fates;
}

/** The positions whose choice counts: not those below a department that is ignored. */
export function decidable(
  lines: readonly ReviewLine[],
  choices: DepartmentChoices,
): ReadonlySet<number> {
  const fates = fatesOf(lines, choices);
  return new Set(
    lines.flatMap(({ id, department }) =>
      department && !fates.get(id)?.follows ? [department.position] : [],
    ),
  );
}

export type NameProblem = 'empty' | 'slash' | 'long' | 'same' | 'taken';

const NAME_LENGTH = 100;
const keyOf = (name: string) => name.trim().toLowerCase();

/** Why each new name cannot be used, by position. The server checks the same again. */
export function nameProblems(
  { departments, levels }: DepartmentReview,
  choices: DepartmentChoices,
  counting: ReadonlySet<number>,
): ReadonlyMap<number, NameProblem> {
  const renamed = departments.flatMap((department) => {
    const choice = choices.get(department.position);
    return choice?.action === 'rename' && counting.has(department.position)
      ? [{ department, name: (choice.newName ?? '').trim() }]
      : [];
  });
  const uses = new Map<string, number>();
  const nameIn = ({ level }: ReviewDepartment, name: string) =>
    `${level}:${keyOf(name)}`;
  for (const { department, name } of renamed) {
    const key = nameIn(department, name);
    uses.set(key, (uses.get(key) ?? 0) + 1);
  }
  const taken = levels.map((names) => new Set(names));
  return new Map(
    renamed.flatMap(({ department, name }) => {
      const problem: NameProblem | undefined = !name
        ? 'empty'
        : name.includes('/')
          ? 'slash'
          : name.length > NAME_LENGTH
            ? 'long'
            : keyOf(name) === keyOf(department.name)
              ? 'same'
              : taken[department.level]?.has(keyOf(name)) ||
                  uses.get(nameIn(department, name))! > 1
                ? 'taken'
                : undefined;
      return problem ? [[department.position, problem] as const] : [];
    }),
  );
}

export function departmentsToSend(
  choices: DepartmentChoices,
  counting: ReadonlySet<number>,
): DepartmentChoiceInput[] {
  return [...choices].flatMap(([item, { action, newName }]) =>
    action === 'ignoreOnce' || !counting.has(item)
      ? []
      : [
          {
            item,
            action,
            ...(action === 'rename' ? { newName: (newName ?? '').trim() } : {}),
          },
        ],
  );
}
