import auditLabels from '../../locales/ja-JP.js';
import type { LocaleResource } from '@nocobase/i18n';

import enUS from './en-US.js';
import { untranslated } from './untranslated.js';

// Apart from where the key rules come from and how they are saved, the API keys pages are not translated into this
// language yet and show in English.
const resource: LocaleResource<typeof enUS> = {
  ...untranslated(enUS, 'ja-JP', {
    rules: {
      restored: 'ルールを元に戻しました',
      allowed: '許可',
      notAllowed: '許可しない',
      sourceLabel: '設定元：',
      source: {
        default: '既定値',
        config: 'config.yml',
        environment: '環境変数',
        store: 'この画面で保存',
        code: 'アプリケーションコード',
      },
      reason: {
        environment: 'このルールを変更するには {{name}} を変更してください。',
        locked: 'デプロイでロックされています（config.locked）。',
        notWritable:
          'デプロイで設定されています。config.yml で変更してください。',
      },
      restoreConfig: 'config.yml の値に戻す（{{value}}）',
      restoreDefault: '既定値に戻す（{{value}}）',
      storeDisabled:
        'このアプリケーションは実行中に設定を保存しません（config.store.type: none）。config.yml または API_KEYS_* 環境変数でルールを変更し、再起動してください。',
      shadowed: '保存しましたが、環境変数の値が引き続き使われます：{{names}}。',
      errors: {
        conflict:
          '他のユーザーが先に設定を変更しました。最新のルールを読み込みました。確認してからもう一度保存してください。',
        conflictPending:
          '他のユーザーが先に設定を変更しましたが、このサーバーはまだその変更を読み込んでいません。変更内容は保持されています。しばらくしてからもう一度保存してください。',
        readOnly: 'このアプリケーションは実行中にルールを保存できません。',
        locked: '変更したルールはデプロイでロックされています。',
        invalid:
          '範囲外のルールがあります。値を確認してもう一度保存してください。',
        forbidden: 'ルールを変更する権限がありません。',
        failed: 'ルールを保存できませんでした。',
      },
      leave: {
        title: '保存していない変更を破棄しますか？',
        description: 'キーのルールへの変更は保存されていません。',
        keep: '編集を続ける',
        discard: '変更を破棄',
      },
    },
  }),
  ...auditLabels,
};

export default resource;
