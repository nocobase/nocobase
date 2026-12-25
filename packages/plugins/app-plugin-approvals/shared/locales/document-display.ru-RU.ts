import type { DocumentDisplay } from './document-display.en-US.js';

const display: DocumentDisplay = {
  status: {
    draft: 'Черновик',
    running: 'На согласовании',
    returned: 'Возвращена',
    approved: 'Согласована',
    rejected: 'Отклонена',
    withdrawnToRevise: 'Отозвана',
    withdrawn: 'Отменена',
    terminated: 'Принудительно завершена',
    unassigned: 'Нужен исполнитель',
  },
  values: {
    yes: 'Да',
    no: 'Нет',
  },
};

export default display;
