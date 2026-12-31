import type { UserSyncServerResource } from './en-US.js';

const ptBR: UserSyncServerResource = {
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
    departmentNameTaken:
      'O departamento superior já tem um departamento com este nome. Digite outro nome.',
    departmentToCreateTaken:
      'O departamento superior já tem outro departamento com o nome do que será criado para esta origem. Renomeie esse departamento ou altere o nome nas configurações da origem e sincronize novamente.',
    fieldRequired: 'Preencha {{label}}.',
    fieldInvalid: '{{label}} não é válido.',
    fieldUnknown: 'O tipo de origem não tem a configuração "{{field}}".',
    runSuperseded: 'Esta sincronização não é mais válida.',
    runSourceChanged:
      'A origem mudou, portanto esta sincronização não é mais válida.',
    planOutdated: 'A prévia foi atualizada em outra aba. Revise-a novamente.',
    runNotFound: 'Esta sincronização não existe mais.',
    sourceUnavailable:
      'Esta origem tem um problema e não pode ser sincronizada. Verifique as configurações.',
    configBusy: 'Outras configurações estão sendo salvas. Tente novamente.',
    choiceInvalid:
      'Algumas escolhas não são mais possíveis. Escolha novamente.',
  },
  connection: {
    tooManyUsers:
      'A origem tem mais de 10.000 usuários. Divida-a em várias origens.',
    tooManyDepartments:
      'A origem tem mais de 2.500 departamentos. Divida-a em várias origens.',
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
  review: {
    renamed: ' (antigo)',
    renamedAgain: ' (antigo {{number}})',
  },
};

export default ptBR;
