import type { SchedulerResource } from './en-US.js';

const ptBR: SchedulerResource = {
  nav: {
    automation: 'Automação',
  },
  authorization: {
    title: 'Agendamentos',
    read: 'Ler',
    manage: 'Gerenciar',
  },
  jobs: {
    pruneOccurrences: {
      title: 'Limpar o histórico de execuções agendadas',
      description:
        'Exclui execuções mais antigas que os dias de retenção e mantém cada agendamento dentro do limite; execuções com falha ficam durante todo o período de retenção.',
    },
  },
  audit: {
    operations: {
      enableSchedule: 'Ativar um agendamento',
      disableSchedule: 'Desativar um agendamento',
      runSchedule: 'Executar um agendamento agora',
      retryOccurrence: 'Repetir uma execução',
      updateConfig: 'Alterar as configurações do agendador',
    },
  },
};

export default ptBR;
