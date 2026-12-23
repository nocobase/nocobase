/**
 * The sentences the endpoints that save a person's departments or move primary departments in bulk return for their changes and warnings, in the request's language. Department
 * paths are joined with " / "; names are quoted the way each language quotes them.
 */
export interface MembershipTexts {
  join(path: string, isMain: boolean, isHead: boolean): string;
  leave(path: string): string;
  main(path: string): string;
  head(path: string, isHead: boolean): string;
  headReplaced(department: string, person: string): string;
  noHead(department: string): string;
  noDepartment(person: string): string;
  /** One person's move; `from` is null for someone without departments. */
  transfer(
    person: string,
    from: string | null,
    to: string,
    previousMain: 'end' | 'keep',
  ): string;
  skipped(person: string): string;
  /** The change record summary of saving a person's departments. */
  summary(person: string): string;
  /** The change record summary of a bulk primary department change. */
  transferSummary(department: string, count: number): string;
}

const enUS: MembershipTexts = {
  join: (path, isMain, isHead) =>
    `Join: ${path}${isMain ? ' (primary)' : ''}${isHead ? ', as department manager' : ''}`,
  leave: (path) => `Leave: ${path}`,
  main: (path) => `Primary department changes to: ${path}`,
  head: (path, isHead) =>
    `${isHead ? 'Becomes department manager' : 'No longer department manager'}: ${path}`,
  headReplaced: (department, person) =>
    `${person}, the current department manager of “${department}”, becomes a regular member`,
  noHead: (department) => `“${department}” will have no department manager`,
  noDepartment: (person) =>
    `${person} will no longer belong to any department and will appear under “No department”`,
  transfer: (person, from, to, previousMain) =>
    from === null
      ? `${person}: No department → ${to}`
      : `${person}: ${from} → ${to}, ${previousMain === 'end' ? `leaves ${from}` : `keeps ${from} as another department`}`,
  skipped: (person) =>
    `${person}: the primary department is already here, skipped`,
  summary: (person) => `Change ${person}’s departments`,
  transferSummary: (department, count) =>
    `Move the primary department of ${count} ${count === 1 ? 'person' : 'people'} to “${department}”`,
};

