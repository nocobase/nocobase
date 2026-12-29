---
pkg: "@nocobase/plugin-ai"
title: "Integração de MCP com Funcionários de IA"
description: "Integre serviços MCP aos Funcionários de IA, teste a disponibilidade do serviço MCP e gerencie as permissões de chamada de ferramentas MCP."
keywords: "Habilidades de Funcionário de IA,MCP,Model Context Protocol,tools"
---

# Integração de MCP

Os Funcionários de IA podem se integrar a serviços MCP que seguem o protocolo Model Context Protocol (MCP). Após a integração, o Funcionário de IA pode usar as ferramentas fornecidas pelo serviço MCP para realizar tarefas.


## Configuração do MCP

Acesse o módulo de configuração do MCP. Aqui você pode adicionar novos serviços MCP e gerenciar os serviços MCP já integrados.

![20260323095943](https://static-docs.nocobase.com/20260323095943.png)

## Adicionar um serviço MCP remoto

Na configuração do MCP, clique em **Adicionar**. Informe um nome exclusivo, um título de exibição e uma descrição opcional. Escolha HTTP (Streamable) ou SSE, insira a URL do serviço e adicione os cabeçalhos necessários. A interface e a API aceitam apenas os valores literais `http` e `sse` para `transport`.

Somente a URL e os valores dos cabeçalhos aceitam variáveis. Você pode usar variáveis de ambiente. Se ativar a opção de dependência do usuário atual, também poderá usar variáveis do usuário atual e da solicitação do NocoBase. Mantenha fixos os nomes dos cabeçalhos e o transporte.

![20260323103906](https://static-docs.nocobase.com/20260323103906.png)

### Teste de Disponibilidade

Execute o teste de disponibilidade para verificar a conexão. Se o serviço depender do usuário atual, o teste usará sua conta e a solicitação atual.

![20260323105608](https://static-docs.nocobase.com/20260323105608.png)

## Implantar e migrar serviços Stdio

:::warning Migração necessária

A atualização desativa os serviços Stdio antigos marcados com **Migration required**. Até concluir a migração, apenas **View configuration** e **View tools** ficam disponíveis. A lista é exibida sem conexão com o serviço e inclui somente as ferramentas com permissões salvas. Por isso, pode estar vazia ou incompleta. Você não pode testar, ativar, editar ou excluir o serviço nem alterar as permissões. Os funcionários de IA não podem usar essas ferramentas.

:::

Peça ao administrador da implantação que revise o comando, os argumentos e as variáveis de ambiente e adicione o serviço a `storage/ai/mcp/servers.json`. Se `STORAGE_PATH` estiver definido, use `$STORAGE_PATH/ai/mcp/servers.json`. O arquivo contém um array JSON. Defina a variável de ambiente `CATALOG_PATH` do NocoBase com o caminho do executável, por exemplo `/opt/mcp/catalog`.

```json
[
  {
    "name": "catalog",
    "transport": "stdio",
    "command": "{{ $env.CATALOG_PATH }}"
  }
]
```

Defina um `name` exclusivo por serviço. Na migração, mantenha o `name` original. O campo `command` é obrigatório e `args` e `env` são opcionais. Omita `enabled` e `fromFile`.

Ao testar ou abrir uma conexão, o NocoBase substitui as variáveis `$env` apenas em `command`, em cada item de `args` e nos valores de `env`. As chaves de `env` e o valor de `transport` permanecem inalterados. O Stdio não aceita variáveis do usuário atual nem da solicitação. Se uma variável estiver ausente e não tiver valor padrão, a conexão com o serviço falhará.

Salve o arquivo e reinicie o NocoBase. Atualizar a página ou recriar as conexões não recarrega o arquivo. Verifique se o aviso **Migration required** desapareceu da configuração do MCP. O serviço migrado continua desativado. Ative-o manualmente para ver todas as ferramentas. Os serviços que já eram gerenciados pelo arquivo mantêm o estado de ativação anterior.

Você pode testar, ativar e desativar esses serviços na interface. Para alterar a conexão, edite o arquivo e reinicie o NocoBase. Remover uma entrada do arquivo mantém o serviço salvo. Para interrompê-lo, desative-o primeiro na interface.

## Visualizar Serviço MCP

Clique no botão `Visualizar` na lista de serviços MCP para ver a lista de ferramentas fornecidas pelo serviço MCP.

Na lista de ferramentas do serviço MCP, você também pode configurar as permissões do Funcionário de IA para usar essas ferramentas. Quando a permissão da ferramenta estiver definida como `Ask`, o sistema perguntará se a chamada é permitida antes de executá-la; quando definida como `Allow`, a ferramenta será chamada diretamente quando necessário.

![20260323111106](https://static-docs.nocobase.com/20260323111106.png)

## Usar Serviço MCP

Após habilitar o serviço MCP necessário no módulo de configuração do MCP, durante a conversa com o Funcionário de IA, ele utilizará automaticamente as ferramentas fornecidas pelo serviço MCP para realizar as tarefas.

![20260323110535](https://static-docs.nocobase.com/20260323110535.png)
