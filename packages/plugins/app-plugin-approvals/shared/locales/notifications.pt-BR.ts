import type notificationsEnUS from './notifications.en-US.js';

const notificationsPtBR: typeof notificationsEnUS = {
  noticeKinds: {
    contributor: 'Aprovações',
    category: 'Aprovações',
    todo: {
      name: 'Tarefas de aprovação',
      trigger:
        'Uma solicitação de aprovação espera por você, alguém lembra você ou uma tarefa precisa de um responsável.',
    },
    cc: {
      name: 'Cópias de aprovação',
      trigger: 'Uma solicitação de aprovação é copiada para você.',
    },
    result: {
      name: 'Resultados de aprovação',
      trigger: 'Sua solicitação é aprovada, rejeitada, devolvida ou encerrada.',
    },
    recipients:
      'Os responsáveis, as pessoas em cópia ou o solicitante; os administradores para uma tarefa sem responsável.',
    businessRule:
      'Cada tarefa ou resultado é notificado uma única vez pelos canais escolhidos pelo administrador de aprovações.',
    languagePolicy: 'Enviado no idioma preferido de cada destinatário.',
    variables: {
      title: 'O que aconteceu',
      body: 'Texto da notificação',
    },
  },
  audit: {
    operations: {
      retryExternalSync:
        'Tentar novamente uma sincronização externa de aprovação',
      executeAction: 'Executar ação de aprovação personalizada',
      terminate: 'Encerrar uma solicitação de aprovação',
      handover: 'Transferir tarefas de aprovação',
      publish: 'Publicar um fluxo de aprovação',
      createVersion: 'Criar versão de aprovação',
      editVersion: 'Editar versão de aprovação',
      deleteVersion: 'Excluir versão de aprovação',
      activate: 'Ativar uma versão de aprovação',
      rollback: 'Reverter um fluxo de aprovação',
      deleteFlow: 'Excluir um fluxo de aprovação',
      settings: 'Alterar as configurações de um fluxo de aprovação',
      versionEnv: 'Definir as pessoas de uma versão de aprovação',
      importPackages: 'Importar pacotes de aprovação',
    },
  },
};

export default notificationsPtBR;
