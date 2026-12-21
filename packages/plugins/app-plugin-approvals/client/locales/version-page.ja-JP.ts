import type admin from './admin.en-US.js';

const versionPage: (typeof admin)['versionPage'] = {
  tabs: {
    flow: 'フロー',
  },
  enable: '有効化',
  flowSwitch: '承認フローを有効化',
  invalidVersion: 'バージョン「{{version}}」は存在しません',
  versionFailed: 'このバージョンを読み込めませんでした',
  noVersion: 'この承認にはまだバージョンがありません',
  noVersionHint:
    'リポジトリから定義をインポートして最初のバージョンを作成してください。',
  versions: {
    activate: 'このバージョンを使用',
    activated: 'V{{no}} が現行バージョンになりました',
    history: 'バージョン履歴',
    viewing: '表示中',
    view: '表示',
    actionsOf: 'V{{no}} の操作',
    remove: 'バージョンを削除',
    deleteCurrent: '削除する前に別のバージョンを有効にしてください。',
  },
};

export default versionPage;
