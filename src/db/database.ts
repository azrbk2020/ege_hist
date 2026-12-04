import Dexie, { Table } from 'dexie';
import {
  AppSettings,
  Attempt,
  BackupDataSchema,
  Card,
  ErrorJournalEntry,
  HomeworkAssignment,
  MockExamSession,
  ScoreConversionRow,
  Student,
  Task,
  Variant,
} from '../types/ege';
import { ALL_INITIAL_TASKS } from '../data/allTasks';
import { INITIAL_FLASHCARDS } from '../data/flashcards';

export function buildEmptyConversionTable(): ScoreConversionRow[] {
  return Array.from({ length: 44 }, (_, i) => ({
    primary: i,
    secondary: null,
  }));
}

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  aiEnabled: false,
  diagnosticCompleted: false,
  scoreScaleConfigured: false,
  scoreConversionTable: buildEmptyConversionTable(),
  tutorName: 'Репетитор истории',
};

export interface DBSettingsRecord {
  id: string;
  value: AppSettings;
}

class EgeHistory2027DB extends Dexie {
  tasks!: Table<Task, string>;
  cards!: Table<Card, string>;
  attempts!: Table<Attempt, string>;
  students!: Table<Student, string>;
  variants!: Table<Variant, string>;
  homeworks!: Table<HomeworkAssignment, string>;
  errorJournal!: Table<ErrorJournalEntry, string>;
  mockExams!: Table<MockExamSession, string>;
  settings!: Table<DBSettingsRecord, string>;

  constructor() {
    super('EgeHistory2027DB');
    this.version(1).stores({
      tasks: 'id, taskNo, part, source, verified, *codifierCodes',
      cards: 'id, dueDate, period, source, verified, *codifierCodes, *tags',
      attempts: 'id, studentId, taskId, taskNo, mode, timestamp, *codifierCodes',
      students: 'id, name, createdAt',
      variants: 'id, createdAt, studentId',
      homeworks: 'id, studentId, status, dueDate, createdAt',
      errorJournal: 'id, taskId, taskNo, date, resolved, *codifierCodes',
      mockExams: 'id, startedAt, finished',
      settings: 'id',
    });
  }
}

export const db = new EgeHistory2027DB();

let initPromise: Promise<void> | null = null;

/**
 * Идемпотентная инициализация базы данных:
 * - сохраняет весь прогресс пользователя;
 * - безопасно добавляет недостающие официальные задания и карточки при обновлении банка.
 */
export async function ensureDatabaseSeeded(): Promise<void> {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    await db.transaction('rw', [db.tasks, db.cards, db.settings], async () => {
      const existingTaskIds = new Set(await db.tasks.toCollection().primaryKeys());
      const missingTasks = ALL_INITIAL_TASKS.filter((t) => !existingTaskIds.has(t.id));
      if (missingTasks.length > 0) {
        await db.tasks.bulkAdd(missingTasks);
      } else {
        // Обновляем официальные задания Демо-2027 при сохранении статуса пользовательской верификации для авторских
        const officialUpdates = ALL_INITIAL_TASKS.filter((t) => t.source === 'fipi_official');
        if (officialUpdates.length > 0) {
          await db.tasks.bulkPut(officialUpdates);
        }
      }

      const existingCardIds = new Set(await db.cards.toCollection().primaryKeys());
      const missingCards = INITIAL_FLASHCARDS.filter((c) => !existingCardIds.has(c.id));
      if (missingCards.length > 0) {
        await db.cards.bulkAdd(missingCards);
      }

      const settingsRow = await db.settings.get('app');
      if (!settingsRow) {
        await db.settings.put({ id: 'app', value: DEFAULT_SETTINGS });
      }
    });
  })();

  return initPromise;
}

