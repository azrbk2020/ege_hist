import { describe, expect, it } from 'vitest';
import { calculateNextSM2, isCardDue } from '../sm2';

describe('Алгоритм интервального повторения SM-2', () => {
  const baseDate = new Date('2027-01-10T10:00:00Z');

  it('назначает интервал 1 день и 6 дней при первых двух успешных ответах', () => {
    const first = calculateNextSM2(
      { interval: 0, easeFactor: 2.5, repetitions: 0, lapses: 0 },
      4,
      baseDate
    );
    expect(first.interval).toBe(1);
    expect(first.repetitions).toBe(1);
    expect(first.dueDate).toBe('2027-01-11');

    const second = calculateNextSM2(first, 4, baseDate);
    expect(second.interval).toBe(6);
    expect(second.repetitions).toBe(2);
    expect(second.dueDate).toBe('2027-01-16');
  });

  it('возвращает ошибочную карточку чаще (сброс повторений, рост lapses, снижение EF)', () => {
    const learned = { interval: 15, easeFactor: 2.5, repetitions: 4, lapses: 0 };
    const failed = calculateNextSM2(learned, 0, baseDate);
    expect(failed.interval).toBe(0);
    expect(failed.repetitions).toBe(0);
    expect(failed.lapses).toBe(1);
    expect(failed.easeFactor).toBeLessThan(2.5);
    expect(failed.dueDate).toBe('2027-01-10');
  });

  it('корректно определяет наступление даты повторения', () => {
    expect(isCardDue({ dueDate: '2027-01-10' } as never, '2027-01-10')).toBe(true);
    expect(isCardDue({ dueDate: '2027-01-09' } as never, '2027-01-10')).toBe(true);
    expect(isCardDue({ dueDate: '2027-01-11' } as never, '2027-01-10')).toBe(false);
  });
});
