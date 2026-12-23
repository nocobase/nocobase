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
              'Criar e projetar fluxos de aprovação, escrever seu código, executar testes, importar versões e escolher qual versão usar. O titular, ou um agente que atue em seu nome, pode escrever hooks que são executados dentro da transação de aprovação com privilégios de banco de dados em nível de sistema e podem ler e gravar qualquer tabela, exceto as próprias tabelas de aprovações. Isso equivale a um administrador do sistema: conceda esta permissão apenas a administradores do sistema.',
          },
          configure: {
            title: 'Configurar participantes',
          },
          delete: {
            title: 'Excluir fluxos de aprovação',
            humanOnly: 'Excluir um fluxo de aprovação não pode ser desfeito.',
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
            humanOnly:
              'Encerrar uma solicitação e outras ações de administração afetam o trabalho de outros usuários e só podem ser realizadas por uma pessoa.',
          },
        },
      },
    },
  },
};

export default accessPtBR;