export async function getAppSettings(): Promise<AppSettings> {
  await ensureDatabaseSeeded();
  const row = await db.settings.get('app');
  if (!row) return DEFAULT_SETTINGS;
  return {
    ...DEFAULT_SETTINGS,
    ...row.value,
    scoreConversionTable:
      Array.isArray(row.value.scoreConversionTable) && row.value.scoreConversionTable.length === 44
        ? row.value.scoreConversionTable
        : buildEmptyConversionTable(),
  };
}

export async function saveAppSettings(next: AppSettings): Promise<void> {
  await db.settings.put({ id: 'app', value: next });
}

export async function exportFullBackupJson(): Promise<string> {
  await ensureDatabaseSeeded();
  const [tasks, cards, attempts, students, variants, homeworks, errorJournal, settings] = await Promise.all([
    db.tasks.toArray(),
    db.cards.toArray(),
    db.attempts.toArray(),
    db.students.toArray(),
    db.variants.toArray(),
    db.homeworks.toArray(),
    db.errorJournal.toArray(),
    getAppSettings(),
  ]);

  return JSON.stringify(
    {
      version: 1,
      exportedAt: new Date().toISOString(),
      tasks,
      cards,
      attempts,
      students,
      variants,
      homeworks,
      errorJournal,
      settings,
    },
    null,
    2
  );
}

export async function importFullBackupJson(rawJson: string): Promise<{ importedCounts: Record<string, number> }> {
  const parsedRaw = JSON.parse(rawJson);
  const parsed = BackupDataSchema.parse(parsedRaw);

  await db.transaction(
    'rw',
    [db.tasks, db.cards, db.attempts, db.students, db.variants, db.homeworks, db.errorJournal, db.settings],
    async () => {
      if (parsed.tasks?.length) {
        await db.tasks.clear();
        await db.tasks.bulkPut(parsed.tasks as Task[]);
      }
      if (parsed.cards?.length) {
        await db.cards.clear();
        await db.cards.bulkPut(parsed.cards as Card[]);
      }
      if (parsed.attempts) {
        await db.attempts.clear();
        if (parsed.attempts.length) await db.attempts.bulkPut(parsed.attempts as Attempt[]);
      }
      if (parsed.students) {
        await db.students.clear();
        if (parsed.students.length) await db.students.bulkPut(parsed.students as Student[]);
      }
      if (parsed.variants) {
        await db.variants.clear();
        if (parsed.variants.length) await db.variants.bulkPut(parsed.variants as Variant[]);
      }
      if (parsed.homeworks) {
        await db.homeworks.clear();
        if (parsed.homeworks.length) await db.homeworks.bulkPut(parsed.homeworks as HomeworkAssignment[]);
      }
      if (parsed.errorJournal) {
        await db.errorJournal.clear();
        if (parsed.errorJournal.length) await db.errorJournal.bulkPut(parsed.errorJournal as ErrorJournalEntry[]);
      }
      if (parsed.settings) {
        await db.settings.put({ id: 'app', value: { ...DEFAULT_SETTINGS, ...parsed.settings } });
      }
    }
  );

  return {
    importedCounts: {
      tasks: parsed.tasks?.length ?? 0,
      cards: parsed.cards?.length ?? 0,
      attempts: parsed.attempts?.length ?? 0,
      students: parsed.students?.length ?? 0,
      variants: parsed.variants?.length ?? 0,
      homeworks: parsed.homeworks?.length ?? 0,
      errors: parsed.errorJournal?.length ?? 0,
    },
  };
}

export async function resetUserProgressOnly(): Promise<void> {
  await db.transaction(
    'rw',
    [db.attempts, db.errorJournal, db.mockExams, db.cards, db.tasks, db.settings],
    async () => {
      await db.attempts.clear();
      await db.errorJournal.clear();
      await db.mockExams.clear();
      await db.cards.clear();
      await db.cards.bulkPut(INITIAL_FLASHCARDS);
      await db.tasks.clear();
      await db.tasks.bulkPut(ALL_INITIAL_TASKS);
      await db.settings.put({ id: 'app', value: DEFAULT_SETTINGS });
    }
  );
}
