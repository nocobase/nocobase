import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const ptBR: LocaleResource<typeof enUS> = {
  scheduler: {
    skills: {
      title: 'Limpar arquivos de habilidades',
      description:
        'Excluir arquivos sem referências após o período de carência.',
    },
    runs: {
      title: 'Limpar dados de execução',
      description:
        'Excluir dados de processamento expirados de execuções de agentes concluídas.',
    },
    archived: {
      title: 'Excluir conversas arquivadas',
      description: 'Excluir conversas arquivadas após o prazo de retenção.',
    },
  },
  access: {
    section: 'Equipe de agentes',
    businessSection: 'Equipe de agentes',
    businesses: {
      agents: {
        title: 'Agentes e habilidades',
        description: 'Os agentes da equipe e as habilidades que utilizam.',
        actions: {
          edit: {
            title: 'Agents de mudança e competências',
            description:
              'Altere as configurações, habilidades e variáveis de um Agent, arquive, restaure e exclua, e edite habilidades. Um Agent não recebe nenhuma capacidade além da do próprio editor',
            related:
              'Agents de mudança e habilidades (Agents que eles possuem e habilidades que eles criaram)',
            relatedLabel: 'Agentes que possuo e habilidades que criei',
            relatedHint:
              'Agentes dos quais sou proprietário e habilidades que criei',
            all: 'Agents de mudança e habilidades (todos)',
          },
        },
      },
      cli: {
        title: 'CLI da aplicação',
        description:
          'Instalar e usar a CLI da aplicação em agentes de programação externos.',
        actions: {
          use: {
            title: 'Usar em agentes externos',
            description:
              'Baixar a CLI da aplicação e entrar a partir de agentes de programação externos.',
            all: 'Usar a CLI da aplicação',
          },
        },
      },
      mcpClient: {
        title: 'Clientes MCP',
        description: 'Conecte clientes de IA externos com uma chave de API.',
        actions: {
          use: {
            title: 'Usar MCP',
            description:
              'Conectar clientes de IA externos ao aplicativo pelo servidor MCP, limitado ao que quem chama pode fazer.',
            all: 'Usar MCP',
          },
        },
      },
    },
    settings: {
      agents: {
        agents: 'Agentes',
        runners: 'Ambientes de execução',
        prices: 'Preços dos modelos',
        services: 'Serviços modelo',
        skills: 'Habilidades',
        mcp: 'Servidor MCP',
      },
    },
    mcpSettings: {
      read: 'Ver configurações',
      manage: 'Gerenciar configurações',
    },
    actions: {
      read: 'Visualizar',
      manage: 'Gerenciar',
    },
    humanOnly: {
      servicesManage:
        'Gerenciar serviços de modelos grava chaves de provedores; só uma pessoa pode fazer isso.',
      cliUse:
        'A instalação da CLI da aplicação requer uma pessoa autenticada; chaves de API não podem emitir tokens de download.',
      mcpManage:
        'Alterar o que o servidor MCP expõe exige uma pessoa conectada; chaves de API não podem fazer isso.',
    },
    keyScopes: {
      agents: {
        title: 'Agentes',
        description:
          'Veja Agents, habilidades e corridas; altere Agents e habilidades, cancele e tente novamente.',
      },
      runners: {
        title: 'Ambientes de execução',
        description:
          'Veja ambientes de execução e tokens de registro; gerenciar ambientes de execução.',
      },
      prices: {
        title: 'Preços dos modelos',
        description:
          'Veja os preços do modelo a partir dos quais os custos são estimados; mude-os.',
      },
      services: {
        title: 'Serviços modelo',
        description:
          'Veja os serviços de modelo e os modelos que eles oferecem, nunca suas chaves.',
      },
    },
  },
  runnerConversation: {
    title: 'Conversa: {{title}}',
    other: 'Conversa de outra pessoa',
    untitled: 'Nova conversa',
  },
};

export default ptBR;
