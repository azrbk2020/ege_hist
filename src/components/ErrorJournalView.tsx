import React, { useEffect, useMemo, useState } from 'react';
import { db } from '../db/database';
import { createFlashcardFromError } from '../db/recordAttempt';
import { ErrorJournalEntry, Task } from '../types/ege';
import { useAppStore } from '../store/useAppStore';
import { CheckCircle2, Layers, BookOpen, Trash2, Sparkles } from 'lucide-react';

export const ErrorJournalView: React.FC = () => {
  const { jumpToSectionWithTopic, pushToast, aiEnabled, openAiDrawer } = useAppStore();
  const [entries, setEntries] = useState<ErrorJournalEntry[]>([]);
  const [tasksById, setTasksById] = useState<Record<string, Task>>({});
  const [filterStatus, setFilterStatus] = useState<'unresolved' | 'all' | 'resolved'>('unresolved');
  const [filterTaskNo, setFilterTaskNo] = useState<string>('all');

  const loadData = async () => {
    const [errs, tasks] = await Promise.all([db.errorJournal.toArray(), db.tasks.toArray()]);
    errs.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
    setEntries(errs);
    setTasksById(Object.fromEntries(tasks.map((t) => [t.id, t])));
  };

  useEffect(() => {
    loadData();
  }, []);

  const filtered = useMemo(() => {
    return entries.filter((e) => {
      if (filterStatus === 'unresolved' && e.resolved) return false;
      if (filterStatus === 'resolved' && !e.resolved) return false;
      if (filterTaskNo !== 'all' && e.taskNo !== Number(filterTaskNo)) return false;
      return true;
    });
  }, [entries, filterStatus, filterTaskNo]);

  const handleToggleResolved = async (err: ErrorJournalEntry) => {
    await db.errorJournal.update(err.id, { resolved: !err.resolved });
    await loadData();
  };

  const handleCreateCard = async (err: ErrorJournalEntry) => {
    await createFlashcardFromError(err, tasksById[err.taskId]);
    pushToast('Карточка SM-2 создана и добавлена в очередь на сегодня.', 'success');
    await loadData();
  };

  const handleDelete = async (id: string) => {
    await db.errorJournal.delete(id);
    await loadData();
  };

  return (
    <div className="space-y-6">
      <header className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#8C1D18] dark:text-amber-400 mb-1">
          Работа над ошибками и закрепление в SM-2
        </p>
        <h1 className="font-serif text-3xl font-semibold text-slate-900 dark:text-slate-100">
          Журнал ошибок
        </h1>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value as 'unresolved' | 'all' | 'resolved')}
          aria-label="Статус ошибок"
          className="px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
        >
          <option value="unresolved">Неотработанные ({entries.filter((e) => !e.resolved).length})</option>
          <option value="all">Все записи ({entries.length})</option>
          <option value="resolved">Отработанные ({entries.filter((e) => e.resolved).length})</option>
        </select>

        <select
          value={filterTaskNo}
          onChange={(e) => setFilterTaskNo(e.target.value)}
          aria-label="Фильтр по номеру задания"
          className="px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
        >
          <option value="all">Все задания (1–22)</option>
          {Array.from({ length: 22 }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              Задание № {n}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="p-8 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-center text-slate-500 dark:text-slate-400 text-sm">
          В выбранном фильтре записей нет. Ошибки добавляются автоматически при неверных или неполных ответах в тренажёре, диагностике и пробном экзамене.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((err) => (
            <article
              key={err.id}
              className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 pb-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                    КИМ № {err.taskNo}
                  </span>
                  <span>·</span>
                  <span>{err.date}</span>
                  <span>·</span>
                  <span className="text-rose-700 dark:text-rose-400 font-medium">
                    Потеряно б.: {err.lostPoints} ({err.errorType})
                  </span>
                </div>
                <span className="font-mono">{err.codifierCodes.join(', ')}</span>
              </div>

              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{err.topic}</p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                <div className="p-3 rounded bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200/70 dark:border-rose-900/50">
                  <p className="text-xs font-semibold text-rose-800 dark:text-rose-300 mb-1">Ваш ответ:</p>
                  <p className="text-slate-800 dark:text-slate-200 whitespace-pre-line">{err.userAnswer}</p>
                </div>
                <div className="p-3 rounded bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-900/50">
                  <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 mb-1">Эталон:</p>
                  <p className="text-slate-800 dark:text-slate-200 whitespace-pre-line">{err.correctAnswer}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => jumpToSectionWithTopic('trainer', err.codifierCodes[0] ?? null, err.taskNo)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-900"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Повторить эту тему
                </button>

                <button
                  type="button"
                  disabled={err.cardCreated}
                  onClick={() => handleCreateCard(err)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#1E3A5F] hover:bg-[#162C49] disabled:opacity-50 text-white text-xs font-medium"
                >
                  <Layers className="w-3.5 h-3.5" />
                  {err.cardCreated ? 'Карточка SM-2 создана' : 'Создать карточку SM-2'}
                </button>

                {aiEnabled && (
                  <button
                    type="button"
                    onClick={() =>
                      openAiDrawer({
                        mode: 'error',
                        topic: `Ошибка в задании № ${err.taskNo}: ${err.topic}`,
                        context: `Эталон: ${err.correctAnswer}`,
                        codifierCode: err.codifierCodes[0],
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#8C1D18]/40 text-[#8C1D18] dark:text-amber-400 text-xs font-medium"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Разобрать с ИИ
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleToggleResolved(err)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-medium ml-auto"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {err.resolved ? 'Вернуть в работу' : 'Отметить отработанной'}
                </button>

                <button
                  type="button"
                  onClick={() => handleDelete(err.id)}
                  title="Удалить запись"
                  className="p-1.5 rounded text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
