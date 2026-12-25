import accessPtBR from '../../shared/locales/access.pt-BR.js';
import notificationsPtBR from '../../shared/locales/notifications.pt-BR.js';
import taskCenterUiPtBR from '../extensions/nocobase-task-center-ui/locales/pt-BR.js';
import adminPtBR from './admin.pt-BR.js';
import centerPtBR from './center.pt-BR.js';
import type { ApprovalFlowsResource } from './en-US.js';
import { todoCenterUi } from './task-center-ui.js';

const ptBR: ApprovalFlowsResource = {
  ...todoCenterUi(taskCenterUiPtBR, {
    label: 'Origem das tarefas',
    search: 'Pesquisar aprovações',
    noMatches: 'Nenhuma aprovação encontrada',
    subjects: 'Aprovações de {{name}}',
    summary: 'Página {{page}} de {{pages}}, aprovações: {{total}}',
  }),
  ...accessPtBR,
  ...notificationsPtBR,
  delivery: {
    pending: 'Aguardando primeira ativação',
    unpublished: 'V{{no}} não publicada',
  },
  fileUsage: 'Anexos de aprovações',
  nav: {
    center: 'Aprovações',
    groupApprovals: 'Aprovações',
    admin: 'Aprovações',
    administration: 'Administração de aprovações',
    adminDescription:
      'Revise as solicitações enviadas e gerencie os fluxos de aprovação.',
  },
  center: centerPtBR,
  admin: adminPtBR,
  timeControl: {
    hour: 'Hora',
    minute: 'Minuto',
  },
  actions: {
    close: 'Fechar',
    done: 'Concluir',
  },
  status: {
    loading: 'Carregando',
  },
};

export default ptBR;
