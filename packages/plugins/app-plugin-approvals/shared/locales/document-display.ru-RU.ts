import type { DocumentDisplay } from './document-display.en-US.js';

const display: DocumentDisplay = {
  status: {
    draft: 'Черновик',
    running: 'На согласовании',
    returned: 'На доработке',
    approved: 'Согласована',
    rejected: 'Отклонена',
    withdrawnToRevise: 'Отозвана, ждёт изменений',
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
