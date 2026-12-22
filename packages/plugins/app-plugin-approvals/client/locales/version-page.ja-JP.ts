import type { LocaleResource } from '@nocobase/i18n';

import type admin from './admin.en-US.js';

const versionPage: LocaleResource<(typeof admin)['versionPage']> = {
  tabs: {
    flow: 'フロー',
  },
  enable: '有効にする',
  flowSwitch: '承認フローを有効にする',
  invalidVersion: 'バージョン「{{version}}」は存在しません',
  versionFailed: 'このバージョンを読み込めませんでした',
  noVersion: 'この承認フローにはまだバージョンがありません',
  noVersionHint:
    'リポジトリから定義をインポートして、最初のバージョンを作成してください。',
  versions: {
    activate: 'このバージョンを使用',
    activated: 'V{{no}} を現在のバージョンにしました',
    history: 'バージョン履歴',
    viewing: '表示中',
    view: '表示',
    actionsOf: 'V{{no}} の操作',
    remove: 'バージョンを削除',
    deleteCurrent: '削除するには、先に別のバージョンを有効にしてください。',
  },
};

export default versionPage;
