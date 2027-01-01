import type { LocaleResource } from '@nocobase/i18n';

import type admin from './admin.en-US.js';

const environmentPeople: LocaleResource<(typeof admin)['environmentPeople']> = {
  modified: '本環境已修改',
  saving: '儲存中…',
  autoSaved: '已自動儲存',
  unsaved: '有未儲存的修改',
  saveFailed: '修改未儲存。',
  restore: '還原預設',
  restored: '「{{step}}」已還原為預設人員',
  restoreTitle: '還原「{{step}}」的預設人員？',
  restoreDescription: '本環境設定的人員將被移除，還原為以下人員：',
  discard: '捨棄',
  everyoneLocked: '只有修改流程定義才能允許所有人發起。',
  applicantNote: '提交該簽核的人。',
  needPeople: '請至少新增一個條件。',
  defaultsChanged: '流程預設值已更新，本環境仍使用自己的設定。',
  newDefault: '新預設值',
  keep: '保留目前設定',
  kept: '「{{step}}」保留目前人員',
  missingStep: '選擇人員後才能使用此版本。',
  unavailableStep: '此處選擇的角色、部門或其他內容已不存在，請重新選擇人員。',
  copy: '複製為新版本',
  copied: '已複製為 V{{no}}，尚未啟用',
  frozenNotice:
    '此版本已被使用，流程和人員都無法再修改。新版本中只能調整人員，啟用後對新發起的簽核生效。',
  activeNotice:
    '此版本正在使用，直接修改需要發布權限。新版本中只能調整人員，由有發布權限的人啟用後對新發起的簽核生效。',
  frozenDraftNotice:
    '此版本已被使用，流程和人員都無法再修改。已有草稿 V{{no}}，可繼續設定人員。',
  frozenImportedNotice:
    '此版本已被使用，流程和人員都無法再修改。已有待啟用的匯入版本 V{{no}}，可在其中設定人員。',
  frozenDraftsNotice:
    '此版本已被使用，流程和人員都無法再修改。目前已有 {{total}} 個未發布草稿，最新為 V{{no}}。',
  activeDraftNotice:
    '此版本正在使用，直接修改需要發布權限。已有草稿 V{{no}}，可繼續設定人員。',
  activeImportedNotice:
    '此版本正在使用，直接修改需要發布權限。已有待啟用的匯入版本 V{{no}}，可在其中設定人員。',
  activeDraftsNotice:
    '此版本正在使用，直接修改需要發布權限。目前已有 {{total}} 個未發布草稿，最新為 V{{no}}。',
  openVersion: '前往 V{{no}}',
  missingNotice: '請先為以下步驟選擇人員，再使用此版本。',
  defaultsNotice: '以下步驟的流程預設值已更新，本環境仍使用自己的設定。',
  finishEditing: '請先完成正在修改的人員。',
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
