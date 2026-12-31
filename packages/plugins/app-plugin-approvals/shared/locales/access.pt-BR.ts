import type { LocaleResource } from '@nocobase/i18n';

import type accessEnUS from './access.en-US.js';

const accessPtBR: LocaleResource<typeof accessEnUS> = {
  access: {
    retainedAction:
      'Só tem efeito com o Approvals Pro. É mantida para que os papéis que a receberam enquanto o Approvals Pro estava instalado continuem carregando; desative-a se não for reinstalar o Approvals Pro.',
    businesses: {
      flows: {
        title: 'Fluxos de aprovação',
        description:
          'Definições dos fluxos de aprovação, seus rascunhos, versões e configurações.',
        actions: {
          view: {
            title: 'Ver fluxos de aprovação',
          },
          manage: {
            title: 'Gerenciar fluxos de aprovação',
            description:
              'Criar e projetar fluxos, executar testes e importar versões candidatas sem código.',
          },
          code: {
            title: 'Editar código de aprovação',
            description:
              'Escrever ou importar páginas personalizadas e hooks com acesso ao banco de dados em nível de sistema.',
          },
          publish: {
            title: 'Publicar fluxos de aprovação',
            description:
              'Alternar versões, ativar ou desativar fluxos e permitir a edição direta da versão ativa.',
          },
          configure: {
            title: 'Configurar participantes',
          },
          delete: {
            title: 'Excluir fluxos de aprovação',
          },
        },
      },
      documents: {
        title: 'Solicitações de aprovação',
        description:
          'Todas as solicitações enviadas em todos os fluxos e as ações de administração sobre elas.',
        actions: {
          view: {
            title: 'Ver todas as solicitações',
          },
          manage: {
            title: 'Gerenciar solicitações',
          },
          // Approvals Pro's action, kept registered without it (`RETAINED_PRO_ACTIONS`).
          handover: { title: 'Transferir tarefas de aprovação' },
        },
      },
    },
  },
};

export default accessPtBR;
