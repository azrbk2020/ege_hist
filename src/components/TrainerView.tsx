import React, { useEffect, useMemo, useState } from 'react';
import { db } from '../db/database';
import { Task, TaskDifficulty } from '../types/ege';
import { useAppStore } from '../store/useAppStore';
import { Part1TaskWidget } from './shared/Part1TaskWidget';
import { Part2AnswerForm } from './shared/Part2AnswerForm';
import { TaskMetaLine } from './shared/TaskMetaLine';
import { recordTaskAttempt } from '../db/recordAttempt';
import { Sparkles, ChevronLeft, ChevronRight, Shuffle } from 'lucide-react';

export const TrainerView: React.FC = () => {
  const { filterCodifierCode, filterTaskNo, setFilterCodifierCode, setFilterTaskNo, aiEnabled, openAiDrawer, pushToast } =
    useAppStore();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedPart, setSelectedPart] = useState<'all' | 1 | 2>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<'all' | TaskDifficulty>('all');
  const [selectedSource, setSelectedSource] = useState<'all' | 'fipi_official' | 'author'>('all');
  const [currentIdx, setCurrentIdx] = useState(0);

  useEffect(() => {
    db.tasks.toArray().then((list) => {
      list.sort((a, b) => a.taskNo - b.taskNo || a.id.localeCompare(b.id));
      setTasks(list);
    });
  }, []);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (filterTaskNo !== null && t.taskNo !== filterTaskNo) return false;
      if (selectedPart !== 'all' && t.part !== selectedPart) return false;
      if (selectedDifficulty !== 'all' && t.level !== selectedDifficulty) return false;
      if (selectedSource !== 'all' && t.source !== selectedSource) return false;
      if (filterCodifierCode && !t.codifierCodes.some((c) => c.startsWith(filterCodifierCode))) return false;
      return true;
    });
  }, [tasks, filterTaskNo, selectedPart, selectedDifficulty, selectedSource, filterCodifierCode]);

  useEffect(() => {
    setCurrentIdx(0);
  }, [filterTaskNo, selectedPart, selectedDifficulty, selectedSource, filterCodifierCode]);

  const currentTask = filteredTasks[currentIdx];

  const handlePart1Checked = async (res: { score: number; maxScore: number }, answer: string) => {
    if (!currentTask) return;
    const { errorLogged } = await recordTaskAttempt({
      task: currentTask,
      answer,
      score: res.score,
      maxScore: res.maxScore,
      mode: 'trainer',
    });
    if (errorLogged) {
      pushToast('Потеря баллов зафиксирована в Журнале ошибок.', 'info');
    } else {
      pushToast('Полный балл сохранён в прогресс.', 'success');
    }
  };

  const handlePart2Saved = async (answer: string, score: number, rubricChecks: Record<string, number>) => {
    if (!currentTask) return;
    const { errorLogged } = await recordTaskAttempt({
      task: currentTask,
      answer,
      score,
      maxScore: currentTask.scoring.maxScore,
      mode: 'trainer',
      rubricChecks,
    });
    pushToast(
      errorLogged
        ? `Оценка ${score}/${currentTask.scoring.maxScore} б. сохранена; ошибка добавлена в журнал.`
        : `Оценка ${score}/${currentTask.scoring.maxScore} б. сохранена.`,
      errorLogged ? 'info' : 'success'
    );
  };

  const pickRandomTask = () => {
    if (filteredTasks.length <= 1) return;
    const next = Math.floor(Math.random() * filteredTasks.length);
    setCurrentIdx(next);
  };

  return (
    <div className="space-y-6">
      <header className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#8C1D18] dark:text-amber-400 mb-1">
          Практикум по всем 22 линиям КИМ ЕГЭ 2027
        </p>
        <h1 className="font-serif text-3xl font-semibold text-slate-900 dark:text-slate-100">
          Тренажёр заданий 1–22
        </h1>
      </header>

      {/* Панель фильтров */}
      <section className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setFilterTaskNo(null)}
            className={`px-2.5 py-1 rounded text-xs font-medium border ${
              filterTaskNo === null
                ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
            }`}
          >
            Все (1–22)
          </button>
          {Array.from({ length: 22 }, (_, i) => i + 1).map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => setFilterTaskNo(num)}
              className={`px-2.5 py-1 rounded text-xs font-mono font-semibold border ${
                filterTaskNo === num
                  ? 'bg-[#8C1D18] text-white border-[#8C1D18]'
                  : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
              }`}
            >
              {num}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-sm">
          <select
            value={selectedPart}
            onChange={(e) => setSelectedPart(e.target.value === 'all' ? 'all' : (Number(e.target.value) as 1 | 2))}
            aria-label="Часть работы"
            className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
          >
            <option value="all">Части 1 и 2</option>
            <option value="1">Часть 1 (1–12)</option>
            <option value="2">Часть 2 (13–22)</option>
          </select>

          <select
            value={selectedDifficulty}
            onChange={(e) => setSelectedDifficulty(e.target.value as 'all' | TaskDifficulty)}
            aria-label="Уровень сложности"
            className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
          >
            <option value="all">Любая сложность</option>
            <option value="Базовый">Базовый</option>
            <option value="Повышенный">Повышенный</option>
            <option value="Высокий">Высокий</option>
          </select>

          <select
            value={selectedSource}
            onChange={(e) => setSelectedSource(e.target.value as 'all' | 'fipi_official' | 'author')}
            aria-label="Источник заданий"
            className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
          >
            <option value="all">Все источники ({tasks.length})</option>
            <option value="fipi_official">Официальная Демоверсия ФИПИ 2027 (22)</option>
            <option value="author">Авторский банк тренажёра</option>
          </select>

          {filterCodifierCode && (
            <button
              type="button"
              onClick={() => setFilterCodifierCode(null)}
              className="px-2.5 py-1 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 text-xs font-mono"
            >
              Тема: {filterCodifierCode} ✕
            </button>
          )}

          <span className="ml-auto text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            Найдено заданий: {filteredTasks.length}
          </span>
        </div>
      </section>

      {/* Карточка активного задания */}
      {currentTask ? (
        <section className="p-5 md:p-6 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-slate-500 dark:text-slate-400">{currentTask.sourceLabel}</span>
            <div className="flex items-center gap-2">
              {aiEnabled && (
                <button
                  type="button"
                  onClick={() =>
                    openAiDrawer({
                      mode: currentTask.part === 2 ? 'part2_help' : 'error',
                      topic: `Задание № ${currentTask.taskNo}: ${currentTask.stem.slice(0, 180)}`,
                      context: currentTask.explanation,
                      codifierCode: currentTask.codifierCodes[0],
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#8C1D18]/40 text-[#8C1D18] dark:text-amber-400 text-xs font-medium hover:bg-[#8C1D18]/5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Объяснить с ИИ
                </button>
              )}
              <button
                type="button"
                onClick={pickRandomTask}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900"
              >
                <Shuffle className="w-3.5 h-3.5" />
                Случайное
              </button>
            </div>
          </div>

          <TaskMetaLine
            task={currentTask}
            indexLabel={`Задача ${currentIdx + 1} из ${filteredTasks.length}`}
          />

          {currentTask.part === 1 ? (
            <Part1TaskWidget task={currentTask} onChecked={handlePart1Checked} />
          ) : (
            <Part2AnswerForm task={currentTask} onSaveEvaluation={handlePart2Saved} />
          )}

          {/* Навигация по отфильтрованному списку */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-slate-300 dark:border-slate-700 text-sm disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
              Назад
            </button>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {currentIdx + 1} / {filteredTasks.length}
            </span>
            <button
              type="button"
              disabled={currentIdx >= filteredTasks.length - 1}
              onClick={() => setCurrentIdx((i) => Math.min(filteredTasks.length - 1, i + 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#1E3A5F] hover:bg-[#162C49] text-white text-sm font-medium disabled:opacity-40"
            >
              Следующее
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      ) : (
        <div className="p-8 text-center rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400">
          По выбранным фильтрам заданий пока нет. Сбросьте фильтр темы или выберите «Все источники».
        </div>
      )}
    </div>
  );
};
