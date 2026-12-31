/** What the preview of a notification template fills in, in the language the preview is shown in. */
interface NoticeSample {
  readonly approval: string;
  readonly title: string;
  readonly node: string;
  readonly comment: string;
}

const english: NoticeSample = {
  approval: 'Leave',
  title: 'Moving house',
  node: 'Team lead',
  comment: 'Reviewed',
};

const samples: Readonly<Record<string, NoticeSample>> = {
  'en-US': english,
  'zh-CN': {
    approval: '请假',
    title: '搬家',
    node: '部门经理',
    comment: '已核对',
  },
  'zh-TW': {
    approval: '請假',
    title: '搬家',
    node: '主管簽核',
    comment: '已確認',
  },
  'ja-JP': {
    approval: '休暇申請',
    title: '引っ越し',
    node: 'チームリーダー',
    comment: '確認しました',
  },
  'de-DE': {
    approval: 'Urlaub',
    title: 'Umzug',
    node: 'Teamleitung',
    comment: 'Geprüft',
  },
  'es-ES': {
    approval: 'Permiso',
    title: 'Mudanza',
    node: 'Responsable de equipo',
    comment: 'Revisado',
  },
  'fr-FR': {
    approval: 'Congé',
    title: 'Déménagement',
    node: 'Chef d’équipe',
    comment: 'Vérifié',
  },
  'id-ID': {
    approval: 'Cuti',
    title: 'Pindah rumah',
    node: 'Ketua tim',
    comment: 'Sudah ditinjau',
  },
  'pt-BR': {
    approval: 'Licença',
    title: 'Mudança de casa',
    node: 'Líder da equipe',
    comment: 'Revisado',
  },
  'vi-VN': {
    approval: 'Nghỉ phép',
    title: 'Chuyển nhà',
    node: 'Trưởng nhóm',
    comment: 'Đã xem xét',
  },
  'ko-KR': {
    approval: '휴가 신청',
    title: '이사',
    node: '팀장',
    comment: '확인했습니다',
  },
  'ru-RU': {
    approval: 'Отпуск',
    title: 'Переезд',
    node: 'Руководитель группы',
    comment: 'Проверено',
  },
};

export const noticeSample = (locale: string): NoticeSample =>
  samples[locale] ?? english;
