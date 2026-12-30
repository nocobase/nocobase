import type { LocaleResource } from '@nocobase/i18n';

import type admin from './admin.en-US.js';

const environmentPeople: LocaleResource<(typeof admin)['environmentPeople']> = {
  modified: 'この環境で変更済み',
  edit: '担当者を変更',
  save: '保存',
  restore: '既定に戻す',
  restored: '「{{step}}」を既定の担当者に戻しました',
  restoreTitle: '「{{step}}」の担当者を既定に戻しますか？',
  restoreDescription:
    'この環境で設定した担当者は削除され、次の担当者に戻ります：',
  saved: '「{{step}}」の担当者を保存しました',
  discardTitle: '変更を破棄しますか？',
  keepEditing: '編集を続ける',
  discard: '破棄',
  liveHint:
    'このバージョンは使用中です。保存すると、新しい申請にすぐ反映されます。',
  everyoneLocked:
    '全員が申請できるようにするには、フロー定義の変更が必要です。',
  applicantReplaced:
    'このステップは既定で申請者が処理します。ここで選んだ担当者が申請者の代わりになります。',
  applicantNote: 'この申請を提出した人。',
  needPeople: '条件を 1 つ以上追加してください。',
  incomplete: '未入力の条件を完成させるか、削除してください。',
  defaultsChanged:
    'フローの既定の担当者が更新されました。この環境では独自の設定を引き続き使用しています。',
  newDefault: '新しい既定',
  keep: '現在の設定を維持',
  kept: '「{{step}}」は現在の担当者を維持します',
  missingStep: '担当者を選ぶと、このバージョンを使用できます。',
  unavailableStep:
    'ここで選んだロールや部門などが存在しません。担当者を選び直してください。',
  adjust: '担当者を調整',
  adjusted:
    'V{{no}} を作成しました。担当者を変更してから使用を開始してください。',
  frozenNotice:
    'このバージョンは使用済みのため変更できません。同じフローの新しいバージョンで担当者を調整できます。進行中の申請は元のバージョンの担当者のままです。',
  frozenStep:
    'このバージョンは使用済みです。新しいバージョンで担当者を調整してください。',
  activeNotice:
    'このバージョンは使用中で、直接変更するには公開権限が必要です。新しいバージョンで担当者を調整し、公開権限を持つ人に使用開始を依頼してください。',
  activeStep:
    'このバージョンは使用中です。新しいバージョンで担当者を調整してください。',
  missingNotice:
    'このバージョンを使用する前に、次のステップの担当者を選んでください。',
  defaultsNotice:
    '次のステップの既定の担当者が更新されました。この環境では独自の設定を引き続き使用しています。',
  finishEditing: '先に担当者の変更を保存するかキャンセルしてください。',
  group_subject: '申請者との関係',
  group_fixed: '特定の担当者',
  group_variables: 'フォームから',
  previewFor: 'プレビューする申請者',
  on: 'オン',
  off: 'オフ',
  replace: '担当者を一括置換',
  replaceTitle: '担当者を置換',
  replaceDescription:
    'このバージョンで該当者を指定しているすべてのステップで、別の人に置き換えます。ロールや部門などの条件は変わりません。',
  replaceFrom: '置換前',
  replaceTo: '置換後',
  replaceSteps: '{{name}} が指定されているステップ：{{steps}}',
  replaceAction: '置換',
  replaced: '{{from}} を {{to}} に置き換えました',
  useTitle: 'V{{no}} を使用しますか？',
  useDescription:
    '新しい申請には V{{no}} が使用されます。進行中の申請は元のバージョンと担当者のままです。',
  samePeople: '担当者のみ変更、フローは V{{no}} と同じ',
};

export default environmentPeople;
