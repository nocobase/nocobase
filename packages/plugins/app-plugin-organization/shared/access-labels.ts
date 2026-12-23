export interface AccessLabels {
  department: string;
  myDepartments: string;
  myDepartmentsHint: string;
  myDepartmentsAndBelow: string;
  myDepartmentsAndBelowHint: string;
}
export const accessLabels: Readonly<Record<string, AccessLabels>> = {
  'en-US': {
    department: 'Department',
    myDepartments: 'My departments',
    myDepartmentsHint: 'See records you own and records in your departments.',
    myDepartmentsAndBelow: 'My departments and sub-departments',
    myDepartmentsAndBelowHint:
      'See records you own and records in your departments and all their sub-departments.',
  },
  'zh-CN': {
    department: '部门',
    myDepartments: '我的部门',
    myDepartmentsHint: '查看自己负责的记录和所在部门的记录。',
    myDepartmentsAndBelow: '我的部门及以下',
    myDepartmentsAndBelowHint:
      '查看自己负责的记录、所在部门和所有下级部门的记录。',
  },
  'zh-TW': {
    department: '部門',
    myDepartments: '我的部門',
    myDepartmentsHint: '檢視自己負責的記錄和所在部門的記錄。',
    myDepartmentsAndBelow: '我的部門及以下',
    myDepartmentsAndBelowHint:
      '檢視自己負責的記錄、所在部門和所有下級部門的記錄。',
  },
  'ja-JP': {
    department: '部署',
    myDepartments: '自分の部署',
    myDepartmentsHint:
      '自分が担当するレコードと所属部署のレコードを表示します。',
    myDepartmentsAndBelow: '自分の部署と下位部署',
    myDepartmentsAndBelowHint:
      '自分が担当するレコードと、所属部署およびそのすべての下位部署のレコードを表示します。',
  },
  'es-ES': {
    department: 'Departamento',
    myDepartments: 'Mis departamentos',
    myDepartmentsHint:
      'Ver los registros a tu cargo y los de tus departamentos.',
    myDepartmentsAndBelow: 'Mis departamentos y sus subdepartamentos',
    myDepartmentsAndBelowHint:
      'Ver los registros a tu cargo y los de tus departamentos y todos sus subdepartamentos.',
  },
  'pt-BR': {
    department: 'Departamento',
    myDepartments: 'Meus departamentos',
    myDepartmentsHint:
      'Veja os registros sob sua responsabilidade e os dos seus departamentos.',
    myDepartmentsAndBelow: 'Meus departamentos e subdepartamentos',
    myDepartmentsAndBelowHint:
      'Veja os registros sob sua responsabilidade e os dos seus departamentos e de todos os subdepartamentos.',
  },
  'fr-FR': {
    department: 'Service',
    myDepartments: 'Mes services',
    myDepartmentsHint:
      'Voir les enregistrements dont vous êtes responsable et ceux de vos services.',
    myDepartmentsAndBelow: 'Mes services et leurs sous-services',
    myDepartmentsAndBelowHint:
      'Voir les enregistrements dont vous êtes responsable et ceux de vos services et de tous leurs sous-services.',
  },
  'de-DE': {
    department: 'Abteilung',
    myDepartments: 'Meine Abteilungen',
    myDepartmentsHint: 'Zeigt eigene Datensätze und die Ihrer Abteilungen an.',
    myDepartmentsAndBelow: 'Meine Abteilungen und Unterabteilungen',
    myDepartmentsAndBelowHint:
      'Zeigt eigene Datensätze und die Ihrer Abteilungen einschließlich aller Unterabteilungen an.',
  },
  'vi-VN': {
    department: 'Phòng ban',
    myDepartments: 'Phòng ban của tôi',
    myDepartmentsHint:
      'Xem các bản ghi bạn phụ trách và các bản ghi của phòng ban bạn thuộc về.',
    myDepartmentsAndBelow: 'Phòng ban của tôi và các phòng ban cấp dưới',
    myDepartmentsAndBelowHint:
      'Xem các bản ghi bạn phụ trách và các bản ghi của phòng ban bạn thuộc về cùng tất cả phòng ban cấp dưới.',
  },
  'id-ID': {
    department: 'Departemen',
    myDepartments: 'Departemen saya',
    myDepartmentsHint:
      'Lihat catatan yang Anda tangani dan catatan di departemen Anda.',
    myDepartmentsAndBelow: 'Departemen saya dan subdepartemennya',
    myDepartmentsAndBelowHint:
      'Lihat catatan yang Anda tangani dan catatan di departemen Anda beserta semua subdepartemennya.',
  },
  'ru-RU': {
    department: 'Отдел',
    myDepartments: 'Мои отделы',
    myDepartmentsHint:
      'Доступны записи, за которые вы отвечаете, и записи ваших отделов.',
    myDepartmentsAndBelow: 'Мои отделы и подотделы',
    myDepartmentsAndBelowHint:
      'Доступны записи, за которые вы отвечаете, и записи ваших отделов и всех их подотделов.',
  },
  'ko-KR': {
    department: '부서',
    myDepartments: '내 부서',
    myDepartmentsHint:
      '내가 담당하는 레코드와 내 부서의 레코드를 볼 수 있습니다.',
    myDepartmentsAndBelow: '내 부서 및 하위 부서',
    myDepartmentsAndBelowHint:
      '내가 담당하는 레코드와 내 부서 및 모든 하위 부서의 레코드를 볼 수 있습니다.',
  },
};
