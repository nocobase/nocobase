export interface Members {
  departmentIds: string[];
  includeDescendants?: boolean;
}
export interface Leaders {
  departmentIds: string[];
}
export interface Superiors {
  level: number;
  type: 'department' | 'direct';
}

export function peopleTitle(
  name: 'members' | 'leaders' | 'subjectLeaders' | 'subjectSuperiors',
): { key: string; title: string; titleI18nKey: string; titleI18nNs: string } {
  const titles = {
    members: 'Department members',
    leaders: 'Department leaders',
    subjectLeaders: "Reference person's primary department leaders",
    subjectSuperiors: "Reference person's superiors",
  };
  return {
    key: 'department.' + name,
    title: titles[name],
    titleI18nKey: 'userScopes.' + name,
    titleI18nNs: '@nocobase/app-plugin-department',
  };
}
