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
    section: 'IA',
    businessSection: 'IA',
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
              'Alterar agentes e habilidades (agentes que a pessoa possui e habilidades que ela criou)',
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
              'Conectar clientes de IA externos ao aplicativo pelo acesso MCP, dentro das permissões do usuário.',
            all: 'Usar MCP',
          },
        },
      },
    },
    settings: {
      agents: {
        agents: 'Agentes',
        runners: 'Ambientes de execução',
        prices: 'Uso',
        services: 'Serviços de modelos',
        skills: 'Habilidades',
        mcp: 'Acesso MCP',
      },
    },
    mcpSettings: {
      read: 'Ver configurações',
      manage: 'Gerenciar configurações',
    },
    actions: { read: 'Visualizar', manage: 'Gerenciar' },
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
          'Ver agentes, habilidades e execuções, alterar agentes e habilidades e cancelar ou repetir execuções.',
      },
      runners: {
        title: 'Ambientes de execução',
        description:
          'Veja ambientes de execução e tokens de registro; gerenciar ambientes de execução.',
      },
      prices: {
        title: 'Uso',
        description:
          'Ver o uso de todas as execuções e consultar ou alterar os preços dos modelos usados para estimar os custos.',
      },
      services: {
        title: 'Serviços de modelos',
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
