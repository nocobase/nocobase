import { accessLabels } from '../shared/access-labels.js';
const englishSummaries = {
  createDepartment: (name: string) => `Create department “${name}”`,
  renameDepartment: (name: string) => `Rename department to “${name}”`,
  moveDepartment: (name: string, parent: string) =>
    `Move department “${name}” under “${parent}”`,
  deleteDepartment: (name: string) => `Delete department “${name}”`,
  addMembers: (name: string, count: number) =>
    `Add ${count} ${count === 1 ? 'member' : 'members'} to “${name}”`,
  removeMember: (name: string, person: string) =>
    `Remove ${person} from “${name}”`,
  setHead: (name: string, person: string) =>
    `Set ${person} as department manager of “${name}”`,
  clearHead: (name: string, person: string) =>
    `Remove ${person} as department manager of “${name}”`,
  setMain: (name: string, person: string) =>
    `Set “${name}” as ${person}’s primary department`,
  removeUser: (person: string) =>
    `Delete account ${person} and remove them from all departments`,
};

export type OrganizationSummaries = typeof englishSummaries;

const summaries: Readonly<Record<string, OrganizationSummaries>> = {
  'zh-CN': {
    createDepartment: (name) => `新建部门「${name}」`,
    renameDepartment: (name) => `将部门改名为「${name}」`,
    moveDepartment: (name, parent) => `将部门「${name}」移到「${parent}」下`,
    deleteDepartment: (name) => `删除部门「${name}」`,
    addMembers: (name, count) => `向「${name}」添加 ${count} 名成员`,
    removeMember: (name, person) => `将 ${person} 移出「${name}」`,
    setHead: (name, person) => `将 ${person} 设为「${name}」负责人`,
    clearHead: (name, person) => `取消 ${person} 的「${name}」负责人身份`,
    setMain: (name, person) => `将「${name}」设为 ${person} 的主部门`,
    removeUser: (person) => `删除账号 ${person}，移出所有部门`,
  },
  'zh-TW': {
    createDepartment: (name) => `新增部門「${name}」`,
    renameDepartment: (name) => `將部門重新命名為「${name}」`,
    moveDepartment: (name, parent) => `將部門「${name}」移到「${parent}」下`,
    deleteDepartment: (name) => `刪除部門「${name}」`,
    addMembers: (name, count) => `向「${name}」新增 ${count} 位成員`,
    removeMember: (name, person) => `將 ${person} 移出「${name}」`,
    setHead: (name, person) => `將 ${person} 設為「${name}」負責人`,
    clearHead: (name, person) => `取消 ${person} 的「${name}」負責人身分`,
    setMain: (name, person) => `將「${name}」設為 ${person} 的主要部門`,
    removeUser: (person) => `刪除帳號 ${person}，移出所有部門`,
  },
};

export function summariesFor(locale = 'en-US'): OrganizationSummaries {
  return summaries[locale] ?? englishSummaries;
}

export interface OrganizationLabels {
  title: string;
  head: string;
  member: string;
}

export const organizationLabels: Readonly<Record<string, OrganizationLabels>> =
  {
    'en-US': {
      title: 'Organization',
      head: 'Department manager',
      member: 'Member',
    },
    'zh-CN': { title: '组织', head: '部门负责人', member: '成员' },
    'zh-TW': { title: '組織', head: '部門負責人', member: '成員' },
    'ja-JP': { title: '組織', head: '部署責任者', member: 'メンバー' },
    'es-ES': {
      title: 'Organización',
      head: 'Responsable del departamento',
      member: 'Miembro',
    },
    'pt-BR': {
      title: 'Organização',
      head: 'Responsável pelo departamento',
      member: 'Membro',
    },
    'fr-FR': {
      title: 'Organisation',
      head: 'Responsable du service',
      member: 'Membre',
    },
    'de-DE': {
      title: 'Organisation',
      head: 'Abteilungsleitung',
      member: 'Mitglied',
    },
    'vi-VN': {
      title: 'Tổ chức',
      head: 'Trưởng phòng ban',
      member: 'Thành viên',
    },
    'ru-RU': {
      title: 'Организация',
      head: 'Руководитель отдела',
      member: 'Участник',
    },
    'ko-KR': { title: '조직', head: '부서 책임자', member: '구성원' },
    'id-ID': {
      title: 'Organisasi',
      head: 'Manajer departemen',
      member: 'Anggota',
    },
  };

export function labelsFor(locale = 'en-US'): OrganizationLabels {
  return organizationLabels[locale] ?? organizationLabels['en-US'];
}

export const organizationLocales: import('@nocobase/i18n').LocaleLoaders =
  Object.fromEntries(
    Object.entries(organizationLabels).map(([locale, labels]) => [
      locale,
      () => Promise.resolve({ ...labels, recordAccess: accessLabels[locale] }),
    ]),
  );
