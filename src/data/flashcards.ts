import { Card } from '../types/ege';
import { CODIFIER_DATA } from './codifier';

const TODAY = new Date().toISOString().slice(0, 10);

const PERIOD_LABELS: Record<string, string> = {
  russia_ancient_1914: 'История России (до 1914 г.)',
  russia_1914_1945: 'Россия и СССР (1914–1945 гг.)',
  ww2: 'Великая Отечественная война (1941–1945 гг.)',
  ussr_1945_1991: 'СССР (1945–1991 гг.)',
  rf_1992_2022: 'Российская Федерация (1992–2024 гг.)',
  world_ancient_1914: 'Всеобщая история (до 1914 г.)',
  world_1914_1945: 'Всеобщая история (1914–1945 гг.)',
  world_1945_2022: 'Всеобщая история (1945–2024 гг.)',
};

function buildInitialFlashcards(): Card[] {
  const cards: Card[] = [];
  const seenFronts = new Set<string>();

  const pushCard = (partial: Omit<Card, 'dueDate' | 'interval' | 'easeFactor' | 'repetitions' | 'lapses' | 'difficulty' | 'repetitionHistory'>) => {
    const key = partial.front.trim().toLowerCase();
    if (seenFronts.has(key)) return;
    seenFronts.add(key);
    cards.push({
      ...partial,
      dueDate: TODAY,
      interval: 0,
      easeFactor: 2.5,
      repetitions: 0,
      lapses: 0,
      difficulty: 0,
      repetitionHistory: [],
    });
  };

  // 1. Опорные карточки по всем 22 заданиям Демоверсии-2027 (официально верифицированные)
  const demoPriorityCards: Omit<Card, 'dueDate' | 'interval' | 'easeFactor' | 'repetitions' | 'lapses' | 'difficulty' | 'repetitionHistory'>[] = [
    {
      id: 'fc-demo-01',
      front: 'Какое событие произошло 3 июля 1944 г. (юбилейная спичечная этикетка Демо-2027, задание 8)?',
      back: 'Освобождение Минска от фашистских захватчиков (в ходе операции «Багратион»)',
      explanation: 'На этикетке: «20 лет. 3 июля — день освобождения г. Минска». Для бланка ответа в задании 8: «сорок четвёртом».',
      codifierCodes: ['8.2'],
      period: PERIOD_LABELS.ww2,
      tags: ['ВОВ', 'даты', 'Демо-2027'],
      source: 'fipi_official',
      verified: 'verified',
    },
    {
      id: 'fc-demo-02',
      front: 'На какой реке стоит город Тильзит (задание 11 Демоверсии 2027)?',
      back: 'Река Неман (в бланке принимается: Немана; Неман)',
      explanation: '15 января 1945 г. советские дивизии форсировали Неман и освободили Тильзит в Восточной Пруссии.',
      codifierCodes: ['8.2'],
      period: PERIOD_LABELS.ww2,
      tags: ['карты', 'ВОВ', 'Демо-2027'],
      source: 'fipi_official',
      verified: 'verified',
    },
    {
      id: 'fc-demo-03',
      front: 'Кто командовал Степным фронтом в ходе Курской битвы 1943 г. (задание 18 Демо-2027)?',
      back: 'И.С. Конев (Маршал Советского Союза)',
      explanation: 'В задании 18: Курская битва; командующий Степным фронтом — И.С. Конев; вклинение противника на 35 км произошло на Воронежском фронте.',
      codifierCodes: ['8.2'],
      period: PERIOD_LABELS.ww2,
      tags: ['ВОВ', 'личности', 'Демо-2027'],
      source: 'fipi_official',
      verified: 'verified',
    },
    {
      id: 'fc-demo-04',
      front: 'Какой полководец Древнего мира перешёл через Альпы и в какой войне (задание 15 Демо-2027)?',
      back: 'Ганнибал (218 г. до н.э.), Вторая Пуническая война (война Рима с Карфагеном)',
      explanation: 'Новое задание № 15 ЕГЭ-2027 связывает переход А.В. Суворова через Альпы (1799) с античным переходом Ганнибала.',
      codifierCodes: ['5.2'],
      period: PERIOD_LABELS.world_ancient_1914,
      tags: ['всеобщая история', 'Демо-2027'],
      source: 'fipi_official',
      verified: 'verified',
    },
    {
      id: 'fc-demo-05',
      front: 'Кто был высшим руководителем КПСС в год выпуска медали «50 лет СССР» (задание 16 Демо-2027)?',
      back: 'Л.И. Брежнев (1922 + 50 = 1972 г.)',
      explanation: 'СССР образован 30 декабря 1922 г.; 50-летие отмечалось в 1972 г., когда ЦК КПСС возглавлял Л.И. Брежнев.',
      codifierCodes: ['7.4', '9.2'],
      period: PERIOD_LABELS.ussr_1945_1991,
      tags: ['изображения', 'СССР', 'Демо-2027'],
      source: 'fipi_official',
      verified: 'verified',
    },
    {
      id: 'fc-demo-06',
      front: 'Кто автор скульптуры «Рабочий и колхозница» и в каком году она создана (задание 17 Демо-2027)?',
      back: 'В.И. Мухина, 1937 г. (первая половина XX века)',
      explanation: 'Создана для советского павильона на Всемирной выставке в Париже (1937 г.), относится к той же половине XX в., что и образование СССР (1922).',
      codifierCodes: ['7.9'],
      period: PERIOD_LABELS.russia_1914_1945,
      tags: ['культура', 'Демо-2027'],
      source: 'fipi_official',
      verified: 'verified',
    },
  ];
  demoPriorityCards.forEach(pushCard);

  // 2. Все понятия кодификатора ФИПИ 2027 (192 термина)
  for (const node of CODIFIER_DATA) {
    const period = PERIOD_LABELS[node.periodGroup] ?? 'История России';
    const isWorld = node.periodGroup.startsWith('world_');
    const isWw2 = node.periodGroup === 'ww2';

    node.concepts.forEach((concept, idx) => {
      pushCard({
        id: `fc-term-${node.code}-${idx}`,
        front: `Историческое понятие (${node.code}): «${concept.term}» — дайте определение`,
        back: concept.definition,
        explanation: `Тема кодификатора ${node.code}: ${node.title}. ${node.textbookRef}`,
        codifierCodes: [node.code],
        period,
        tags: ['понятие', isWorld ? 'всеобщая история' : isWw2 ? 'ВОВ' : 'история России'],
        source: 'fipi_official',
        verified: 'verified',
      });
    });
  }

  // 3. Ключевые хронологические даты из всех 89 элементов кодификатора
  for (const node of CODIFIER_DATA) {
    const period = PERIOD_LABELS[node.periodGroup] ?? 'История России';
    const isWorld = node.periodGroup.startsWith('world_');
    const isWw2 = node.periodGroup === 'ww2';

    node.chronology.forEach((item, idx) => {
      pushCard({
        id: `fc-date-${node.code}-${idx}`,
        front: `Дата (${node.code}): когда произошло событие — «${item.event}»?`,
        back: `${item.date} — ${item.event}`,
        explanation: `Опорный хронологический ориентир темы ${node.code} (${node.title}). ${node.textbookRef}`,
        codifierCodes: [node.code],
        period,
        tags: ['даты', isWorld ? 'всеобщая история' : isWw2 ? 'ВОВ' : 'история России'],
        source: 'fipi_official',
        verified: 'verified',
      });
    });
  }

  // 4. Памятники культуры из кодификатора (до достижения >= 380 карточек)
  for (const node of CODIFIER_DATA) {
    const period = PERIOD_LABELS[node.periodGroup] ?? 'История России';
    node.culture.slice(0, 2).forEach((cult, idx) => {
      if (cards.length >= 420) return;
      pushCard({
        id: `fc-cult-${node.code}-${idx}`,
        front: `Памятник культуры темы ${node.code} («${node.sectionTitle}»): назовите и охарактеризуйте «${cult.split('(')[0].trim()}»`,
        back: cult,
        explanation: `Относится к разделу «${node.title}». ${node.textbookRef}`,
        codifierCodes: [node.code],
        period,
        tags: ['культура'],
        source: 'fipi_official',
        verified: 'verified',
      });
    });
  }

  return cards;
}

export const INITIAL_FLASHCARDS: Card[] = buildInitialFlashcards();
