export interface OrganizationLabels {
  title: string;
  head: string;
  member: string;
}

export const organizationLabels: Readonly<Record<string, OrganizationLabels>> =
  {
    'en-US': { title: 'Organization', head: 'Head', member: 'Member' },
    'zh-CN': { title: '组织', head: '负责人', member: '成员' },
    'zh-TW': { title: '組織', head: '負責人', member: '成員' },
    'ja-JP': { title: '組織', head: '責任者', member: 'メンバー' },
    'es-ES': { title: 'Organización', head: 'Responsable', member: 'Miembro' },
    'pt-BR': { title: 'Organização', head: 'Responsável', member: 'Membro' },
    'fr-FR': { title: 'Organisation', head: 'Responsable', member: 'Membre' },
    'de-DE': { title: 'Organisation', head: 'Leitung', member: 'Mitglied' },
    'vi-VN': {
      title: 'Tổ chức',
      head: 'Người phụ trách',
      member: 'Thành viên',
    },
    'ru-RU': { title: 'Организация', head: 'Руководитель', member: 'Участник' },
    'ko-KR': { title: '조직', head: '책임자', member: '구성원' },
    'id-ID': {
      title: 'Organisasi',
      head: 'Penanggung Jawab',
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
      () => Promise.resolve(labels),
    ]),
  );
