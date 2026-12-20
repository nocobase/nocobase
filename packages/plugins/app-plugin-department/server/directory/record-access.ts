import type { DatabaseConnection, FilterNode } from '@nocobase/db';
import type { DepartmentScopeService } from '../tokens.js';
import { checkField } from './scope.js';

interface Rule {
  key: string;
  title: { ns: string; key: string };
  description: { ns: string; key: string };
  personal: true;
  collections: ['*'];
  requiredFields: ['departmentId'];
  resolve(context: {
    principal: { type: string; id?: string };
    collection: string;
  }): Promise<FilterNode | false>;
}

export function departmentRules(
  main: () => DatabaseConnection,
  scopes: DepartmentScopeService,
): Rule[] {
  const ns = '@nocobase/app-plugin-department';
  return (['myDepartment', 'myDepartmentAndBelow'] as const).map((name) => ({
    key: 'department.' + name,
    title: { ns, key: 'recordAccess.' + name },
    description: { ns, key: 'recordAccess.' + name + 'Hint' },
    collections: ['*'],
    personal: true,
    requiredFields: ['departmentId'],
    async resolve({ principal, collection }) {
      const connection = main();
      await checkField(connection, collection);
      if (principal.type !== 'user' || !principal.id) return false;
      return scopes.departmentFilter({
        connection,
        userId: principal.id,
        scope: name === 'myDepartment' ? 'mine' : 'mineAndBelow',
      });
    },
  }));
}
