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
  'en-US': englishSummaries,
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
  'ja-JP': {
    createDepartment: (name) => `部署「${name}」を作成`,
    renameDepartment: (name) => `部署名を「${name}」に変更`,
    moveDepartment: (name, parent) =>
      `部署「${name}」を「${parent}」の下に移動`,
    deleteDepartment: (name) => `部署「${name}」を削除`,
    addMembers: (name, count) => `「${name}」にメンバーを${count}人追加`,
    removeMember: (name, person) => `「${name}」から「${person}」を外す`,
    setHead: (name, person) => `「${person}」を「${name}」の部署責任者に設定`,
    clearHead: (name, person) =>
      `「${person}」を「${name}」の部署責任者から外す`,
    setMain: (name, person) => `「${person}」の主所属を「${name}」に設定`,
    removeUser: (person) =>
      `アカウント「${person}」を削除し、すべての部署から外す`,
  },
  'ko-KR': {
    createDepartment: (name) => `“${name}” 부서 만들기`,
    renameDepartment: (name) => `부서 이름 변경: ${name}`,
    moveDepartment: (name, parent) =>
      `“${name}” 부서를 “${parent}” 아래로 이동`,
    deleteDepartment: (name) => `“${name}” 부서 삭제`,
    addMembers: (name, count) => `“${name}” 부서에 구성원 ${count}명 추가`,
    removeMember: (name, person) =>
      `“${name}” 부서에서 “${person}” 구성원 제외`,
    setHead: (name, person) => `“${person}” 구성원을 “${name}” 부서장으로 지정`,
    clearHead: (name, person) =>
      `“${person}” 구성원의 “${name}” 부서장 지정 해제`,
    setMain: (name, person) =>
      `“${person}” 구성원의 주 소속을 “${name}” 부서로 지정`,
    removeUser: (person) => `“${person}” 계정을 삭제하고 모든 부서에서 제외`,
  },
  'ru-RU': {
    createDepartment: (name) => `Создание отдела «${name}»`,
    renameDepartment: (name) => `Переименование отдела: «${name}»`,
    moveDepartment: (name, parent) =>
      `Перемещение отдела «${name}» в «${parent}»`,
    deleteDepartment: (name) => `Удаление отдела «${name}»`,
    addMembers: (name, count) =>
      `Добавление сотрудников в отдел «${name}»: ${count}`,
    removeMember: (name, person) => `Исключение из отдела «${name}»: ${person}`,
    setHead: (name, person) =>
      `Назначение руководителем отдела «${name}»: ${person}`,
    clearHead: (name, person) =>
      `Снятие с должности руководителя отдела «${name}»: ${person}`,
    setMain: (name, person) => `Основной отдел — «${name}»: ${person}`,
    removeUser: (person) =>
      `Удаление учётной записи и исключение из всех отделов: ${person}`,
  },
  'es-ES': {
    createDepartment: (name) => `Crear el departamento «${name}»`,
    renameDepartment: (name) =>
      `Cambiar el nombre del departamento a «${name}»`,
    moveDepartment: (name, parent) =>
      `Mover el departamento «${name}» a «${parent}»`,
    deleteDepartment: (name) => `Eliminar el departamento «${name}»`,
    addMembers: (name, count) =>
      `Añadir ${count} ${count === 1 ? 'miembro' : 'miembros'} a «${name}»`,
    removeMember: (name, person) => `Quitar a ${person} de «${name}»`,
    setHead: (name, person) => `Nombrar a ${person} responsable de «${name}»`,
    clearHead: (name, person) =>
      `Retirar a ${person} como responsable de «${name}»`,
    setMain: (name, person) =>
      `Establecer «${name}» como departamento principal de ${person}`,
    removeUser: (person) =>
      `Eliminar la cuenta ${person} y quitarla de todos los departamentos`,
  },
  'pt-BR': {
    createDepartment: (name) => `Criar o departamento “${name}”`,
    renameDepartment: (name) => `Renomear o departamento para “${name}”`,
    moveDepartment: (name, parent) =>
      `Mover o departamento “${name}” para “${parent}”`,
    deleteDepartment: (name) => `Excluir o departamento “${name}”`,
    addMembers: (name, count) =>
      `Adicionar ${count} ${count === 1 ? 'membro' : 'membros'} a “${name}”`,
    removeMember: (name, person) => `Remover ${person} de “${name}”`,
    setHead: (name, person) =>
      `Definir ${person} como responsável por “${name}”`,
    clearHead: (name, person) =>
      `Remover ${person} da função de responsável por “${name}”`,
    setMain: (name, person) =>
      `Definir “${name}” como departamento principal de ${person}`,
    removeUser: (person) =>
      `Excluir a conta ${person} e removê-la de todos os departamentos`,
  },
  'fr-FR': {
    createDepartment: (name) => `Créer le service « ${name} »`,
    renameDepartment: (name) => `Renommer le service en « ${name} »`,
    moveDepartment: (name, parent) =>
      `Déplacer le service « ${name} » sous « ${parent} »`,
    deleteDepartment: (name) => `Supprimer le service « ${name} »`,
    addMembers: (name, count) =>
      `Ajouter ${count} ${count === 1 ? 'membre' : 'membres'} à « ${name} »`,
    removeMember: (name, person) => `Retirer ${person} de « ${name} »`,
    setHead: (name, person) => `Nommer ${person} responsable de « ${name} »`,
    clearHead: (name, person) =>
      `Retirer à ${person} la responsabilité de « ${name} »`,
    setMain: (name, person) =>
      `Définir « ${name} » comme service principal de ${person}`,
    removeUser: (person) =>
      `Supprimer le compte ${person} et le retirer de tous les services`,
  },
  'de-DE': {
    createDepartment: (name) => `Abteilung „${name}“ erstellen`,
    renameDepartment: (name) => `Abteilung in „${name}“ umbenennen`,
    moveDepartment: (name, parent) =>
      `Abteilung „${name}“ nach „${parent}“ verschieben`,
    deleteDepartment: (name) => `Abteilung „${name}“ löschen`,
    addMembers: (name, count) =>
      `${count} ${count === 1 ? 'Mitglied' : 'Mitglieder'} zu „${name}“ hinzufügen`,
    removeMember: (name, person) => `${person} aus „${name}“ entfernen`,
    setHead: (name, person) =>
      `${person} als Abteilungsleitung von „${name}“ festlegen`,
    clearHead: (name, person) =>
      `${person} als Abteilungsleitung von „${name}“ abberufen`,
    setMain: (name, person) =>
      `„${name}“ als Hauptabteilung von ${person} festlegen`,
    removeUser: (person) =>
      `Konto ${person} löschen und aus allen Abteilungen entfernen`,
  },
  'vi-VN': {
    createDepartment: (name) => `Tạo phòng ban “${name}”`,
    renameDepartment: (name) => `Đổi tên phòng ban thành “${name}”`,
    moveDepartment: (name, parent) =>
      `Chuyển phòng ban “${name}” vào “${parent}”`,
    deleteDepartment: (name) => `Xóa phòng ban “${name}”`,
    addMembers: (name, count) => `Thêm ${count} thành viên vào “${name}”`,
    removeMember: (name, person) => `Đưa ${person} ra khỏi “${name}”`,
    setHead: (name, person) =>
      `Đặt ${person} làm trưởng phòng ban của “${name}”`,
    clearHead: (name, person) =>
      `Bỏ vai trò trưởng phòng ban của ${person} tại “${name}”`,
    setMain: (name, person) =>
      `Đặt “${name}” làm phòng ban chính của ${person}`,
    removeUser: (person) =>
      `Xóa tài khoản ${person} và đưa ra khỏi tất cả phòng ban`,
  },
  'id-ID': {
    createDepartment: (name) => `Buat departemen “${name}”`,
    renameDepartment: (name) => `Ubah nama departemen menjadi “${name}”`,
    moveDepartment: (name, parent) =>
      `Pindahkan departemen “${name}” ke “${parent}”`,
    deleteDepartment: (name) => `Hapus departemen “${name}”`,
    addMembers: (name, count) => `Tambahkan ${count} anggota ke “${name}”`,
    removeMember: (name, person) => `Keluarkan ${person} dari “${name}”`,
    setHead: (name, person) =>
      `Tetapkan ${person} sebagai manajer departemen “${name}”`,
    clearHead: (name, person) =>
      `Berhentikan ${person} sebagai manajer departemen “${name}”`,
    setMain: (name, person) =>
      `Tetapkan “${name}” sebagai departemen utama ${person}`,
    removeUser: (person) =>
      `Hapus akun ${person} dan keluarkan dari semua departemen`,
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
      member: 'Сотрудник',
    },
    'ko-KR': { title: '조직', head: '부서장', member: '구성원' },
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
