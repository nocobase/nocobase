import type { DocumentDisplay } from './document-display.en-US.js';

const display: DocumentDisplay = {
  status: {
    draft: 'Черновик',
    running: 'На согласовании',
    returned: 'На доработке',
    approved: 'Согласована',
    rejected: 'Отклонена',
    withdrawn: 'Отозвана',
    terminated: 'Принудительно завершена',
    unassigned: 'Нужен исполнитель',
  },
  values: {
    yes: 'Да',
    no: 'Нет',
  },
};

export default display;
