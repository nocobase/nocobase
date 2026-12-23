import type { LocaleResource } from '@nocobase/i18n';

import type admin from './admin.en-US.js';

const flowView: LocaleResource<(typeof admin)['flowView']> = {
  diagram: {
    label: 'Diagrama do fluxo',
    zoom: 'Zoom',
    zoomIn: 'Aproximar',
    zoomOut: 'Afastar',
    zoomReset: 'Redefinir zoom',
    fit: 'Ajustar',
    applicant: 'Solicitante',
    initiators: 'Quem pode iniciar:',
    ccTo: 'Enviado para',
    approvers: 'Aprovadores',
    handlers: 'Pessoas designadas',
    end: 'Fim',
    emptyBranch: 'Nada a fazer neste ramo',
    priority: 'Prioridade {{n}}',
    fallback: 'Ramo padrão',
    fallbackSummary: 'Nenhuma outra condição atendida',
  },
  nodeTypes: {
    start: 'Início',
    approve: 'Aprovar',
    handle: 'Tratar',
    branch: 'Condição',
    cc: 'Cópia',
  },
  people: {
    allUsers: 'Todos os usuários',
    missing: 'Ninguém ainda',
    roleEmpty: 'O papel não tem membros',
    rolesCount_one: '{{count}} papel',
    rolesCount_many: '{{count}} papéis',
    rolesCount_other: '{{count}} papéis',
    usersCount_one: '{{count}} usuário',
    usersCount_many: '{{count}} usuários',
    usersCount_other: '{{count}} usuários',
    role: 'Papel “{{role}}”',
    specific: 'Escolhidos: {{names}}',
    applicant: 'Solicitante',
    subject: 'quem fez a solicitação',
    andMore_one: '{{names}} e mais {{count}}',
    andMore_many: '{{names}} e mais {{count}}',
    andMore_other: '{{names}} e mais {{count}}',
    separator: ', ',
  },
  modes: {
    any: 'Qualquer um',
    all: 'Todos',
    seq: 'Unânime, em ordem',
  },
  tags: {
    draft: 'Rascunhos permitidos',
    return: 'Pode devolver',
  },
  details: {
    branches: 'Ramos',
    condition: 'Condição',
    steps_one: '{{count}} etapa',
    steps_many: '{{count}} etapas',
    steps_other: '{{count}} etapas',
    noSteps: 'Sem etapas',
  },
  fields: {
    empty: 'Esta versão não tem campos de formulário.',
  },
  notifications: {
    title: 'Notificações',
    description:
      'Quem é avisado do quê e por quais canais, quando a aplicação os tem configurados.',
    event: 'Evento',
    recipients: 'Destinatários',
    channels: 'Canais',
    customized:
      'Esta versão define seus próprios canais em notifications.json ou nas etapas. Eles valem com o Approvals Pro; até lá, são usados os canais abaixo.',
    events: {
      todo: 'Uma tarefa aguarda',
      cc: 'Uma aprovação é enviada em cópia',
      approved: 'Aprovada',
      rejected: 'Rejeitada',
      returned: 'Devolvida',
    },
    eventRecipients: {
      todo: 'As pessoas designadas na etapa',
      cc: 'As pessoas em cópia',
      approved: 'O solicitante',
      rejected: 'O solicitante',
      returned: 'O solicitante',
    },
    channelNames: {
      'in-app': 'Mensagem no aplicativo',
      email: 'E-mail',
      'web-push': 'Notificação web',
    },
  },
};

export default flowView;
