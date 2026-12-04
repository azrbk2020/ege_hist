import { Task } from '../types/ege';

export interface Part1ScoringResult {
  score: number;
  maxScore: number;
  isCorrect: boolean;
  isPartial: boolean;
  normalizedUserAnswer: string;
  expectedDisplay: string;
  feedback: string;
}

/**
 * Нормализация краткого текстового ответа (задания 8, 9, 10, 11):
 * - регистр (нижний)
 * - буква «ё» -> «е»
 * - обрезка крайних пробелов и финальной пунктуации
 * - сжатие множественных пробелов (а также вариант без пробелов, как в бланке №1 ЕГЭ)
 */
export function normalizeTextAnswer(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[«»"'.,!?;:()—–-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeBlankNoSpaces(raw: string): string {
  return normalizeTextAnswer(raw).replace(/\s+/g, '');
}

/**
 * Нормализация цифрового ответа (задания 1-7, 12):
 * удаляются пробелы по краям и между цифрами (если пользователь ввёл с пробелами для удобства),
 * но НЕ удаляются посторонние буквы/знаки препинания, чтобы лишние нецифровые символы фиксировались как ошибка.
 */
export function normalizeSequenceInput(raw: string): string {
  return raw.trim().replace(/\s+/g, '');
}

/**
 * Задания 1, 3, 5, 7 (установление соответствия, 4 позиции, макс. 2 балла):
 * - полное совпадение без лишних символов -> 2 балла
 * - ошибка ровно на 1 позиции (длина совпадает с эталоном) -> 1 балл
 * - 2 и более ошибок или длина не равна длине эталона (лишние/недостающие символы) -> 0 баллов
 */
export function scoreMatching2Points(userRaw: string, answerKey: string): Part1ScoringResult {
  const user = normalizeSequenceInput(userRaw);
  const key = normalizeSequenceInput(answerKey);
  const maxScore = 2;

  if (!user) {
    return {
      score: 0,
      maxScore,
      isCorrect: false,
      isPartial: false,
      normalizedUserAnswer: user,
      expectedDisplay: key,
      feedback: 'Ответ не введён (0 баллов).',
    };
  }

  if (user.length > key.length) {
    return {
      score: 0,
      maxScore,
      isCorrect: false,
      isPartial: false,
      normalizedUserAnswer: user,
      expectedDisplay: key,
      feedback: `Количество символов (${user.length}) превышает требуемое (${key.length}). По критериям ФИПИ выставляется 0 баллов независимо от наличия верных цифр.`,
    };
  }

  if (user.length < key.length) {
    return {
      score: 0,
      maxScore,
      isCorrect: false,
      isPartial: false,
      normalizedUserAnswer: user,
      expectedDisplay: key,
      feedback: `Указано недостаточно символов (${user.length} из ${key.length}). За неполный ответ на соответствие выставляется 0 баллов.`,
    };
  }

  let mismatches = 0;
  for (let i = 0; i < key.length; i++) {
    if (user[i] !== key[i]) mismatches++;
  }

  if (mismatches === 0) {
    return {
      score: 2,
      maxScore,
      isCorrect: true,
      isPartial: false,
      normalizedUserAnswer: user,
      expectedDisplay: key,
      feedback: 'Полное совпадение с эталоном (2 из 2 баллов).',
    };
  }
  if (mismatches === 1) {
    return {
      score: 1,
      maxScore,
      isCorrect: false,
      isPartial: true,
      normalizedUserAnswer: user,
      expectedDisplay: key,
      feedback: 'Допущена 1 ошибка в позиции соответствия — начислен 1 из 2 баллов.',
    };
  }
  return {
    score: 0,
    maxScore,
    isCorrect: false,
    isPartial: false,
    normalizedUserAnswer: user,
    expectedDisplay: key,
    feedback: `Допущено ошибок: ${mismatches} (при 2 и более ошибках выставляется 0 баллов).`,
  };
}

/**
 * Задание 2 (хронологическая последовательность, 1 балл):
 * только точное совпадение последовательности без лишних символов.
 */
export function scoreChronology1Point(userRaw: string, answerKey: string): Part1ScoringResult {
  const user = normalizeSequenceInput(userRaw);
  const key = normalizeSequenceInput(answerKey);
  const maxScore = 1;
  const ok = user === key && user.length > 0;

  return {
    score: ok ? 1 : 0,
    maxScore,
    isCorrect: ok,
    isPartial: false,
    normalizedUserAnswer: user,
    expectedDisplay: key,
    feedback: ok
      ? 'Верная хронологическая последовательность (1 из 1 балла).'
      : `Последовательность не совпадает с эталоном ${key} (0 баллов).`,
  };
}

/**
 * Задание 4 (таблица с 6 пропусками, макс. 3 балла):
 * - полное совпадение -> 3 балла
 * - 1 ошибка в позиции -> 2 балла
 * - 2 или 3 ошибки в позициях -> 1 балл
 * - 4 и более ошибок, или количество символов больше/меньше требуемого -> 0 баллов
 */
export function scoreTable4_3Points(userRaw: string, answerKey: string): Part1ScoringResult {
  const user = normalizeSequenceInput(userRaw);
  const key = normalizeSequenceInput(answerKey);
  const maxScore = 3;

  if (!user) {
    return {
      score: 0,
      maxScore,
      isCorrect: false,
      isPartial: false,
      normalizedUserAnswer: user,
      expectedDisplay: key,
      feedback: 'Ответ не введён (0 баллов).',
    };
  }

  if (user.length > key.length) {
    return {
      score: 0,
      maxScore,
      isCorrect: false,
      isPartial: false,
      normalizedUserAnswer: user,
      expectedDisplay: key,
      feedback: `Количество символов (${user.length}) превышает требуемое (${key.length}). По спецификации ФИПИ выставляется 0 баллов.`,
    };
  }

  if (user.length < key.length) {
    return {
      score: 0,
      maxScore,
      isCorrect: false,
      isPartial: false,
      normalizedUserAnswer: user,
      expectedDisplay: key,
      feedback: `Указано символов меньше требуемого (${user.length} из ${key.length}). Выставляется 0 баллов.`,
    };
  }

  let mismatches = 0;
  for (let i = 0; i < key.length; i++) {
    if (user[i] !== key[i]) mismatches++;
  }

  if (mismatches === 0) {
    return {
      score: 3,
      maxScore,
      isCorrect: true,
      isPartial: false,
      normalizedUserAnswer: user,
      expectedDisplay: key,
      feedback: 'Все 6 ячеек заполнены верно (3 из 3 баллов).',
    };
  }
  if (mismatches === 1) {
    return {
      score: 2,
      maxScore,
      isCorrect: false,
      isPartial: true,
      normalizedUserAnswer: user,
      expectedDisplay: key,
      feedback: 'Допущена 1 ошибка в позиции — начислено 2 из 3 баллов.',
    };
  }
  if (mismatches === 2 || mismatches === 3) {
    return {
      score: 1,
      maxScore,
      isCorrect: false,
      isPartial: true,
      normalizedUserAnswer: user,
      expectedDisplay: key,
      feedback: `Допущено ошибок: ${mismatches} (при 2–3 ошибках начисляется 1 из 3 баллов).`,
    };
  }
  return {
    score: 0,
    maxScore,
    isCorrect: false,
    isPartial: false,
    normalizedUserAnswer: user,
    expectedDisplay: key,
    feedback: `Допущено ошибок: ${mismatches} (при 4 и более ошибках выставляется 0 баллов).`,
  };
}

/**
 * Задания 6 и 12 (множественный выбор, порядок цифр значения не имеет, макс. 2 балла):
 * Спецификация ФИПИ (стр. 10):
 * - 2 балла: присутствуют все верные символы, отсутствуют лишние (порядок не важен).
 * - 1 балл: только один из указанных символов не соответствует эталону (в т.ч. 1 лишний символ
 *   наряду с остальными верными, или 1 замена) ИЛИ только один символ отсутствует.
 * - 0 баллов: во всех других случаях (в т.ч. 2 лишних, 2 отсутствующих, 1 неверный + 1 лишний и т.п.).
 */
export function scoreMultiChoice2Points(userRaw: string, answerKey: string): Part1ScoringResult {
  const user = normalizeSequenceInput(userRaw);
  const key = normalizeSequenceInput(answerKey);
  const maxScore = 2;

  if (!user) {
    return {
      score: 0,
      maxScore,
      isCorrect: false,
      isPartial: false,
      normalizedUserAnswer: user,
      expectedDisplay: key,
      feedback: 'Ответ не введён (0 баллов).',
    };
  }

  const expectedSet = new Set(key.split(''));
  const userChars = user.split('');
  const matchedSet = new Set<string>();
  let extraOrWrongCount = 0;

  for (const ch of userChars) {
    if (expectedSet.has(ch) && !matchedSet.has(ch)) {
      matchedSet.add(ch);
    } else {
      // либо символ не входит в эталон, либо является дубликатом
      extraOrWrongCount++;
    }
  }

  const missingCount = expectedSet.size - matchedSet.size;

  if (missingCount === 0 && extraOrWrongCount === 0) {
    return {
      score: 2,
      maxScore,
      isCorrect: true,
      isPartial: false,
      normalizedUserAnswer: user,
      expectedDisplay: key,
      feedback: 'Выбраны все верные суждения без лишних символов (2 из 2 баллов).',
    };
  }

  const isOneError =
    (missingCount === 0 && extraOrWrongCount === 1) || // 1 лишний символ наряду с верными
    (missingCount === 1 && extraOrWrongCount === 0) || // отсутствует ровно 1 символ
    (missingCount === 1 && extraOrWrongCount === 1);   // 1 символ заменён на неверный

  if (isOneError) {
    return {
      score: 1,
      maxScore,
      isCorrect: false,
      isPartial: true,
      normalizedUserAnswer: user,
      expectedDisplay: key,
      feedback:
        missingCount === 0
          ? 'Указан 1 лишний символ наряду со всеми верными — начислен 1 из 2 баллов.'
          : extraOrWrongCount === 0
            ? 'Отсутствует 1 верный символ — начислен 1 из 2 баллов.'
            : 'Один указанный символ не соответствует эталону — начислен 1 из 2 баллов.',
    };
  }

  return {
    score: 0,
    maxScore,
    isCorrect: false,
    isPartial: false,
    normalizedUserAnswer: user,
    expectedDisplay: key,
    feedback: `Несоответствие эталону (недостаёт символов: ${missingCount}, неверных/лишних: ${extraOrWrongCount}) — 0 баллов.`,
  };
}

/**
 * Задания 8, 9, 10, 11 (слово или словосочетание, 1 балл):
 * - Нормализация регистра, пробелов, буквы ё/е, финальной пунктуации.
 * - Строгое сравнение с answerKey и списком acceptedAnswers из данных задания.
 * - Допускает запись как с пробелом ("сорок четвертом"), так и слитно ("сорокчетвертом"), как в бланке №1.
 */
export function scoreTextGap1Point(
  userRaw: string,
  answerKey: string,
  acceptedAnswers: string[] = []
): Part1ScoringResult {
  const maxScore = 1;
  const userNorm = normalizeTextAnswer(userRaw);
  const userCompact = normalizeBlankNoSpaces(userRaw);

  if (!userNorm) {
    return {
      score: 0,
      maxScore,
      isCorrect: false,
      isPartial: false,
      normalizedUserAnswer: userNorm,
      expectedDisplay: answerKey,
      feedback: 'Ответ не введён (0 баллов).',
    };
  }

  const candidates = [answerKey, ...acceptedAnswers].filter(Boolean);
  const matched = candidates.some((cand) => {
    const cNorm = normalizeTextAnswer(cand);
    const cCompact = normalizeBlankNoSpaces(cand);
    return userNorm === cNorm || (userCompact.length > 0 && userCompact === cCompact);
  });

  return {
    score: matched ? 1 : 0,
    maxScore,
    isCorrect: matched,
    isPartial: false,
    normalizedUserAnswer: userNorm,
    expectedDisplay: answerKey,
    feedback: matched
      ? `Верный ответ (1 из 1 балла).`
      : `Ответ не совпадает с допустимыми вариантами (эталон: «${answerKey}», 0 баллов).`,
  };
}

/**
 * Единая точка входа проверки любого задания Части 1 (1–12),
 * маршрутизирующая к специализированной функции по номеру задания.
 */
export function scorePart1Task(task: Task, userAnswer: string): Part1ScoringResult {
  switch (task.taskNo) {
    case 1:
    case 3:
    case 5:
    case 7:
      return scoreMatching2Points(userAnswer, task.answerKey);
    case 2:
      return scoreChronology1Point(userAnswer, task.answerKey);
    case 4:
      return scoreTable4_3Points(userAnswer, task.answerKey);
    case 6:
    case 12:
      return scoreMultiChoice2Points(userAnswer, task.answerKey);
    case 8:
    case 9:
    case 10:
    case 11:
      return scoreTextGap1Point(userAnswer, task.answerKey, task.acceptedAnswers);
    default:
      throw new Error(`Задание № ${task.taskNo} не относится к части 1 (1–12).`);
  }
}
