import React, { useEffect, useState } from 'react';
import { db, getAppSettings, saveAppSettings } from '../db/database';
import { EXAM_SPEC_2027, FIPI_DISCREPANCIES_2027 } from '../engine/fipiDiscrepancies';
import { Task } from '../types/ege';
import { DEMO_2027_TASKS } from '../data/demo2027Tasks';
import { Part1TaskWidget } from './shared/Part1TaskWidget';
import { Part2AnswerForm } from './shared/Part2AnswerForm';
import { TaskMetaLine } from './shared/TaskMetaLine';
import { recordTaskAttempt } from '../db/recordAttempt';
import { useAppStore } from '../store/useAppStore';
import { CheckCircle2, Play, RotateCcw, AlertTriangle } from 'lucide-react';

export const PrepPlanView: React.FC = () => {
  const { jumpToSectionWithTopic, pushToast } = useAppStore();
  const [diagActive, setDiagActive] = useState(false);
  const [diagIndex, setDiagIndex] = useState(0);
  const [diagScores, setDiagScores] = useState<Record<number, { got: number; max: number; codes: string[] }>>({});
  const [diagFinished, setDiagFinished] = useState(false);
  const [diagnosticDonePreviously, setDiagnosticDonePreviously] = useState(false);

  const diagnosticTasks: Task[] = DEMO_2027_TASKS;

  useEffect(() => {
    getAppSettings().then((s) => setDiagnosticDonePreviously(s.diagnosticCompleted));
  }, []);

  const currentDiagTask = diagnosticTasks[diagIndex];

  const handleDiagPart1Check = async (res: { score: number; maxScore: number }, answer: string) => {
    if (!currentDiagTask) return;
    await recordTaskAttempt({
      task: currentDiagTask,
      answer,
      score: res.score,
      maxScore: res.maxScore,
      mode: 'diagnostic',
    });
    setDiagScores((prev) => ({
      ...prev,
      [currentDiagTask.taskNo]: { got: res.score, max: res.maxScore, codes: currentDiagTask.codifierCodes },
    }));
  };

  const handleDiagPart2Save = async (answer: string, score: number, rubricChecks: Record<string, number>) => {
    if (!currentDiagTask) return;
    await recordTaskAttempt({
      task: currentDiagTask,
      answer,
      score,
      maxScore: currentDiagTask.scoring.maxScore,
      mode: 'diagnostic',
      rubricChecks,
    });
    setDiagScores((prev) => ({
      ...prev,
      [currentDiagTask.taskNo]: { got: score, max: currentDiagTask.scoring.maxScore, codes: currentDiagTask.codifierCodes },
    }));
  };

  const finishDiagnostic = async () => {
    const s = await getAppSettings();
    await saveAppSettings({ ...s, diagnosticCompleted: true });
    setDiagnosticDonePreviously(true);
    setDiagFinished(true);
    setDiagActive(false);
    pushToast('Входная диагностика завершена. Персональный план обновлён.', 'success');
  };

  const totalDiagGot = Object.values(diagScores).reduce((s, v) => s + v.got, 0);
  const totalDiagMax = Object.values(diagScores).reduce((s, v) => s + v.max, 0);

  return (
    <div className="space-y-8">
      <header className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#8C1D18] dark:text-amber-400 mb-1">
          Спецификация КИМ ФИПИ 2027 · Диагностика и траектория
        </p>
        <h1 className="font-serif text-3xl font-semibold text-slate-900 dark:text-slate-100 text-balance">
          План подготовки и сверка с документами ФИПИ 2027
        </h1>
      </header>

      {/* Блок входной диагностики */}
      <section className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl font-semibold text-slate-900 dark:text-slate-100">
              Входная диагностика (22 задания Демоверсии-2027)
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {diagnosticDonePreviously
                ? 'Диагностика уже пройдена. Вы можете пройти её повторно для перекалибровки плана.'
                : 'Решите задания по всем 22 линиям КИМ, чтобы определить текущий уровень и слабые темы.'}
            </p>
          </div>
          {!diagActive ? (
            <button
              type="button"
              onClick={() => {
                setDiagActive(true);
                setDiagFinished(false);
                setDiagIndex(0);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#1E3A5F] hover:bg-[#162C49] text-white text-sm font-medium shrink-0"
            >
              {diagnosticDonePreviously ? <RotateCcw className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {diagnosticDonePreviously ? 'Пройти диагностику заново' : 'Начать диагностику (22 задания)'}
            </button>
          ) : (
            <button
              type="button"
              onClick={finishDiagnostic}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium shrink-0"
            >
              <CheckCircle2 className="w-4 h-4" />
              Завершить и сформировать план
            </button>
          )}
        </div>

        {diagActive && currentDiagTask && (
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1">
                {diagnosticTasks.map((t, idx) => {
                  const done = diagScores[t.taskNo] !== undefined;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setDiagIndex(idx)}
                      className={`w-8 h-8 rounded text-xs font-mono font-semibold border ${
                        idx === diagIndex
                          ? 'bg-[#8C1D18] text-white border-[#8C1D18]'
                          : done
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 border-emerald-300 dark:border-emerald-700'
                            : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      {t.taskNo}
                    </button>
                  );
                })}
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
                Шаг {diagIndex + 1} / {diagnosticTasks.length} · Набрано: {totalDiagGot}/{totalDiagMax || 43} б.
              </span>
            </div>

            <TaskMetaLine task={currentDiagTask} indexLabel={`Диагностика ${diagIndex + 1}/22`} />

            {currentDiagTask.part === 1 ? (
              <Part1TaskWidget task={currentDiagTask} onChecked={handleDiagPart1Check} />
            ) : (
              <Part2AnswerForm task={currentDiagTask} onSaveEvaluation={handleDiagPart2Save} />
            )}

            <div className="flex justify-between pt-2">
              <button
                type="button"
                disabled={diagIndex === 0}
                onClick={() => setDiagIndex((i) => Math.max(0, i - 1))}
                className="px-3.5 py-2 rounded border border-slate-300 dark:border-slate-700 text-sm disabled:opacity-40"
              >
                ← Предыдущее
              </button>
              {diagIndex < diagnosticTasks.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setDiagIndex((i) => i + 1)}
                  className="px-4 py-2 rounded bg-[#1E3A5F] text-white text-sm font-medium"
                >
                  Следующее задание →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={finishDiagnostic}
                  className="px-4 py-2 rounded bg-emerald-700 text-white text-sm font-medium"
                >
                  Завершить диагностику
                </button>
              )}
            </div>
          </div>
        )}

        {diagFinished && (
          <div className="p-4 rounded-md bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-sm space-y-2">
            <p className="font-semibold text-emerald-900 dark:text-emerald-200">
              Итог входной диагностики: {totalDiagGot} из {totalDiagMax || 43} первичных баллов.
            </p>
            <p className="text-slate-700 dark:text-slate-300">
              Все задания с потерей баллов автоматически перенесены в Журнал ошибок, а слабые темы отмечены в «Моём прогрессе».
            </p>
          </div>
        )}
      </section>

      {/* Таблица расхождений с предварительным ТЗ */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-[#8C1D18] dark:text-amber-400" />
          <h2 className="font-serif text-2xl font-semibold text-slate-900 dark:text-slate-100">
            Протокол сверки с официальными документами ФИПИ 2027 (таблица расхождений)
          </h2>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          В соответствии с требованием приоритета первоисточников, все параметры приложения приведены в строгое соответствие с приложенными Кодификатором, Спецификацией и Демоверсией ЕГЭ 2027 г.
        </p>

        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
          <table className="w-full text-sm text-left border-collapse">
            <thead className="bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200">
              <tr>
                <th className="p-3 font-semibold border-b border-slate-200 dark:border-slate-800">Параметр</th>
                <th className="p-3 font-semibold border-b border-slate-200 dark:border-slate-800">Предварительное ТЗ</th>
                <th className="p-3 font-semibold border-b border-slate-200 dark:border-slate-800">Официальные документы ФИПИ 2027</th>
                <th className="p-3 font-semibold border-b border-slate-200 dark:border-slate-800">Реализация в приложении</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-950">
              {FIPI_DISCREPANCIES_2027.map((d) => (
                <tr key={d.id}>
                  <td className="p-3 font-medium text-slate-900 dark:text-slate-100 align-top">{d.parameter}</td>
                  <td className="p-3 text-slate-600 dark:text-slate-400 align-top">{d.preliminarySpec}</td>
                  <td className="p-3 text-slate-800 dark:text-slate-200 align-top">{d.officialFipi2027}</td>
                  <td className="p-3 text-emerald-800 dark:text-emerald-300 align-top">{d.resolution}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* План КИМ 2027 (22 задания) */}
      <section className="space-y-3">
        <h2 className="font-serif text-2xl font-semibold text-slate-900 dark:text-slate-100">
          Структура КИМ ЕГЭ по истории 2027 (22 задания · 210 минут · 43 первичных балла)
        </h2>
        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
          <table className="w-full text-sm text-left border-collapse">
            <thead className="bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200">
              <tr>
                <th className="p-2.5 font-semibold border-b border-slate-200 dark:border-slate-800">№</th>
                <th className="p-2.5 font-semibold border-b border-slate-200 dark:border-slate-800">Проверяемое умение / тип</th>
                <th className="p-2.5 font-semibold border-b border-slate-200 dark:border-slate-800">Разделы ФИПИ</th>
                <th className="p-2.5 font-semibold border-b border-slate-200 dark:border-slate-800">Уровень</th>
                <th className="p-2.5 font-semibold border-b border-slate-200 dark:border-slate-800">Балл</th>
                <th className="p-2.5 font-semibold border-b border-slate-200 dark:border-slate-800">Время</th>
                <th className="p-2.5 font-semibold border-b border-slate-200 dark:border-slate-800">Действие</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-950">
              {EXAM_SPEC_2027.map((spec) => (
                <tr key={spec.taskNo} className="hover:bg-slate-50 dark:hover:bg-slate-900/60">
                  <td className="p-2.5 font-mono font-bold tabular-nums">{spec.taskNo}</td>
                  <td className="p-2.5 text-slate-900 dark:text-slate-100">{spec.title}</td>
                  <td className="p-2.5 font-mono text-xs text-slate-600 dark:text-slate-400">{spec.codifierScope}</td>
                  <td className="p-2.5 text-slate-700 dark:text-slate-300">{spec.level}</td>
                  <td className="p-2.5 font-mono tabular-nums font-semibold">{spec.maxScore}</td>
                  <td className="p-2.5 font-mono tabular-nums text-slate-600 dark:text-slate-400">~{spec.recommendedMinutes} м</td>
                  <td className="p-2.5">
                    <button
                      type="button"
                      onClick={() => jumpToSectionWithTopic('trainer', null, spec.taskNo)}
                      className="text-xs font-medium text-[#1E3A5F] dark:text-sky-400 hover:underline"
                    >
                      Решать →
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
