import accessZhTW from '../../shared/locales/access.zh-TW.js';
import notificationsZhTW from '../../shared/locales/notifications.zh-TW.js';
// The todo center's and approval management's wording fall back to English until translated (decisions M4.1, M4.2).
import admin from './admin.en-US.js';
import designerView from './designer-view.zh-TW.js';
import flowView from './flow-view.zh-TW.js';
import versionPage from './version-page.zh-TW.js';
import center from './center.en-US.js';
import type { ApprovalFlowsResource } from './en-US.js';
import { taskCenterUiEn } from './task-center-ui.js';
import { mergeMessages } from './merge-messages.js';
import versionDetail from './version-detail.zh-TW.js';

const zhTW: ApprovalFlowsResource = {
  ...taskCenterUiEn,
  ...accessZhTW,
  ...notificationsZhTW,
  delivery: {
    pending: '待首次啟用',
    unpublished: 'V{{no}} 未發佈',
  },
  nav: {
    center: '審批',
    groupApprovals: '審批',
    admin: '審批管理',
    administration: '審批管理',
    adminDescription: '查看審批單並管理審批流程。',
  },
  center: {
    ...center,
    filters: { ...center.filters, searchApprovals: '篩選審批類型…' },
    statusTabs: { ...center.statusTabs, draft: '草稿' },
    list: { ...center.list, retry: '重試' },
    dialog: { ...center.dialog, cancel: '取消' },
    errors: {
      ...center.errors,
      VERSION_FROZEN:
        '此版本已發起過審批單，無法修改。請在應用程式儲存庫中修改後重新交付。',
      rebuildApproval:
        '請將此審批流程還原至程式碼儲存庫並重新建置應用程式，然後再使用此版本。',
      ENV_MISSING: '部分節點缺少處理人，請補充後再使用此版本。',
      VERSION_ACTIVE:
        'Agent 無法修改使用中的版本。請選擇複製、切換版本或停用審批。',
      refreshForm: '重新整理表單',
      fieldsInvalid: '請修正標示的欄位後再試一次。',
    },
    steps: { ...center.steps, branch: '條件分支' },
    copy: {
      markRead: '標為已讀',
      markUnread: '標為未讀',
      round: '第 {{seq}} 輪',
    },
    event: {
      ...center.event,
      transferTo: '轉交給 {{name}}',
      transferFromTo: '把 {{from}} 的任務轉交給 {{to}}',
      moreSeats_one: '這張單據上你還有 {{count}} 條待處理。',
      moreSeats_other: '這張單據上你還有 {{count}} 條待處理。',
      read: '標為已讀',
      unread: '標為未讀',
    },
    form: {
      ...center.form,
      reviewCurrent: '無法核驗原內容，請核對目前的審批。',
      uncertain: '操作可能已成功。請先核對結果，或以原內容重試。',
      check: '核對結果',
      retrySubmit: '重試原提交',
      retrySave: '重試原儲存',
      noReceipt: '尚無結果，請再核對後才發起新申請。',
      restore: '請還原原內容後重試，或核對結果。',
      reviewDraft: '請先核對已存草稿，再儲存修改。',
      confirmed: '審批 #{{id}} 目前為「{{status}}」。後續修改仍保留在本頁。',
      dropped: '審批已更新，以下欄位將不會提交：{{fields}}',
      restoreRow: '還原列',
      rowState: { added: '新增', modified: '已修改', removed: '已移除' },
    },
    picker: {
      ...center.picker,
      namesakeNotice: '另有在用人員也叫 {{name}}，請確認選對了人再繼續。',
      namesakeTag: '有重名',
      typeToSearch: '輸入姓名搜尋',
      selectAll: '全部帶出',
      withUsername: '{{name}}（{{username}}）',
      userId: '使用者 ID {{id}}',
      scopeChanged: '可選範圍已變更，請在提交前檢查上一範圍選取的記錄。',
      removeEarlierSelection: '移除上一範圍的記錄',
      chooseDependency: '請先選取所依賴的欄位值。',
      replaceRecord: '取代所選記錄？',
      replaceHint: '請選擇保留修改，或使用新選記錄的初始值。',
      keepEdits: '保留修改',
      useNewValues: '使用新記錄的初始值',
      recordsFailed: '無法載入記錄。',
    },
  },
  admin: {
    ...admin,
    home: {
      denied: '沒有可查看的內容',
      deniedHint: '請聯絡管理員授予「查看審批流程」或「查看全部審批」權限。',
    },
    designer: {
      ...admin.designer,
      back: '返回審批列表',
      notFound: '此審批不存在',
      failed: '無法載入此審批',
    },
    people: {
      ...admin.people,
      none: '未選擇人員',
    },
    versionPage,
    flowView,
    designerView,
    documents: {
      ...admin.documents,
      denied: '沒有查看審批的權限',
      deniedHint: '查看全部審批需要「查看全部審批」權限。',
    },
    fieldDesigner: {
      ...admin.fieldDesigner,
      chooseFile: '選擇檔案',
      personPicker: '人員選擇器',
      kind: {
        text: '單行文字',
        textarea: '多行文字',
        phone: '手機號碼',
        email: '電子郵件',
        url: '網址',
        integer: '整數',
        decimal: '小數',
        money: '金額',
        percent: '百分比',
        select: '單選',
        multiSelect: '多選',
        boolean: '是／否',
        date: '日期',
        datetime: '日期時間',
        time: '時間',
        user: '人員',
        record: '關聯記錄',
        subtable: '子表',
        file: '檔案',
        json: 'JSON',
      },
    },
    list: {
      ...admin.list,
      open: '查看',
      denied: '沒有查看審批流程的權限',
      deniedHint: '此頁面需要「查看審批流程」權限。',
    },
    events: {
      ...admin.events,
      refKey: '設定業務關聯鍵',
    },
  },
  timeControl: { hour: '小時', minute: '分鐘' },
  actions: { close: '關閉', done: '完成' },
  status: { loading: '載入中' },
};

const resource: ApprovalFlowsResource = {
  ...zhTW,
  admin: mergeMessages(zhTW.admin, versionDetail),
};

export default resource;
