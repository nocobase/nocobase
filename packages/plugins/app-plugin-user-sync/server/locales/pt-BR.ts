import type { UserSyncServerResource } from './en-US.js';

const ptBR: UserSyncServerResource = {
  permission: {
    title: 'Sincronização de usuários',
    manage: 'Gerenciar a sincronização de usuários',
    manageDescription:
      'Pode criar e vincular contas e alterar todos os departamentos.',
  },
  errors: {
    sourceNotFound: 'Esta origem de sincronização não existe mais.',
    nameTaken: 'Já existe outra origem com este nome.',
    authenticatorTaken: 'Outra origem já usa este método de acesso.',
    sourceChanged:
      'As configurações foram alteradas por outra pessoa. Abra-as novamente e tente de novo.',
    writing: '"{{name}}" está sendo gravada. Tente novamente quando terminar.',
    identityLocked:
      'Já foram gravados dados, por isso o modo de conexão, o método de acesso e as configurações de ID externo não podem ser alterados.',
    secretRequired: 'O endereço do servidor mudou. Digite a senha novamente.',
    readOnly: 'Este aplicativo não pode salvar configurações.',
    inDeployment:
      'Esta origem é definida na implantação e só pode ser removida lá.',
    testLimit: 'Muitos testes de conexão. Tente novamente em um minuto.',
    testUnsupported: 'Este tipo de origem não permite testar a conexão.',
    typeUnknown: 'O plugin deste tipo de origem não está habilitado.',
    modeUnsupported:
      'Este tipo de origem não oferece suporte a este modo de conexão.',
    authenticatorRequired: 'Escolha um método de acesso.',
    authenticatorMissing: 'Este método de acesso não existe mais.',
    nothingToSync:
      'Ative "Sincronizar usuários" ou "Sincronizar departamentos".',
    createAccountsRequired:
      '"Criar contas para novos usuários" deve estar ativado enquanto as duas formas de vínculo estiverem desativadas.',
    departmentsUnavailable:
      'Não é possível sincronizar departamentos porque o plugin de departamentos não está habilitado.',
    parentMissing: 'O departamento superior foi excluído. Escolha outro.',
    parentOwn:
      'O departamento superior não pode ser um que esta origem sincroniza, nem um abaixo dele.',
    parentRequired:
      'Escolha um departamento superior para criar um departamento.',
    departmentNameInvalid:
      'Digite um nome de departamento com no máximo 100 caracteres e sem "/".',
    fieldRequired: 'Preencha {{label}}.',
    fieldInvalid: '{{label}} não é válido.',
    fieldUnknown: 'O tipo de origem não tem a configuração "{{field}}".',
  },
  connection: {
    CONFIG_INVALID:
      'As configurações da origem estão incompletas ou não podem ser usadas. Verifique-as.',
    UNREACHABLE:
      'Não foi possível acessar a origem. Verifique o endereço e a rede.',
    ACCESS_DENIED:
      'As credenciais estão incorretas ou não têm permissão de leitura.',
    INCOMPLETE:
      'Não foi possível ler todos os dados. Tente mais tarde ou reduza o escopo.',
    INVALID_DATA:
      'A origem retornou dados inválidos. Contate o fornecedor do plugin da origem.',
    UNKNOWN: 'A conexão falhou. Consulte o log do serviço.',
  },
};

export default ptBR;
