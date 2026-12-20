import type { DemoModeResource } from './en-US.js';
const resource: DemoModeResource = {
  scheduler: {
    reset: {
      title: 'デモデータのリセット',
      description: '毎日のリセット時刻を確認し、デモデータを復元します。',
    },
  },
  authorization: {
    title: 'デモデータ',
    read: '表示',
    manage: '生成と消去',
    configuration: 'デモ設定',
    configure: '設定',
  },
  errors: {
    readOnly: 'デモのため変更を保存できません。',
  },
};
export default resource;
