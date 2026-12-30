import type { LocaleResource } from '@nocobase/i18n';

import type admin from './admin.en-US.js';

const environmentPeople: LocaleResource<(typeof admin)['environmentPeople']> = {
  modified: '本環境已修改',
  edit: '修改人員',
  save: '儲存',
  restore: '還原預設',
  restored: '「{{step}}」已還原為預設人員',
  restoreTitle: '還原「{{step}}」的預設人員？',
  restoreDescription: '本環境設定的人員將被移除，還原為以下人員：',
  saved: '「{{step}}」的人員已儲存',
  discardTitle: '捨棄修改？',
  keepEditing: '繼續編輯',
  discard: '捨棄',
  liveHint: '此版本正在使用，儲存後立即對新發起的簽核生效。',
  everyoneLocked: '只有修改流程定義才能允許所有人發起。',
  applicantReplaced: '流程預設由申請人處理此步驟，在此選擇的人員將取代申請人。',
  applicantNote: '提交該簽核的人。',
  needPeople: '請至少新增一個條件。',
  incomplete: '請填寫完整或移除未完成的條件。',
  defaultsChanged: '流程預設值已更新，本環境仍使用自己的設定。',
  newDefault: '新預設值',
  keep: '保留目前設定',
  kept: '「{{step}}」保留目前人員',
  missingStep: '選擇人員後才能使用此版本。',
  unavailableStep: '此處選擇的角色、部門或其他內容已不存在，請重新選擇人員。',
  adjust: '調整人員',
  adjusted: '已建立 V{{no}}，修改人員後即可啟用。',
  frozenNotice:
    '此版本已被使用，無法再修改。可在流程相同的新版本中調整人員，進行中的簽核仍使用原版本的人員。',
  frozenStep: '此版本已被使用，請在新版本中調整人員。',
  activeNotice:
    '此版本正在使用，直接修改需要發布權限。可在新版本中調整人員，再請有發布權限的人啟用。',
  activeStep: '此版本正在使用，請在新版本中調整人員。',
  missingNotice: '請先為以下步驟選擇人員，再使用此版本。',
  defaultsNotice: '以下步驟的流程預設值已更新，本環境仍使用自己的設定。',
  finishEditing: '請先儲存或取消正在修改的人員。',
  group_subject: '與申請人相關',
  group_fixed: '指定人員',
  group_variables: '來自表單',
  previewFor: '預覽的申請人',
  on: '開啟',
  off: '關閉',
  replace: '批次替換人員',
  replaceTitle: '替換人員',
  replaceDescription:
    '在此版本所有指定了該人員的步驟中，將其替換為另一人。角色、部門等其他條件保持不變。',
  replaceFrom: '將',
  replaceTo: '替換為',
  replaceSteps: '{{name}}出現在：{{steps}}',
  replaceAction: '替換',
  replaced: '已將{{from}}替換為{{to}}',
  useTitle: '使用 V{{no}}？',
  useDescription:
    '新發起的簽核將使用 V{{no}}，進行中的簽核仍使用原版本及其人員。',
  samePeople: '僅人員調整，流程與 V{{no}} 相同',
};

export default environmentPeople;
