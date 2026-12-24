import accessKoKR from '../../shared/locales/access.ko-KR.js';
import notificationsKoKR from '../../shared/locales/notifications.ko-KR.js';
import taskCenterUiKoKR from '../extensions/nocobase-task-center-ui/locales/ko-KR.js';
import adminKoKR from './admin.ko-KR.js';
import centerKoKR from './center.ko-KR.js';
import type { ApprovalFlowsResource } from './en-US.js';
import { todoCenterUi } from './task-center-ui.js';

const koKR: ApprovalFlowsResource = {
  ...todoCenterUi(taskCenterUiKoKR, {
    label: '처리할 문서 분류',
    search: '결재 양식 검색',
    noMatches: '일치하는 결재 양식이 없습니다',
    subjects: '{{name}}의 결재 양식',
    summary: '{{page}}/{{pages}}페이지, 총 {{total}}건',
  }),
  ...accessKoKR,
  ...notificationsKoKR,
  delivery: {
    pending: '활성화 이력 없음',
    unpublished: 'V{{no}} 게시 안 됨',
  },
  fileUsage: '결재 첨부 파일',
  nav: {
    center: '결재',
    groupApprovals: '결재',
    admin: '결재',
    administration: '결재 관리',
    adminDescription: '제출된 결재 문서를 확인하고 결재 프로세스를 관리합니다.',
  },
  center: centerKoKR,
  admin: adminKoKR,
  timeControl: {
    hour: '시',
    minute: '분',
  },
  actions: {
    close: '닫기',
    done: '완료',
  },
  status: {
    loading: '불러오는 중',
  },
};

export default koKR;
