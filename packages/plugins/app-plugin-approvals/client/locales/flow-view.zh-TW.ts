import type { LocaleResource } from '@nocobase/i18n';

import type admin from './admin.en-US.js';

const flowView: LocaleResource<(typeof admin)['flowView']> = {
  diagram: {
    label: '流程圖',
    zoom: '縮放',
    zoomIn: '放大',
    zoomOut: '縮小',
    zoomReset: '重設縮放',
    fit: '符合畫布',
    applicant: '申請人',
    initiators: '可發起人：',
    ccTo: '副本給',
    approvers: '簽核人',
    handlers: '辦理人',
    end: '結束',
    emptyBranch: '此分支無需處理',
    priority: '優先順序 {{n}}',
    fallback: '預設分支',
    fallbackSummary: '其他條件都不符合時',
  },
  nodeTypes: {
    start: '發起',
    approve: '簽核',
    handle: '辦理',
    branch: '條件',
    cc: '副本',
  },
  people: {
    allUsers: '所有使用者',
    missing: '尚未指定',
    roleEmpty: '此角色下沒有成員',
    rolesCount_one: '{{count}} 個角色',
    rolesCount_other: '{{count}} 個角色',
    usersCount_one: '{{count}} 位使用者',
    usersCount_other: '{{count}} 位使用者',
    role: '角色「{{role}}」',
    specific: '指定：{{names}}',
    applicant: '申請人',
    subject: '發起人',
    andMore_one: '{{names}}及另外 {{count}} 人',
    andMore_other: '{{names}}及另外 {{count}} 人',
    separator: '、',
  },
  modes: {
    any: '任一人',
    all: '所有人',
    seq: '依序全員核准',
  },
  tags: {
    draft: '可存草稿',
    return: '可退回',
  },
  details: {
    branches: '分支',
    condition: '條件',
    steps_one: '{{count}} 個關卡',
    steps_other: '{{count}} 個關卡',
    noSteps: '無關卡',
  },
  fields: {
    empty: '此版本沒有表單欄位。',
  },
  notifications: {
    title: '通知',
    description: '在什麼情況下通知誰，以及應用程式已設定時透過哪些管道傳送。',
    event: '事件',
    recipients: '收件者',
    channels: '管道',
    customized:
      '此版本在 notifications.json 或關卡上設定了自己的管道，安裝簽核專業版後生效；在此之前使用下列管道。',
    events: {
      todo: '有待處理的任務',
      cc: '收到副本',
      approved: '已核准',
      rejected: '已駁回',
      returned: '已退回',
    },
    eventRecipients: {
      todo: '此關卡的處理人',
      cc: '副本收件者',
      approved: '申請人',
      rejected: '申請人',
      returned: '申請人',
    },
    channelNames: {
      'in-app': '站內通知',
      email: '電子郵件',
      'web-push': '瀏覽器推播',
    },
  },
};

export default flowView;
