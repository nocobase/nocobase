import type { LocaleResource } from '@nocobase/i18n';

import type admin from './admin.en-US.js';

const environmentPeople: LocaleResource<(typeof admin)['environmentPeople']> = {
  modified: '本环境已修改',
  saving: '保存中…',
  autoSaved: '自动保存',
  unsaved: '有未保存的修改',
  saveFailed: '修改未保存。',
  restore: '恢复默认',
  restored: '“{{step}}”已恢复为默认人员',
  restoreTitle: '恢复“{{step}}”的默认人员？',
  restoreDescription: '本环境设置的人员将被移除，恢复为以下人员：',
  discard: '放弃',
  everyoneLocked: '只有修改流程定义才能允许所有人发起。',
  applicantNote: '提交该审批的人。',
  needPeople: '请至少添加一个条件。',
  defaultsChanged: '流程默认值已更新，本环境仍使用自己的配置。',
  newDefault: '新默认值',
  keep: '保留当前配置',
  kept: '“{{step}}”保留当前人员',
  missingStep: '选择人员后才能使用此版本。',
  unavailableStep: '此处选择的角色、部门或其他内容已不存在，请重新选择人员。',
  copy: '复制为新版本',
  copied: '已复制为 V{{no}}，尚未启用',
  frozenNotice:
    '此版本已被使用，流程和人员都不能再修改。新版本中只能调整人员，启用后对新发起的审批生效。',
  activeNotice:
    '此版本正在使用，直接修改需要发布权限。新版本中只能调整人员，由有发布权限的人启用后对新发起的审批生效。',
  frozenDraftNotice:
    '此版本已被使用，流程和人员都不能再修改。已有草稿 V{{no}}，可继续配置人员。',
  frozenImportedNotice:
    '此版本已被使用，流程和人员都不能再修改。已有待启用的导入版本 V{{no}}，可在其中配置人员。',
  frozenDraftsNotice:
    '此版本已被使用，流程和人员都不能再修改。当前已有 {{total}} 个未发布草稿，最新为 V{{no}}。',
  activeDraftNotice:
    '此版本正在使用，直接修改需要发布权限。已有草稿 V{{no}}，可继续配置人员。',
  activeImportedNotice:
    '此版本正在使用，直接修改需要发布权限。已有待启用的导入版本 V{{no}}，可在其中配置人员。',
  activeDraftsNotice:
    '此版本正在使用，直接修改需要发布权限。当前已有 {{total}} 个未发布草稿，最新为 V{{no}}。',
  openVersion: '前往 V{{no}}',
  missingNotice: '请先为以下步骤选择人员，再使用此版本。',
  defaultsNotice: '以下步骤的流程默认值已更新，本环境仍使用自己的配置。',
  finishEditing: '请先完成正在修改的人员。',
  group_subject: '与申请人相关',
  group_fixed: '指定人员',
  group_variables: '来自表单',
  previewFor: '预览的申请人',
  on: '开启',
  off: '关闭',
  replace: '批量替换人员',
  replaceTitle: '替换人员',
  replaceDescription:
    '在此版本所有指定了该人员的步骤中，将其替换为另一人。角色、部门等其他条件保持不变。',
  replaceFrom: '将',
  replaceTo: '替换为',
  replaceSteps: '{{name}}出现在：{{steps}}',
  replaceAction: '替换',
  replaced: '已将{{from}}替换为{{to}}',
  useTitle: '使用 V{{no}}？',
  useDescription:
    '新发起的审批将使用 V{{no}}，进行中的审批仍使用原版本及其人员。',
  samePeople: '仅人员调整，流程与 V{{no}} 相同',
};

export default environmentPeople;
