import React, { useEffect, useMemo, useState } from 'react';
import { db, getAppSettings } from '../db/database';
import { AppSettings, MockExamSession, Task, Variant } from '../types/ege';
import { DEMO_2027_TASKS } from '../data/demo2027Tasks';
import { scorePart1Task } from '../engine/scoring';
import { recordTaskAttempt } from '../db/recordAttempt';
import { exportVariantToPdf, exportAnswerBlanksToPdf } from '../utils/pdfExport';
import { Part1TaskWidget } from './shared/Part1TaskWidget';
import { Part2AnswerForm } from './shared/Part2AnswerForm';
import { TaskMetaLine } from './shared/TaskMetaLine';
import { useAppStore } from '../store/useAppStore';
import { Clock, Pause, Play, CheckCircle2, FileDown, AlertTriangle } from 'lucide-react';

function formatTimer(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export const MockExamView: React.FC = () => {
  const { pushToast, setActiveSection } = useAppStore();
  const [allTasks, setAllTasks] = useState<Task[]>([]);
  const [savedVariants, setSavedVariants] = useState<Variant[]>([]);
  const [pastExams, setPastExams] = useState<MockExamSession[]>([]);
  const [activeSession, setActiveSession] = useState<MockExamSession | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState<string>('demo2027');

  const loadAll = async () => {
    const [tasks, vars, sessions, appSet] = await Promise.all([
      db.tasks.toArray(),
      db.variants.toArray(),
      db.mockExams.toArray(),
      getAppSettings(),
    ]);
    setAllTasks(tasks);
    setSavedVariants(vars);
    sessions.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
    setPastExams(sessions);
    setSettings(appSet);

    const unfinished = sessions.find((s) => !s.finished);
    if (unfinished) {
      setActiveSession(unfinished);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  // Таймер экзамена с сохранением состояния каждую секунду/5 сек
  useEffect(() => {
    if (!activeSession || activeSession.paused || activeSession.finished) return;
    const timer = window.setInterval(() => {
      setActiveSession((prev) => {
        if (!prev || prev.paused || prev.finished) return prev;
        const nextSec = Math.max(0, prev.remainingSec - 1);
        const updated = { ...prev, remainingSec: nextSec };
        if (nextSec % 5 === 0 || nextSec === 0) {
          db.mockExams.put(updated);
        }
        return updated;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeSession?.id, activeSession?.paused, activeSession?.finished]);

  const tasksMap = useMemo(() => Object.fromEntries(allTasks.map((t) => [t.id, t])), [allTasks]);

  const sessionTasks = useMemo(() => {
    if (!activeSession) return [];
    return activeSession.taskIds.map((id) => tasksMap[id]).filter(Boolean);
  }, [activeSession, tasksMap]);

  const startNewExam = async (mode: 'demo2027' | 'random' | 'variant') => {
    let taskIds: string[] = [];
    if (mode === 'demo2027') {
      taskIds = DEMO_2027_TASKS.map((t) => t.id);
    } else if (mode === 'random') {
      const picked: string[] = [];
      for (let no = 1; no <= 22; no++) {
        const pool = allTasks.filter((t) => t.taskNo === no);
        if (pool.length > 0) {
          const item = pool[Math.floor(Math.random() * pool.length)];
          picked.push(item.id);
        }
      }
      taskIds = picked;
    } else {
      const v = savedVariants.find((item) => item.id === selectedVariantId);
      if (v) taskIds = v.taskIds;
    }

    if (taskIds.length === 0) {
      pushToast('Не найдены задания для выбранного варианта.', 'error');
      return;
    }

    const session: MockExamSession = {
      id: `exam-${Date.now()}`,
      startedAt: new Date().toISOString(),
      paused: false,
      remainingSec: 210 * 60,
      taskIds,
      answers: {},
      part2Scores: {},
      finished: false,
    };
    await db.mockExams.put(session);
    setActiveSession(session);
    setCurrentIdx(0);
    pushToast('Пробный экзамен запущен. Таймер: 210 минут.', 'info');
  };

  const updateAnswer = async (taskId: string, answer: string) => {
    if (!activeSession) return;
    const updated: MockExamSession = {
      ...activeSession,
      answers: { ...activeSession.answers, [taskId]: answer },
    };
    setActiveSession(updated);
    await db.mockExams.put(updated);
  };

  const togglePause = async () => {
    if (!activeSession) return;
    const updated = { ...activeSession, paused: !activeSession.paused };
    setActiveSession(updated);
    await db.mockExams.put(updated);
  };

  const updatePart2ScoreInFinished = async (taskId: string, critId: string, pts: number) => {
    if (!activeSession) return;
    const prevTaskScores = activeSession.part2Scores[taskId] ?? {};
    const nextTaskScores = { ...prevTaskScores, [critId]: pts };
    const nextAllPart2 = { ...activeSession.part2Scores, [taskId]: nextTaskScores };

    const updated = recalculateTotals({ ...activeSession, part2Scores: nextAllPart2 });
    setActiveSession(updated);
    await db.mockExams.put(updated);
  };

  const recalculateTotals = (session: MockExamSession): MockExamSession => {
    let totalScore = 0;
    let maxScore = 0;
    session.taskIds.forEach((tid) => {
      const task = tasksMap[tid];
      if (!task) return;
      maxScore += task.scoring.maxScore;
      if (task.part === 1) {
        totalScore += scorePart1Task(task, session.answers[tid] ?? '').score;
      } else {
        const sumP2 = Object.values(session.part2Scores[tid] ?? {}).reduce((a, b) => a + b, 0);
        totalScore += Math.min(task.scoring.maxScore, sumP2);
      }
    });
    return { ...session, totalScore, maxScore };
  };

  const finishExam = async () => {
    if (!activeSession) return;
    const finishedSession = recalculateTotals({
      ...activeSession,
      finished: true,
      paused: true,
      finishedAt: new Date().toISOString(),
    });

    // Записываем попытки Части 1 в статистику и Журнал ошибок
    for (const tid of finishedSession.taskIds) {
      const task = tasksMap[tid];
      if (!task || task.part !== 1) continue;
      const ans = finishedSession.answers[tid] ?? '';
      const res = scorePart1Task(task, ans);
      await recordTaskAttempt({
        task,
        answer: ans,
        score: res.score,
        maxScore: res.maxScore,
        mode: 'mock_exam',
      });
    }

    await db.mockExams.put(finishedSession);
    setActiveSession(finishedSession);
    await loadAll();
    pushToast('Экзамен завершён! Проверьте Часть 1 и оцените развёрнутые ответы Части 2 по критериям ФИПИ.', 'success');
  };

  const savePart2FinalAttempt = async (task: Task) => {
    if (!activeSession) return;
    const sumP2 = Math.min(
      task.scoring.maxScore,
      Object.values(activeSession.part2Scores[task.id] ?? {}).reduce((a, b) => a + b, 0)
    );
    await recordTaskAttempt({
      task,
      answer: activeSession.answers[task.id] ?? '',
      score: sumP2,
      maxScore: task.scoring.maxScore,
      mode: 'mock_exam',
      rubricChecks: activeSession.part2Scores[task.id],
    });
    pushToast(`Задание № ${task.taskNo}: оценка ${sumP2}/${task.scoring.maxScore} б. сохранена.`, 'success');
  };

  const currentTask = sessionTasks[currentIdx];

  const getSecondaryScoreLabel = (primary: number): string => {
    if (!settings?.scoreScaleConfigured) return 'Не настроена (см. Настройки)';
    const row = settings.scoreConversionTable.find((r) => r.primary === primary);
    return row?.secondary !== null && row?.secondary !== undefined ? `${row.secondary} / 100` : '—';
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#8C1D18] dark:text-amber-400 mb-1">
            Симуляция КИМ ЕГЭ-2027 · 22 задания · 210 минут · 43 первичных балла
          </p>
          <h1 className="font-serif text-3xl font-semibold text-slate-900 dark:text-slate-100">
            Пробный экзамен
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => exportAnswerBlanksToPdf()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-900"
          >
            <FileDown className="w-4 h-4" />
            Печать бланков № 1 и № 2 (PDF)
          </button>
        </div>
      </header>

      {/* Стартовый экран, если нет активного экзамена */}
      {!activeSession && (
        <div className="space-y-6">
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex flex-col justify-between space-y-4">
              <div>
                <h2 className="font-serif text-xl font-semibold text-slate-900 dark:text-slate-100">
                  Официальная Демоверсия 2027
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Полный подлинный вариант ФИПИ 2027 г. (задания 1–22, 43 первичных балла, 210 минут).
                </p>
              </div>
              <button
                type="button"
                onClick={() => startNewExam('demo2027')}
                className="w-full py-2.5 rounded-md bg-[#8C1D18] hover:bg-[#731612] text-white text-sm font-medium"
              >
                Начать Демоверсию 2027
              </button>
            </div>

            <div className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex flex-col justify-between space-y-4">
              <div>
                <h2 className="font-serif text-xl font-semibold text-slate-900 dark:text-slate-100">
                  Сборный вариант из банка
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Автоматическая сборка 22 заданий (по одному на каждую линию КИМ) из всей базы тренажёра.
                </p>
              </div>
              <button
                type="button"
                onClick={() => startNewExam('random')}
                className="w-full py-2.5 rounded-md bg-[#1E3A5F] hover:bg-[#162C49] text-white text-sm font-medium"
              >
                Собрать и начать вариант
              </button>
            </div>

            <div className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex flex-col justify-between space-y-4">
              <div>
                <h2 className="font-serif text-xl font-semibold text-slate-900 dark:text-slate-100">
                  Вариант из Кабинета репетитора
                </h2>
                {savedVariants.length > 0 ? (
                  <select
                    value={selectedVariantId}
                    onChange={(e) => setSelectedVariantId(e.target.value)}
                    className="mt-2 w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  >
                    {savedVariants.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.title} ({v.taskIds.length} зад.)
                      </option>
                    ))}
                  </select>
                ) : (
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                    Пользовательские варианты создаются в разделе «Кабинет репетитора».
                  </p>
                )}
              </div>
              <button
                type="button"
                disabled={savedVariants.length === 0}
                onClick={() => startNewExam('variant')}
                className="w-full py-2.5 rounded-md border border-slate-300 dark:border-slate-700 disabled:opacity-40 text-sm font-medium"
              >
                Запустить выбранный
              </button>
            </div>
          </section>

          {pastExams.length > 0 && (
            <section className="space-y-3">
              <h3 className="font-serif text-xl font-semibold text-slate-900 dark:text-slate-100">
                История пробных экзаменов
              </h3>
              <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-950">
                {pastExams.map((ex) => (
                  <div key={ex.id} className="p-3.5 flex flex-wrap items-center justify-between gap-3 text-sm">
                    <div>
                      <span className="font-medium text-slate-900 dark:text-slate-100">
                        Вариант от {new Date(ex.startedAt).toLocaleString('ru-RU')}
                      </span>
                      <span className="ml-3 font-mono text-xs text-slate-500 dark:text-slate-400">
                        {ex.totalScore ?? 0} / {ex.maxScore ?? 43} первичных б.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveSession(ex)}
                      className="text-xs font-medium text-[#1E3A5F] dark:text-sky-400 hover:underline"
                    >
                      Открыть разбор →
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Активный экзамен */}
      {activeSession && !activeSession.finished && (
        <div className="space-y-5">
          {/* Верхняя панель таймера */}
          <div className="sticky top-0 z-20 p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur flex flex-wrap items-center justify-between gap-3 shadow-sm">
            <div className="flex items-center gap-3">
              <Clock className={`w-5 h-5 ${activeSession.remainingSec <= 600 ? 'text-rose-600' : 'text-[#1E3A5F] dark:text-sky-400'}`} />
              <div>
                <div className="font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
                  {formatTimer(activeSession.remainingSec)}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {activeSession.remainingSec <= 600
                    ? 'Осталось менее 10 минут — проверьте бланк!'
                    : activeSession.remainingSec <= 1800
                      ? 'Осталось менее 30 минут'
                      : 'Экзамен в процессе (сохраняется автоматически)'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={togglePause}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 text-xs font-medium"
              >
                {activeSession.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                {activeSession.paused ? 'Продолжить' : 'Пауза'}
              </button>
              <button
                type="button"
                onClick={finishExam}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Завершить экзамен
              </button>
            </div>
          </div>

          {/* Навигация по 22 заданиям */}
          <div className="flex flex-wrap gap-1.5">
            {sessionTasks.map((t, idx) => {
              const answered = Boolean(activeSession.answers[t.id]?.trim());
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  className={`w-9 h-9 rounded text-xs font-mono font-semibold border transition-colors ${
                    idx === currentIdx
                      ? 'bg-[#8C1D18] text-white border-[#8C1D18]'
                      : answered
                        ? 'bg-[#1E3A5F]/10 dark:bg-sky-950/60 border-[#1E3A5F] text-[#1E3A5F] dark:text-sky-300'
                        : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {t.taskNo}
                </button>
              );
            })}
          </div>

          {/* Текущее задание */}
          {currentTask && (
            <div className="p-5 md:p-6 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-4">
              <TaskMetaLine task={currentTask} indexLabel={`Задание ${currentIdx + 1}/${sessionTasks.length}`} />
              {currentTask.part === 1 ? (
                <Part1TaskWidget
                  task={currentTask}
                  initialAnswer={activeSession.answers[currentTask.id] ?? ''}
                  hideCheckButton
                  onAnswerChange={(ans) => updateAnswer(currentTask.id, ans)}
                />
              ) : (
                <Part2AnswerForm
                  task={currentTask}
                  initialAnswer={activeSession.answers[currentTask.id] ?? ''}
                  hideGradingInExam
                  onAnswerChange={(ans) => updateAnswer(currentTask.id, ans)}
                />
              )}

              <div className="flex justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="px-4 py-2 rounded border border-slate-300 dark:border-slate-700 text-sm disabled:opacity-40"
                >
                  ← Предыдущее
                </button>
                <button
                  type="button"
                  disabled={currentIdx >= sessionTasks.length - 1}
                  onClick={() => setCurrentIdx((i) => Math.min(sessionTasks.length - 1, i + 1))}
                  className="px-4 py-2 rounded bg-[#1E3A5F] text-white text-sm font-medium disabled:opacity-40"
                >
                  Следующее →
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Итоговый экран завершённого экзамена */}
      {activeSession && activeSession.finished && (
        <div className="space-y-6">
          <section className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-slate-900 dark:text-slate-100">
                  Итоги пробного варианта
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Часть 1 проверена автоматически по алгоритму ФИПИ; Часть 2 оценивается по критериям ниже.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    exportVariantToPdf(
                      {
                        id: activeSession.id,
                        title: 'Пробный вариант ЕГЭ по истории 2027',
                        taskIds: activeSession.taskIds,
                        createdAt: activeSession.startedAt,
                        timeLimit: 210,
                      },
                      sessionTasks,
                      { includeKeys: true }
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-slate-300 dark:border-slate-700 text-xs font-medium"
                >
                  <FileDown className="w-4 h-4" />
                  Скачать разбор и ключи (PDF)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSession(null)}
                  className="px-3.5 py-2 rounded bg-[#1E3A5F] text-white text-xs font-medium"
                >
                  К списку вариантов
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div className="p-4 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
                <div className="text-xs text-slate-500 dark:text-slate-400">Первичный балл</div>
                <div className="text-3xl font-bold font-mono tabular-nums mt-1 text-slate-900 dark:text-slate-100">
                  {activeSession.totalScore ?? 0} / {activeSession.maxScore ?? 43}
                </div>
              </div>
              <div className="p-4 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
                <div className="text-xs text-slate-500 dark:text-slate-400">Тестовый балл (100-балльная шкала)</div>
                <div className="text-lg font-bold font-mono tabular-nums mt-1 text-slate-900 dark:text-slate-100">
                  {getSecondaryScoreLabel(activeSession.totalScore ?? 0)}
                </div>
                {!settings?.scoreScaleConfigured && (
                  <button
                    type="button"
                    onClick={() => setActiveSection('settings')}
                    className="text-[11px] text-[#8C1D18] dark:text-amber-400 hover:underline mt-1"
                  >
                    Ввести официальную шкалу перевода 2027 →
                  </button>
                )}
              </div>
              <div className="p-4 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
                <div className="text-xs text-slate-500 dark:text-slate-400">Затрачено времени</div>
                <div className="text-2xl font-bold font-mono tabular-nums mt-1 text-slate-900 dark:text-slate-100">
                  {Math.round((210 * 60 - activeSession.remainingSec) / 60)} мин
                </div>
              </div>
            </div>
          </section>

          {/* Разбор каждого из 22 заданий */}
          <div className="space-y-4">
            {sessionTasks.map((task) => {
              const ans = activeSession.answers[task.id] ?? '';
              if (task.part === 1) {
                const res = scorePart1Task(task, ans);
                return (
                  <div key={task.id} className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-2">
                    <div className="flex items-center justify-between text-sm font-semibold">
                      <span>Задание № {task.taskNo} (Часть 1)</span>
                      <span className={`font-mono tabular-nums ${res.isCorrect ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
                        {res.score} / {res.maxScore} б.
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400">{task.stem}</p>
                    <p className="text-xs">
                      <strong>Ваш ответ:</strong> <span className="font-mono">{ans || '—'}</span> ·{' '}
                      <strong>Эталон:</strong> <span className="font-mono text-emerald-700 dark:text-emerald-400">{task.modelAnswer}</span>
                    </p>
                  </div>
                );
              }

              const currentPart2Map = activeSession.part2Scores[task.id] ?? {};
              const taskP2Total = Math.min(
                task.scoring.maxScore,
                Object.values(currentPart2Map).reduce((a, b) => a + b, 0)
              );

              return (
                <div key={task.id} className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-3">
                  <div className="flex items-center justify-between text-sm font-semibold">
                    <span>Задание № {task.taskNo} (Часть 2 — проверка по критериям ФИПИ)</span>
                    <span className="font-mono tabular-nums text-[#1E3A5F] dark:text-sky-400">
                      {taskP2Total} / {task.scoring.maxScore} б.
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{task.stem}</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="p-2.5 rounded bg-slate-50 dark:bg-slate-900">
                      <p className="font-semibold mb-1">Ваш ответ:</p>
                      <p className="whitespace-pre-line">{ans || '(ответ не введён)'}</p>
                    </div>
                    <div className="p-2.5 rounded bg-emerald-50/50 dark:bg-emerald-950/20">
                      <p className="font-semibold mb-1 text-emerald-800 dark:text-emerald-300">Эталон ФИПИ:</p>
                      <p className="whitespace-pre-line">{task.modelAnswer}</p>
                    </div>
                  </div>
                  {task.rubric?.map((crit) => (
                    <div key={crit.id} className="flex flex-wrap items-center justify-between gap-2 text-xs bg-slate-50 dark:bg-slate-900 p-2 rounded">
                      <span>{crit.label} — {crit.description}</span>
                      <div className="flex gap-1">
                        {Array.from({ length: crit.maxPoints + 1 }, (_, pt) => (
                          <button
                            key={pt}
                            type="button"
                            onClick={() => updatePart2ScoreInFinished(task.id, crit.id, pt)}
                            className={`px-2 py-1 rounded border font-mono ${
                              (currentPart2Map[crit.id] ?? 0) === pt
                                ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                                : 'bg-white dark:bg-slate-950 border-slate-300 dark:border-slate-700'
                            }`}
                          >
                            {pt}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => savePart2FinalAttempt(task)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Зафиксировать в статистику и журнал ошибок
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
