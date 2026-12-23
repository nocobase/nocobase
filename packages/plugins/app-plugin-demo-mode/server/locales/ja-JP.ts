import type { DemoModeResource } from './en-US.js';
const resource: DemoModeResource = {
  scheduler: {
    reset: {
      title: 'デモデータをリセット',
      description:
        '毎日のリセット時刻になっているかを確認し、デモデータを初期状態に戻します。',
    },
  },
  authorization: {
    title: 'デモデータ',
    read: '閲覧',
    manage: '生成と消去',
    configuration: 'デモの設定',
    configure: '設定を変更',
  },
  errors: {
    readOnly: 'デモ環境のため、変更は保存できません。',
  },
};
export default resource;
