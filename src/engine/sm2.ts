import { Card } from '../types/ege';

export interface SM2Result {
  interval: number;
  easeFactor: number;
  repetitions: number;
  lapses: number;
  dueDate: string;
}

/**
 * Реализация алгоритма интервального повторения SM-2.
 * quality:
 * 0 — полное незнание / грубая ошибка (сброс, повтор сегодня/через 1 день, увеличение lapses)
 * 2 — ошибочно / с трудом вспомнил (возврат чаще: интервал 1 день)
 * 3 — правильно, но с усилием
 * 4 — уверенный правильный ответ
 * 5 — лёгкое и мгновенное воспроизведение
 */
export function calculateNextSM2(
  card: Pick<Card, 'interval' | 'easeFactor' | 'repetitions' | 'lapses'>,
  quality: number,
  nowDate: Date = new Date()
): SM2Result {
  const q = Math.max(0, Math.min(5, Math.round(quality)));
  let { interval, easeFactor, repetitions, lapses } = card;

  if (q < 3) {
    repetitions = 0;
    interval = q === 0 ? 0 : 1; // при полном провале (0) карточка остаётся доступной сегодня
    lapses += 1;
  } else {
    if (repetitions === 0) {
      interval = 1;
    } else if (repetitions === 1) {
      interval = 6;
    } else {
      interval = Math.round(interval * easeFactor);
    }
    repetitions += 1;
  }

  easeFactor = easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  if (easeFactor < 1.3) easeFactor = 1.3;
  // Ошибочные карточки (lapses > 0) получают более частый повтор за счёт сниженного EF
  easeFactor = Number(easeFactor.toFixed(2));

  const next = new Date(nowDate);
  next.setDate(next.getDate() + interval);
  const dueDate = next.toISOString().slice(0, 10);

  return {
    interval,
    easeFactor,
    repetitions,
    lapses,
    dueDate,
  };
}

export function isCardDue(card: Card, todayStr: string = new Date().toISOString().slice(0, 10)): boolean {
  return card.dueDate <= todayStr;
}
