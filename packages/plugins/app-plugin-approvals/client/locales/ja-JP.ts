import accessJaJP from '../../shared/locales/access.ja-JP.js';
import notificationsJaJP from '../../shared/locales/notifications.ja-JP.js';
// The todo center's and approval management's wording fall back to English until translated (decisions M4.1, M4.2).
import admin from './admin.en-US.js';
import designerView from './designer-view.ja-JP.js';
import flowView from './flow-view.ja-JP.js';
import versionPage from './version-page.ja-JP.js';
import center from './center.en-US.js';
import type { ApprovalFlowsResource } from './en-US.js';
import { taskCenterUiEn } from './task-center-ui.js';
import { mergeMessages } from './merge-messages.js';
import versionDetail from './version-detail.ja-JP.js';

const jaJP: ApprovalFlowsResource = {
  ...taskCenterUiEn,
  ...accessJaJP,
  ...notificationsJaJP,
  delivery: {
    pending: '初回有効化待ち',
    unpublished: 'V{{no}} 未公開',
  },
  nav: {
    center: '承認',
    groupApprovals: '承認',
    admin: '承認管理',
    administration: '承認管理',
    adminDescription: '申請内容を確認し、承認フローを管理します。',
  },
  center: {
    ...center,
    filters: { ...center.filters, searchApprovals: '承認を絞り込む' },
    statusTabs: { ...center.statusTabs, draft: '下書き' },
    list: { ...center.list, retry: '再試行' },
    dialog: { ...center.dialog, cancel: 'キャンセル' },
    errors: {
      ...center.errors,
      VERSION_FROZEN:
        'このバージョンは申請に使用されているため変更できません。アプリケーションのリポジトリで承認を変更し、再度デリバリーしてください。',
      rebuildApproval:
        'この承認フローをリポジトリに戻してアプリケーションを再ビルドしてから、このバージョンを使用してください。',
      ENV_MISSING:
        '必要な担当者が設定されていません。担当者を設定してからこのバージョンを使用してください。',
      VERSION_ACTIVE:
        'Agent は使用中のバージョンを編集できません。コピー、切り替え、承認の無効化から選んでください。',
      refreshForm: 'フォームを更新',
      fieldsInvalid:
        '強調表示された項目を修正してから、もう一度お試しください。',
    },
    steps: { ...center.steps, branch: '条件分岐' },
    copy: {
      markRead: '既読にする',
      markUnread: '未読にする',
      round: '申請 {{seq}} 回目',
    },
    event: {
      ...center.event,
      transferTo: '{{name}} に転送',
      transferFromTo: '{{from}} のタスクを {{to}} に転送',
      moreSeats_one: 'この承認にはあと {{count}} 件の処理待ちがあります。',
      moreSeats_other: 'この承認にはあと {{count}} 件の処理待ちがあります。',

      read: '既読にしました',
      unread: '未読にしました',
    },
    form: {
      ...center.form,
      reviewCurrent: '元の内容を検証できません。現在の申請を確認してください。',
      uncertain:
        '処理は完了している可能性があります。結果を確認するか、元の内容で再試行してください。',
      check: '結果を確認',
      retrySubmit: '元の申請を再試行',
      retrySave: '元の保存を再試行',
      noReceipt: '結果はまだありません。新しい申請の前に再確認してください。',
      restore: '元の内容に戻して再試行するか、結果を確認してください。',
      reviewDraft: '変更を保存する前に保存済みの下書きを確認してください。',
      confirmed:
        '申請 #{{id}} は「{{status}}」です。その後の編集内容はこのページに残っています。',
      dropped:
        '承認フローが更新されたため、次の項目は送信されません。{{fields}}',
      restoreRow: '行を復元',
      rowState: { added: '追加', modified: '変更', removed: '除外' },
    },
    picker: {
      ...center.picker,
      namesakeNotice:
        '{{name}} という名前の有効なユーザーがほかにもいます。正しい人を選んだか確認してから続けてください。',
      namesakeTag: '同名あり',
      typeToSearch: '名前を入力して検索',
      withUsername: '{{name}}（{{username}}）',
      userId: 'ユーザー ID {{id}}',
      selectAll: 'すべて取り込む',
      scopeChanged:
        '選択範囲が変わりました。送信前に、前の範囲で選んだレコードを確認してください。',
      removeEarlierSelection: '前の範囲の選択を削除',
      chooseDependency: '先に参照元の値を選択してください。',
      replaceRecord: '選択したレコードを入れ替えますか？',
      replaceHint:
        '編集内容を保持するか、新しいレコードの値を使うか選択してください。',
      keepEdits: '編集内容を保持',
      useNewValues: '新しいレコードの値を使う',
      recordsFailed: 'レコードを読み込めませんでした。',
    },
  },
  admin: {
    ...admin,
    home: {
      denied: '表示できる内容がありません',
      deniedHint:
        '「承認フローを表示」または「すべての申請を表示」の権限を管理者に依頼してください。',
    },
    designer: {
      ...admin.designer,
      back: '承認一覧に戻る',
      notFound: 'この承認は存在しません',
      failed: '承認を読み込めませんでした',
    },
    people: {
      ...admin.people,
      none: '誰も選択されていません',
    },
    versionPage,
    flowView,
    designerView,
    documents: {
      ...admin.documents,
      denied: '申請を表示する権限がありません',
      deniedHint:
        'すべての申請を見るには「すべての申請を表示」権限が必要です。',
    },
    fieldDesigner: {
      ...admin.fieldDesigner,
      chooseFile: 'ファイルを選択',
      personPicker: 'ユーザー選択',
      kind: {
        text: '1行テキスト',
        textarea: '複数行テキスト',
        phone: '電話番号',
        email: 'メール',
        url: 'URL',
        integer: '整数',
        decimal: '小数',
        money: '金額',
        percent: 'パーセント',
        select: '単一選択',
        multiSelect: '複数選択',
        boolean: 'はい／いいえ',
        date: '日付',
        datetime: '日時',
        time: '時刻',
        user: 'ユーザー',
        record: '関連レコード',
        subtable: '明細',
        file: 'ファイル',
        json: 'JSON',
      },
    },
    list: {
      ...admin.list,
      open: '開く',
      denied: '承認フローを表示する権限がありません',
      deniedHint: 'このページを開くには「承認フローを表示」権限が必要です。',
    },
    events: {
      ...admin.events,
      refKey: '参照キーを設定',
    },
  },
  timeControl: { hour: '時', minute: '分' },
  actions: { close: '閉じる', done: '完了' },
  status: { loading: '読み込み中' },
};

const resource: ApprovalFlowsResource = {
  ...jaJP,
  admin: mergeMessages(jaJP.admin, versionDetail),
};

export default resource;
