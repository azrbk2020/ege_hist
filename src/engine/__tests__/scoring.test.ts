import { describe, expect, it } from 'vitest';
import {
  normalizeBlankNoSpaces,
  normalizeTextAnswer,
  scoreChronology1Point,
  scoreMatching2Points,
  scoreMultiChoice2Points,
  scorePart1Task,
  scoreTable4_3Points,
  scoreTextGap1Point,
} from '../scoring';
import { Task } from '../../types/ege';

describe('Нормализация текста и ответов', () => {
  it('приводит к нижнему регистру, заменяет ё на е и убирает лишние пробелы/знаки', () => {
    expect(normalizeTextAnswer('  Кёнигсберг! ')).toBe('кенигсберг');
    expect(normalizeTextAnswer('Сорок   четвёртом.')).toBe('сорок четвертом');
    expect(normalizeBlankNoSpaces('Сорок четвёртом')).toBe('сорокчетвертом');
    expect(normalizeBlankNoSpaces('Николай Второй')).toBe('николайвторой');
  });
});

describe('Задания 1, 3, 5, 7 (соответствие, макс. 2 балла)', () => {
  it('выставляет 2 балла за полное совпадение (в т.ч. с пробелами)', () => {
    expect(scoreMatching2Points('4315', '4315').score).toBe(2);
    expect(scoreMatching2Points('4 3 1 5', '4315').score).toBe(2);
  });

  it('выставляет 1 балл при ошибке ровно на 1 позиции', () => {
    expect(scoreMatching2Points('4316', '4315').score).toBe(1);
    expect(scoreMatching2Points('1315', '4315').score).toBe(1);
  });

  it('выставляет 0 баллов при 2+ ошибках', () => {
    expect(scoreMatching2Points('4326', '4315').score).toBe(0);
    expect(scoreMatching2Points('1234', '4315').score).toBe(0);
  });

  it('выставляет 0 баллов при лишних или недостающих символах независимо от совпадений', () => {
    expect(scoreMatching2Points('43156', '4315').score).toBe(0);
    expect(scoreMatching2Points('431', '4315').score).toBe(0);
    expect(scoreMatching2Points('4315а', '4315').score).toBe(0);
    expect(scoreMatching2Points('', '4315').score).toBe(0);
  });
});

describe('Задание 2 (хронология, 1 балл)', () => {
  it('выставляет 1 балл только при точном совпадении', () => {
    expect(scoreChronology1Point('213', '213').score).toBe(1);
    expect(scoreChronology1Point('2 1 3', '213').score).toBe(1);
    expect(scoreChronology1Point('231', '213').score).toBe(0);
    expect(scoreChronology1Point('2134', '213').score).toBe(0);
    expect(scoreChronology1Point('21', '213').score).toBe(0);
  });
});

describe('Задание 4 (таблица, макс. 3 балла)', () => {
  it('выставляет 3 балла за 6 из 6 верных позиций', () => {
    expect(scoreTable4_3Points('873264', '873264').score).toBe(3);
  });

  it('выставляет 2 балла за 1 ошибку', () => {
    expect(scoreTable4_3Points('873265', '873264').score).toBe(2);
    expect(scoreTable4_3Points('173264', '873264').score).toBe(2);
  });

  it('выставляет 1 балл за 2 или 3 ошибки', () => {
    expect(scoreTable4_3Points('873255', '873264').score).toBe(1);
    expect(scoreTable4_3Points('873155', '873264').score).toBe(1);
  });

  it('выставляет 0 баллов за 4+ ошибок или лишние/недостающие символы', () => {
    expect(scoreTable4_3Points('871155', '873264').score).toBe(0);
    expect(scoreTable4_3Points('8732641', '873264').score).toBe(0);
    expect(scoreTable4_3Points('87326', '873264').score).toBe(0);
  });
});

