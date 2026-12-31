import type { UserSyncServerResource } from './en-US.js';

const jaJP: UserSyncServerResource = {
  errors: {
    sourceNotFound: 'この同期元は存在しません。',
    nameTaken: '同じ名前の同期元がすでにあります。',
    authenticatorTaken: 'この認証方法は別の同期元で使用されています。',
    sourceChanged:
      '設定が他のユーザーによって変更されました。開き直してやり直してください。',
    writing: '「{{name}}」を書き込み中です。完了後にやり直してください。',
    identityLocked:
      'データが書き込まれているため、接続方法、認証方法、外部 ID の設定は変更できません。',
    secretRequired:
      'サーバーアドレスが変更されました。パスワードを再入力してください。',
    readOnly: 'このアプリケーションでは設定を保存できません。',
    inDeployment:
      'この同期元はデプロイ設定で定義されているため、そこでのみ削除できます。',
    testLimit: '接続テストの回数が多すぎます。1 分後にやり直してください。',
    testUnsupported: 'この種類の同期元は接続テストに対応していません。',
    typeUnknown: 'この種類の同期元のプラグインは有効になっていません。',
    modeUnsupported: 'この種類の同期元はこの接続方法に対応していません。',
    authenticatorRequired: '認証方法を選択してください。',
    authenticatorMissing: 'この認証方法は存在しません。',
    nothingToSync:
      '「ユーザーを同期」または「部署を同期」を有効にしてください。',
    createAccountsRequired:
      '両方の関連付けが無効の場合は、「新規ユーザーのアカウントを作成」を有効にする必要があります。',
    departmentsUnavailable:
      '部署プラグインが有効になっていないため、部署を同期できません。',
    parentMissing: '上位部署は削除されました。別の部署を選択してください。',
    parentOwn: 'この同期元が同期する部署やその配下は上位部署に指定できません。',
    parentRequired: '部署を作成するには上位部署を選択してください。',
    departmentNameInvalid:
      '部署名は 100 文字以内で、「/」を含めずに入力してください。',
    departmentNameTaken:
      '上位部署の下に同じ名前の部署がすでにあります。別の名前を入力してください。',
    departmentToCreateTaken:
      'この同期元のために作成する部署と同じ名前の部署が、上位部署の下にすでにあります。その部署の名前を変更するか、同期元の設定で部署名を変更してから、もう一度同期してください。',
    fieldRequired: '{{label}}を入力してください。',
    fieldInvalid: '{{label}}が正しくありません。',
    fieldUnknown: 'この種類の同期元に設定「{{field}}」はありません。',
    runSuperseded: 'この同期は無効になりました。',
    runSourceChanged: '同期元が変更されたため、この同期は無効になりました。',
    planOutdated:
      'プレビューが別のタブで更新されました。もう一度確認してください。',
    runNotFound: 'この同期は存在しません。',
    sourceUnavailable:
      'この同期元には問題があるため同期できません。設定を確認してください。',
    configBusy: '他の設定を保存中です。やり直してください。',
    choiceInvalid: '選択できなくなった処理方法があります。選び直してください。',
  },
  connection: {
    tooManyUsers:
      '同期元のユーザーが 10,000 人を超えています。複数の同期元に分けてください。',
    tooManyDepartments:
      '同期元の部署が 2,500 件を超えています。複数の同期元に分けてください。',
    CONFIG_INVALID:
      '同期元の設定が不完全か使用できません。設定を確認してください。',
    UNREACHABLE:
      '同期元に接続できません。アドレスとネットワークを確認してください。',
    ACCESS_DENIED: '認証情報が誤っているか、読み取り権限がありません。',
    INCOMPLETE:
      'データをすべて読み取れませんでした。後でやり直すか、同期範囲を絞ってください。',
    INVALID_DATA:
      '同期元から無効なデータが返されました。プラグインの提供元に連絡してください。',
    UNKNOWN: '接続に失敗しました。サービスログを確認してください。',
  },
  review: {
    renamed: '（旧）',
    renamedAgain: '（旧{{number}}）',
  },
};

export default jaJP;
