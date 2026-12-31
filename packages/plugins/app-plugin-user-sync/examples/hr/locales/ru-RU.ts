import type { HrLocale } from './en-US.js';

const ruRU: HrLocale = {
  title: 'Кадровая система',
  baseUrl: 'Адрес API',
  baseUrlHint: 'Полный адрес, например https://hr.example.com/api.',
  apiKey: 'Ключ API',
  invalidUrl:
    'Введите полный адрес, который начинается с https:// или http://.',
  unreachable:
    'Не удалось подключиться к кадровой системе. Проверьте адрес API.',
  denied: 'Кадровая система отклонила ключ API.',
  failed: 'Кадровая система вернула ошибку.',
  invalidData: 'Кадровая система вернула данные в неизвестном формате.',
};

export default ruRU;
