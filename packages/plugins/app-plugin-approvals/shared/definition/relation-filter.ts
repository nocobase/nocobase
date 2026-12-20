export const RELATION_FILTER_OPERATORS = [
  '$eq',
  '$ne',
  '$in',
  '$hasAny',
  '$hasAll',
  '$includes',
  '$gt',
  '$lt',
  '$empty',
] as const;

export type RelationFilterOperator = (typeof RELATION_FILTER_OPERATORS)[number];
export type RelationFilterScalar = string | number | boolean | null;
export type RelationFilterOperand =
  RelationFilterScalar | readonly RelationFilterScalar[];
export type RelationFilterCondition = Readonly<
  Record<
    string,
    Readonly<Partial<Record<RelationFilterOperator, RelationFilterOperand>>>
  >
>;
export type RelationFilterGroup =
  | { readonly $and: readonly RelationFilterNode[] }
  | { readonly $or: readonly RelationFilterNode[] };
export type RelationFilterNode = RelationFilterGroup | RelationFilterCondition;

export function filterGroup(node: RelationFilterNode):
  | {
      readonly logic: '$and' | '$or';
      readonly items: readonly RelationFilterNode[];
    }
  | undefined {
  if (!node || typeof node !== 'object') return undefined;
  if ('$and' in node && Array.isArray(node.$and))
    return { logic: '$and', items: node.$and };
  if ('$or' in node && Array.isArray(node.$or))
    return { logic: '$or', items: node.$or };
  return undefined;
}

export function filterCondition(node: RelationFilterCondition):
  | {
      readonly column: string;
      readonly operator: RelationFilterOperator;
      readonly operand: RelationFilterOperand;
    }
  | undefined {
  if (!node || typeof node !== 'object') return;
  const [column, condition] = Object.entries(node)[0] ?? [];
  if (!column || !condition || typeof condition !== 'object') return;
  const [operator, operand] = Object.entries(condition)[0] ?? [];
  if (!operator || operand === undefined) return;
  return { column, operator: operator as RelationFilterOperator, operand };
}

export function filterConditions(
  node: RelationFilterNode | undefined,
): readonly NonNullable<ReturnType<typeof filterCondition>>[] {
  if (!node) return [];
  const group = filterGroup(node);
  if (group) return group.items.flatMap(filterConditions);
  const condition = filterCondition(node as RelationFilterCondition);
  return condition ? [condition] : [];
}

/** Paths used in relation filters are evaluated against the containing document. */
export function relationFilterPath(value: unknown): string | undefined {
  return typeof value === 'string'
    ? /^\{\{values\.([a-zA-Z][a-zA-Z0-9_]*(?:\.[a-zA-Z][a-zA-Z0-9_]*)*)\}\}$/.exec(
        value,
      )?.[1]
    : undefined;
}

export function filterOperands(
  operand: RelationFilterOperand,
): readonly RelationFilterScalar[] {
  return Array.isArray(operand)
    ? (operand as readonly RelationFilterScalar[])
    : [operand as RelationFilterScalar];
}

export function relationFilterPaths(
  node: RelationFilterGroup | undefined,
): readonly string[] {
  return [
    ...new Set(
      filterConditions(node).flatMap(({ operand }) =>
        filterOperands(operand).flatMap(
          (value) => relationFilterPath(value) ?? [],
        ),
      ),
    ),
  ];
}

/** A parent key can only be inferred from an equality required by the whole filter. */
export function relationFilterParent(
  node: RelationFilterGroup | undefined,
  column: string,
): string | undefined {
  const paths: string[] = [];
  visit(node);
  const unique = [...new Set(paths)];
  return unique.length === 1 ? unique[0] : undefined;

  function visit(node: RelationFilterNode | undefined): void {
    if (!node) return;
    const group = filterGroup(node);
    if (group) {
      if (group.logic === '$and') group.items.forEach(visit);
      return;
    }
    const condition = filterCondition(node as RelationFilterCondition);
    const path =
      condition?.column === column && condition.operator === '$eq'
        ? relationFilterPath(condition.operand)
        : undefined;
    if (path) paths.push(path);
  }
}

export function relationFilterOperators(
  type: string,
): readonly RelationFilterOperator[] {
  if (type === 'json' || type === 'jsonb') return ['$hasAny', '$hasAll'];
  if (
    [
      'json',
      'blob',
      'native',
      'belongsTo',
      'hasOne',
      'hasMany',
      'belongsToMany',
    ].includes(type)
  )
    return [];
  return [
    '$eq',
    '$ne',
    '$in',
    ...(['string', 'char', 'text', 'uuid'].includes(type)
      ? (['$includes'] as const)
      : []),
    ...([
      'integer',
      'increments',
      'smallInt',
      'bigInt',
      'decimal',
      'float',
      'double',
      'date',
      'datetime',
      'datetimeTz',
      'timestamp',
    ].includes(type)
      ? (['$gt', '$lt'] as const)
      : []),
    '$empty',
  ];
}
