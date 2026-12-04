import { db } from './database';
import { Attempt, Card, ErrorJournalEntry, Task } from '../types/ege';
import { CODIFIER_BY_CODE } from '../data/codifier';

export async function recordTaskAttempt(params: {
  task: Task;
  answer: string;
  score: number;
  maxScore: number;
  timeSec?: number;
  mode: Attempt['mode'];
  studentId?: string;
  rubricChecks?: Record<string, number>;
  comment?: string;
}): Promise<{ attemptId: string; errorLogged: boolean }> {
  const { task, answer, score, maxScore, timeSec = 0, mode, studentId = 'self', rubricChecks, comment } = params;
  const nowIso = new Date().toISOString();
  const attemptId = `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  const attempt: Attempt = {
    id: attemptId,
    studentId,
    taskId: task.id,
    taskNo: task.taskNo,
    codifierCodes: task.codifierCodes,
    answer,
    score,
    maxScore,
    timeSec,
    timestamp: nowIso,
    mode,
    rubricChecks,
    comment,
  };

  await db.attempts.put(attempt);

  let errorLogged = false;
  if (score < maxScore && studentId === 'self') {
    const firstCode = task.codifierCodes[0];
    const node = firstCode ? CODIFIER_BY_CODE[firstCode] : undefined;
    const topicTitle = node ? `${node.code} · ${node.title}` : `Задание № ${task.taskNo}`;

    const entry: ErrorJournalEntry = {
      id: `err-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      taskId: task.id,
      taskNo: task.taskNo,
      topic: topicTitle,
      codifierCodes: task.codifierCodes,
      date: nowIso.slice(0, 10),
      errorType:
        score === 0
          ? task.part === 1
            ? 'Неверный краткий ответ'
            : 'Критерии не выполнены (0 б.)'
          : 'Частичная потеря баллов',
      lostPoints: maxScore - score,
      userAnswer: answer || '(нет ответа)',
      correctAnswer: task.modelAnswer,
      resolved: false,
      cardCreated: false,
    };
    await db.errorJournal.put(entry);
    errorLogged = true;
  }

  return { attemptId, errorLogged };
}

export async function createFlashcardFromError(err: ErrorJournalEntry, task?: Task): Promise<Card> {
  const today = new Date().toISOString().slice(0, 10);
  const card: Card = {
    id: `fc-err-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    front: task
      ? `Разбор ошибки (КИМ № ${err.taskNo}): ${task.stem.slice(0, 220)}${task.stem.length > 220 ? '...' : ''}`
      : `Повторение по ошибке (КИМ № ${err.taskNo}, ${err.codifierCodes.join(', ') || 'ЕГЭ-2027'})`,
    back: err.correctAnswer,
    explanation: task ? task.explanation : `Ваш прежний ответ: «${err.userAnswer}». Повторите материал темы: ${err.topic}.`,
    codifierCodes: err.codifierCodes,
    period: err.topic,
    tags: ['из журнала ошибок', `задание ${err.taskNo}`],
    dueDate: today,
    interval: 0,
    easeFactor: 2.3,
    repetitions: 0,
    lapses: 1,
    difficulty: 1,
    repetitionHistory: [],
    source: 'author',
    verified: 'verified',
  };

  await db.cards.put(card);
  await db.errorJournal.update(err.id, { cardCreated: true });
  return card;
}
