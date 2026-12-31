export type RepositoryApiAction =
  | 'findMany'
  | 'findOne'
  | 'count'
  | 'aggregate'
  | 'groupBy'
  | 'exists'
  | 'createOne'
  | 'updateOne'
  | 'deleteOne';

export const allowedOptions: Record<RepositoryApiAction, readonly string[]> = {
  findMany: [
    'filter',
    'select',
    'sort',
    'distinct',
    'limit',
    'offset',
    'cursor',
    'direction',
  ],
  findOne: ['filter', 'select', 'sort'],
  count: ['filter'],
  aggregate: ['filter', 'aggregate'],
  groupBy: ['by', 'filter', 'aggregate', 'having', 'sort'],
  exists: ['filter'],
  createOne: ['values', 'select'],
  updateOne: ['filter', 'values', 'select', 'ifVersion'],
  deleteOne: ['filter', 'select', 'ifVersion'],
};
