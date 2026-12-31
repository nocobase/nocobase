import type { PasskeyLocaleResource } from './en-US.js';

const jaJP: PasskeyLocaleResource = {
  title: 'パスキー',
  signIn: 'パスキーでサインイン',
  description:
    '指紋、顔、セキュリティキーでサインインします。パスキーは各自が「{{link}}」で追加します。',
  errors: {
    cancelled:
      'パスキーの操作がキャンセルされたか、時間切れになりました。もう一度お試しください。',
    notSupported:
      'このブラウザーではパスキーを使えません。新しいブラウザーで HTTPS から開いてください。',
    address:
      'このアドレスではパスキーを使えません。パスキーのドメインとアプリケーションの公開 URL の確認を管理者に依頼してください。',
    alreadyAdded:
      'このデバイスには、このアカウントのパスキーがすでにあります。',
    notFound:
      'このパスキーは登録されていません。別の方法でサインインしてから、追加し直してください。',
    verification: 'パスキーを確認できませんでした。もう一度お試しください。',
  },
  panel: {
    title: 'パスキー',
    intro:
      'パスワードの代わりに、指紋、顔、セキュリティキーでサインインできます。',
    empty: 'パスキーはまだありません。',
    add: 'パスキーを追加',
    addTitle: 'パスキーを追加',
    addDescription:
      'どこのパスキーか分かる名前を入力し、ブラウザーの案内に従ってください。',
    name: '名前',
    placeholder: '仕事用ノートPC',
    added: 'パスキーを追加しました',
    rename: '名前を変更',
    renameTitle: 'パスキーの名前を変更',
    save: '保存',
    renamed: 'パスキーの名前を変更しました',
    delete: '削除',
    deleteTitle: '{{name}} を削除しますか？',
    deleteDescription:
      'このパスキーではサインインできなくなります。デバイスやパスワードマネージャーに残っている場合は、そちらからも削除してください。',
    deleted: 'パスキーを削除しました',
    unnamed: '名前のないパスキー',
    actions: '{{name}} の操作',
    single: 'このデバイスのみ',
    multi: 'デバイス間で同期可能',
    backedUp: 'バックアップ済み',
    notBackedUp: '未バックアップ',
    addedAt: '{{date}} に追加',
    cancel: 'キャンセル',
    loadFailed: 'パスキーを読み込めませんでした。',
    retry: '再試行',
  },
};

export default jaJP;