const texts: Readonly<Record<string, MembershipTexts>> = {
  'en-US': enUS,
  'zh-CN': {
    join: (path, isMain, isHead) =>
      `加入：${path}${isMain ? '（主部门）' : ''}${isHead ? '，担任负责人' : ''}`,
    leave: (path) => `移出：${path}`,
    main: (path) => `主部门改为：${path}`,
    head: (path, isHead) =>
      `${isHead ? '设为负责人' : '不再是负责人'}：${path}`,
    headReplaced: (department, person) =>
      `「${department}」现在的负责人${person}会改为普通成员`,
    noHead: (department) => `「${department}」将没有负责人`,
    noDepartment: (person) =>
      `${person}不再属于任何部门，会出现在「未分配部门」里`,
    transfer: (person, from, to, previousMain) =>
      from === null
        ? `${person}：未分配部门 → ${to}`
        : `${person}：${from} → ${to}，${previousMain === 'end' ? `移出${from}` : `${from}保留为其他部门`}`,
    skipped: (person) => `${person}：主部门已经是这里，跳过`,
    summary: (person) => `调整 ${person} 的部门`,
    transferSummary: (department, count) =>
      `将 ${count} 人的主部门改为「${department}」`,
  },
  'zh-TW': {
    join: (path, isMain, isHead) =>
      `加入：${path}${isMain ? '（主要部門）' : ''}${isHead ? '，擔任負責人' : ''}`,
    leave: (path) => `移出：${path}`,
    main: (path) => `主要部門改為：${path}`,
    head: (path, isHead) =>
      `${isHead ? '設為負責人' : '不再是負責人'}：${path}`,
    headReplaced: (department, person) =>
      `「${department}」目前的負責人${person}會改為一般成員`,
    noHead: (department) => `「${department}」將沒有負責人`,
    noDepartment: (person) =>
      `${person}不再屬於任何部門，會出現在「未分配部門」中`,
    transfer: (person, from, to, previousMain) =>
      from === null
        ? `${person}：未分配部門 → ${to}`
        : `${person}：${from} → ${to}，${previousMain === 'end' ? `移出${from}` : `${from}保留為其他部門`}`,
    skipped: (person) => `${person}：主要部門已經是這裡，略過`,
    summary: (person) => `調整 ${person} 的部門`,
    transferSummary: (department, count) =>
      `將 ${count} 人的主要部門改為「${department}」`,
  },
  'ja-JP': {
    join: (path, isMain, isHead) =>
      `追加：${path}${isMain ? '（主所属）' : ''}${isHead ? '、部署責任者に設定' : ''}`,
    leave: (path) => `外れる部署：${path}`,
    main: (path) => `新しい主所属：${path}`,
    head: (path, isHead) =>
      `${isHead ? '部署責任者に設定' : '部署責任者から外す'}：${path}`,
    headReplaced: (department, person) =>
      `「${department}」の現在の責任者「${person}」は、一般のメンバーになります`,
    noHead: (department) => `「${department}」の部署責任者がいなくなります`,
    noDepartment: (person) =>
      `「${person}」はどの部署にも所属しなくなり、「部署未所属」に表示されます`,
    transfer: (person, from, to, previousMain) =>
      from === null
        ? `${person}：部署未所属 → ${to}`
        : `${person}：${from} → ${to}（${previousMain === 'end' ? `${from}から外す` : `${from}はその他の所属として残す`}）`,
    skipped: (person) => `${person}：すでに主所属のためスキップ`,
    summary: (person) => `「${person}」の所属部署を変更`,
    transferSummary: (department, count) =>
      `${count}人の主所属を「${department}」に変更`,
  },
  'es-ES': {
    join: (path, isMain, isHead) =>
      `Se une a: ${path}${isMain ? ' (principal)' : ''}${isHead ? ', como responsable' : ''}`,
    leave: (path) => `Sale de: ${path}`,
    main: (path) => `El departamento principal pasa a ser: ${path}`,
    head: (path, isHead) =>
      `${isHead ? 'Pasa a ser responsable' : 'Deja de ser responsable'}: ${path}`,
    headReplaced: (department, person) =>
      `${person}, responsable actual de «${department}», pasa a ser miembro`,
    noHead: (department) => `«${department}» se quedará sin responsable`,
    noDepartment: (person) =>
      `${person} ya no pertenecerá a ningún departamento y aparecerá en «Sin departamento»`,
    transfer: (person, from, to, previousMain) =>
      from === null
        ? `${person}: Sin departamento → ${to}`
        : `${person}: ${from} → ${to}, ${previousMain === 'end' ? `sale de ${from}` : `mantiene ${from} como otro departamento`}`,
    skipped: (person) =>
      `${person}: el departamento principal ya es este, se omite`,
    summary: (person) => `Cambiar los departamentos de ${person}`,
    transferSummary: (department, count) =>
      `Cambiar el departamento principal de ${count} ${count === 1 ? 'persona' : 'personas'} a «${department}»`,
  },
  'pt-BR': {
    join: (path, isMain, isHead) =>
      `Entra em: ${path}${isMain ? ' (principal)' : ''}${isHead ? ', como responsável' : ''}`,
    leave: (path) => `Sai de: ${path}`,
    main: (path) => `O departamento principal passa a ser: ${path}`,
    head: (path, isHead) =>
      `${isHead ? 'Passa a ser responsável' : 'Deixa de ser responsável'}: ${path}`,
    headReplaced: (department, person) =>
      `${person}, responsável atual de “${department}”, passa a ser membro`,
    noHead: (department) => `“${department}” ficará sem responsável`,
    noDepartment: (person) =>
      `${person} não pertencerá mais a nenhum departamento e aparecerá em “Sem departamento”`,
    transfer: (person, from, to, previousMain) =>
      from === null
        ? `${person}: Sem departamento → ${to}`
        : `${person}: ${from} → ${to}, ${previousMain === 'end' ? `sai de ${from}` : `mantém ${from} como outro departamento`}`,
    skipped: (person) =>
      `${person}: o departamento principal já é este, ignorado`,
    summary: (person) => `Alterar os departamentos de ${person}`,
    transferSummary: (department, count) =>
      `Mudar o departamento principal de ${count} ${count === 1 ? 'pessoa' : 'pessoas'} para “${department}”`,
  },
  'fr-FR': {
    join: (path, isMain, isHead) =>
      `Rejoint : ${path}${isMain ? ' (principal)' : ''}${isHead ? ', comme responsable' : ''}`,
    leave: (path) => `Quitte : ${path}`,
    main: (path) => `Le service principal devient : ${path}`,
    head: (path, isHead) =>
      `${isHead ? 'Devient responsable' : 'N’est plus responsable'} : ${path}`,
    headReplaced: (department, person) =>
      `${person}, responsable actuel de « ${department} », devient simple membre`,
    noHead: (department) => `« ${department} » n’aura plus de responsable`,
    noDepartment: (person) =>
      `${person} n’appartiendra plus à aucun service et apparaîtra dans « Sans service »`,
    transfer: (person, from, to, previousMain) =>
      from === null
        ? `${person} : Sans service → ${to}`
        : `${person} : ${from} → ${to}, ${previousMain === 'end' ? `quitte ${from}` : `garde ${from} comme autre service`}`,
    skipped: (person) =>
      `${person} : le service principal est déjà celui-ci, ignoré`,
    summary: (person) => `Modifier les services de ${person}`,
    transferSummary: (department, count) =>
      `Changer le service principal de ${count} ${count === 1 ? 'personne' : 'personnes'} pour « ${department} »`,
  },
  'de-DE': {
    join: (path, isMain, isHead) =>
      `Beitritt: ${path}${isMain ? ' (Hauptabteilung)' : ''}${isHead ? ', als Abteilungsleitung' : ''}`,
    leave: (path) => `Austritt: ${path}`,
    main: (path) => `Neue Hauptabteilung: ${path}`,
    head: (path, isHead) =>
      `${isHead ? 'Wird Abteilungsleitung' : 'Nicht mehr Abteilungsleitung'}: ${path}`,
    headReplaced: (department, person) =>
      `${person}, die aktuelle Abteilungsleitung von „${department}“, wird normales Mitglied`,
    noHead: (department) =>
      `„${department}“ hat danach keine Abteilungsleitung`,
    noDepartment: (person) =>
      `${person} gehört danach keiner Abteilung mehr an und erscheint unter „Ohne Abteilung“`,
    transfer: (person, from, to, previousMain) =>
      from === null
        ? `${person}: Ohne Abteilung → ${to}`
        : `${person}: ${from} → ${to}, ${previousMain === 'end' ? `verlässt ${from}` : `behält ${from} als weitere Abteilung`}`,
    skipped: (person) =>
      `${person}: Die Hauptabteilung ist bereits diese, übersprungen`,
    summary: (person) => `Abteilungen von ${person} ändern`,
    transferSummary: (department, count) =>
      `Hauptabteilung von ${count} ${count === 1 ? 'Person' : 'Personen'} in „${department}“ ändern`,
  },
  'vi-VN': {
    join: (path, isMain, isHead) =>
      `Tham gia: ${path}${isMain ? ' (chính)' : ''}${isHead ? ', làm trưởng phòng ban' : ''}`,
    leave: (path) => `Rời khỏi: ${path}`,
    main: (path) => `Phòng ban chính đổi thành: ${path}`,
    head: (path, isHead) =>
      `${isHead ? 'Trở thành trưởng phòng ban' : 'Không còn là trưởng phòng ban'}: ${path}`,
    headReplaced: (department, person) =>
      `${person}, trưởng phòng ban hiện tại của “${department}”, trở thành thành viên thường`,
    noHead: (department) => `“${department}” sẽ không có trưởng phòng ban`,
    noDepartment: (person) =>
      `${person} sẽ không còn thuộc phòng ban nào và xuất hiện trong “Chưa có phòng ban”`,
    transfer: (person, from, to, previousMain) =>
      from === null
        ? `${person}: Chưa có phòng ban → ${to}`
        : `${person}: ${from} → ${to}, ${previousMain === 'end' ? `rời ${from}` : `giữ ${from} làm phòng ban khác`}`,
    skipped: (person) =>
      `${person}: phòng ban chính đã là phòng ban này, bỏ qua`,
    summary: (person) => `Điều chỉnh phòng ban của ${person}`,
    transferSummary: (department, count) =>
      `Đổi phòng ban chính của ${count} người thành “${department}”`,
  },
  'id-ID': {
    join: (path, isMain, isHead) =>
      `Bergabung: ${path}${isMain ? ' (utama)' : ''}${isHead ? ', sebagai manajer departemen' : ''}`,
    leave: (path) => `Keluar: ${path}`,
    main: (path) => `Departemen utama menjadi: ${path}`,
    head: (path, isHead) =>
      `${isHead ? 'Menjadi manajer departemen' : 'Tidak lagi manajer departemen'}: ${path}`,
    headReplaced: (department, person) =>
      `${person}, manajer departemen “${department}” saat ini, menjadi anggota biasa`,
    noHead: (department) =>
      `“${department}” tidak akan memiliki manajer departemen`,
    noDepartment: (person) =>
      `${person} tidak lagi termasuk departemen mana pun dan akan muncul di “Tanpa departemen”`,
    transfer: (person, from, to, previousMain) =>
      from === null
        ? `${person}: Tanpa departemen → ${to}`
        : `${person}: ${from} → ${to}, ${previousMain === 'end' ? `keluar dari ${from}` : `mempertahankan ${from} sebagai departemen lain`}`,
    skipped: (person) => `${person}: departemen utama sudah di sini, dilewati`,
    summary: (person) => `Ubah departemen ${person}`,
    transferSummary: (department, count) =>
      `Ubah departemen utama ${count} orang menjadi “${department}”`,
  },
  'ko-KR': {
    join: (path, isMain, isHead) =>
      `추가: ${path}${isMain ? '(주 소속)' : ''}${isHead ? ', 부서장으로 지정' : ''}`,
    leave: (path) => `제외: ${path}`,
    main: (path) => `새 주 소속: ${path}`,
    head: (path, isHead) =>
      `${isHead ? '부서장으로 지정' : '부서장 지정 해제'}: ${path}`,
    headReplaced: (department, person) =>
      `“${department}” 부서의 현재 부서장인 “${person}” 구성원이 일반 구성원이 됩니다`,
    noHead: (department) => `“${department}” 부서의 부서장이 공석이 됩니다`,
    noDepartment: (person) =>
      `“${person}” 구성원은 모든 부서에서 제외되어 “부서 없음”에 표시됩니다`,
    transfer: (person, from, to, previousMain) =>
      from === null
        ? `${person}: 부서 없음 → ${to}`
        : `${person}: ${from} → ${to}, ${previousMain === 'end' ? `${from}에서 제외` : `${from}: 다른 소속 부서로 유지`}`,
    skipped: (person) => `${person}: 이미 주 소속 부서이므로 건너뜀`,
    summary: (person) => `“${person}” 구성원의 소속 부서 변경`,
    transferSummary: (department, count) =>
      `${count}명의 주 소속을 “${department}” 부서로 변경`,
  },
  'ru-RU': {
    join: (path, isMain, isHead) =>
      `Добавление в отдел: ${path}${isMain ? ' (основной)' : ''}${isHead ? ', руководитель' : ''}`,
    leave: (path) => `Исключение из отдела: ${path}`,
    main: (path) => `Новый основной отдел: ${path}`,
    head: (path, isHead) =>
      `${isHead ? 'Назначение руководителем' : 'Снятие с должности руководителя'}: ${path}`,
    headReplaced: (department, person) =>
      `Текущий руководитель отдела «${department}» (${person}) станет обычным сотрудником`,
    noHead: (department) => `Отдел «${department}» останется без руководителя`,
    noDepartment: (person) =>
      `${person}: сотрудник не будет состоять ни в одном отделе и появится в списке «Без отдела»`,
    transfer: (person, from, to, previousMain) =>
      from === null
        ? `${person}: Без отдела → ${to}`
        : `${person}: ${from} → ${to}, ${previousMain === 'end' ? `исключение из отдела «${from}»` : `«${from}» останется дополнительным отделом`}`,
    skipped: (person) =>
      `${person}: этот отдел уже основной, изменений не будет`,
    summary: (person) => `Изменение отделов сотрудника: ${person}`,
    transferSummary: (department, count) =>
      `Новый основной отдел «${department}» для сотрудников: ${count}`,
  },
};

export function membershipTextsFor(locale = 'en-US'): MembershipTexts {
  return texts[locale] ?? enUS;
}