describe('Задания 6 и 12 (множественный выбор, макс. 2 балла)', () => {
  it('выставляет 2 балла независимо от порядка цифр', () => {
    expect(scoreMultiChoice2Points('13', '13').score).toBe(2);
    expect(scoreMultiChoice2Points('31', '13').score).toBe(2);
    expect(scoreMultiChoice2Points('6543', '3456').score).toBe(2);
  });

  it('выставляет 1 балл за 1 лишний символ, 1 отсутствующий или 1 замену', () => {
    // 1 лишний символ наряду с верными
    expect(scoreMultiChoice2Points('134', '13').score).toBe(1);
    expect(scoreMultiChoice2Points('34561', '3456').score).toBe(1);
    // дубликат верного символа как 1 лишний символ
    expect(scoreMultiChoice2Points('113', '13').score).toBe(1);
    // 1 символ отсутствует
    expect(scoreMultiChoice2Points('1', '13').score).toBe(1);
    expect(scoreMultiChoice2Points('345', '3456').score).toBe(1);
    // 1 символ заменён
    expect(scoreMultiChoice2Points('14', '13').score).toBe(1);
    expect(scoreMultiChoice2Points('3452', '3456').score).toBe(1);
  });

  it('выставляет 0 баллов при 2+ ошибках', () => {
    expect(scoreMultiChoice2Points('145', '13').score).toBe(0);
    expect(scoreMultiChoice2Points('24', '13').score).toBe(0);
    expect(scoreMultiChoice2Points('34', '3456').score).toBe(0);
    expect(scoreMultiChoice2Points('123456', '3456').score).toBe(0);
    expect(scoreMultiChoice2Points('3412', '3456').score).toBe(0);
    expect(scoreMultiChoice2Points('', '13').score).toBe(0);
  });
});

describe('Задания 8, 9, 10, 11 (текстовый ответ, 1 балл)', () => {
  it('нормализует ё/е, регистр и слитное написание, но не допускает неточных совпадений', () => {
    expect(scoreTextGap1Point('сорок четвёртом', 'сорок четвёртом', ['сорокчетвертом']).score).toBe(1);
    expect(scoreTextGap1Point('СОРОКЧЕТВЕРТОМ', 'сорок четвёртом', []).score).toBe(1);
    expect(scoreTextGap1Point('Кенигсберг', 'Кёнигсберг', []).score).toBe(1);
    expect(scoreTextGap1Point('Немана', 'Немана', ['Неман']).score).toBe(1);
    expect(scoreTextGap1Point('Неман', 'Немана', ['Неман']).score).toBe(1);
    // Недопустимы слишком свободные совпадения
    expect(scoreTextGap1Point('Кёнигсбергская область', 'Кёнигсберг', []).score).toBe(0);
    expect(scoreTextGap1Point('сорок пятого', 'сорок пятом', []).score).toBe(0);
    expect(scoreTextGap1Point('Минск', 'Кёнигсберг', []).score).toBe(0);
  });
});

describe('Маршрутизация scorePart1Task для демоверсии 2027', () => {
  const demoAnswers: Record<number, { key: string; accepted: string[]; input: string; expectedScore: number }> = {
    1: { key: '4315', accepted: [], input: '4315', expectedScore: 2 },
    2: { key: '213', accepted: [], input: '213', expectedScore: 1 },
    3: { key: '6214', accepted: [], input: '6214', expectedScore: 2 },
    4: { key: '873264', accepted: [], input: '873264', expectedScore: 3 },
    5: { key: '4512', accepted: [], input: '4512', expectedScore: 2 },
    6: { key: '13', accepted: [], input: '31', expectedScore: 2 },
    7: { key: '2416', accepted: [], input: '2416', expectedScore: 2 },
    8: { key: 'сорок четвёртом', accepted: ['сорокчетвёртом', 'сорокчетвертом'], input: 'сорок четвертом', expectedScore: 1 },
    9: { key: 'сорок пятом', accepted: ['сорокпятом'], input: 'сорокпятом', expectedScore: 1 },
    10: { key: 'Кёнигсберг', accepted: ['Кенигсберг'], input: 'кенигсберг', expectedScore: 1 },
    11: { key: 'Немана', accepted: ['Неман'], input: 'Неман', expectedScore: 1 },
    12: { key: '3456', accepted: [], input: '6543', expectedScore: 2 },
  };

  it('начисляет ровно 20 первичных баллов за верную демоверсию части 1', () => {
    let total = 0;
    for (let no = 1; no <= 12; no++) {
      const cfg = demoAnswers[no];
      const mockTask = {
        id: `demo-${no}`,
        taskNo: no,
        answerKey: cfg.key,
        acceptedAnswers: cfg.accepted,
      } as unknown as Task;
      const res = scorePart1Task(mockTask, cfg.input);
      expect(res.score).toBe(cfg.expectedScore);
      total += res.score;
    }
    expect(total).toBe(20);
  });
});
