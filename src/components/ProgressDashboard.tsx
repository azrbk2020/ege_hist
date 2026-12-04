import React, { useEffect, useState } from 'react';
import { db, getAppSettings } from '../db/database';
import { Attempt, Card, ErrorJournalEntry, MockExamSession } from '../types/ege';
import { CODIFIER_BY_CODE, CODIFIER_DATA } from '../data/codifier';
import { useAppStore } from '../store/useAppStore';
import { isCardDue } from '../engine/sm2';
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  Flame,
  Layers,
  AlertCircle,
  Target,
  TrendingUp,
} from 'lucide-react';

export const ProgressDashboard: React.FC = () => {
  const { setActiveSection, jumpToSectionWithTopic } = useAppStore();
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [cards, setCards] = useState<Card[]>([]);
  const [errors, setErrors] = useState<ErrorJournalEntry[]>([]);
  const [exams, setExams] = useState<MockExamSession[]>([]);
  const [diagnosticDone, setDiagnosticDone] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const [att, crd, err, ex, settings] = await Promise.all([
        db.attempts.where('studentId').equals('self').toArray(),
        db.cards.toArray(),
        db.errorJournal.toArray(),
        db.mockExams.toArray(),
        getAppSettings(),
      ]);
      if (!mounted) return;
      setAttempts(att);
      setCards(crd);
      setErrors(err);
      setExams(ex);
      setDiagnosticDone(settings.diagnosticCompleted);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const totalGot = attempts.reduce((s, a) => s + a.score, 0);
  const totalMax = attempts.reduce((s, a) => s + a.maxScore, 0);
  const accuracyPct = totalMax > 0 ? Math.round((totalGot / totalMax) * 100) : 0;

  const dueCards = cards.filter((c) => isCardDue(c)).length;
  const unresolvedErrors = errors.filter((e) => !e.resolved).length;
  const completedExams = exams.filter((e) => e.finished);
  const latestExam = completedExams.sort((a, b) => (b.finishedAt ?? '').localeCompare(a.finishedAt ?? ''))[0];

  // Вычисление слабых тем кодификатора (по попыткам)
  const topicStats = new Map<string, { got: number; max: number; count: number }>();
  attempts.forEach((a) => {
    a.codifierCodes.forEach((code) => {
      const cur = topicStats.get(code) ?? { got: 0, max: 0, count: 0 };
      cur.got += a.score;
      cur.max += a.maxScore;
      cur.count += 1;
      topicStats.set(code, cur);
    });
  });

  const weakTopics = Array.from(topicStats.entries())
    .map(([code, st]) => ({
      code,
      node: CODIFIER_BY_CODE[code],
      pct: st.max > 0 ? Math.round((st.got / st.max) * 100) : 0,
      got: st.got,
      max: st.max,
    }))
    .filter((x) => x.node)
    .sort((a, b) => a.pct - b.pct)
    .slice(0, 6);

  // Прогресс по позициям КИМ 1..22
  const taskNoStats = Array.from({ length: 22 }, (_, i) => {
    const taskNo = i + 1;
    const list = attempts.filter((a) => a.taskNo === taskNo);
    const got = list.reduce((s, a) => s + a.score, 0);
    const max = list.reduce((s, a) => s + a.maxScore, 0);
    return {
      taskNo,
      count: list.length,
      pct: max > 0 ? Math.round((got / max) * 100) : null,
    };
  });

  return (
    <div className="space-y-8">
      {/* Заголовок */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#8C1D18] dark:text-amber-400 mb-1">
            Самостоятельная подготовка к ЕГЭ-2027 · Цель 100 баллов
          </p>
          <h1 className="font-serif text-3xl md:text-4xl font-semibold text-slate-900 dark:text-slate-100 text-balance">
            Мой прогресс и траектория повторения
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveSection('trainer')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#1E3A5F] hover:bg-[#162C49] text-white text-sm font-medium transition-colors"
          >
            Тренажёр 1–22
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('mock_exam')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium"
          >
            Пробный экзамен (210 мин)
          </button>
        </div>
      </header>

      {/* Входная диагностика при первом запуске */}
      {!diagnosticDone && (
        <section className="p-5 rounded-lg border border-[#8C1D18]/30 dark:border-amber-600/40 bg-[#FBF6F0] dark:bg-slate-900 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-serif text-xl font-semibold text-slate-900 dark:text-slate-100">
              Рекомендуемый старт: входная диагностика (22 задания КИМ 2027)
            </h2>
            <p className="text-sm text-slate-700 dark:text-slate-300 max-w-2xl">
              Пройдите базовый срез по всем линиям экзамена 2027 года, чтобы система автоматически построила персональный план повторения и выявила проблемные темы кодификатора.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveSection('prep_plan')}
            className="shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#8C1D18] hover:bg-[#731612] text-white text-sm font-medium"
          >
            <Target className="w-4 h-4" />
            Открыть диагностику и план
          </button>
        </section>
      )}

      {/* 4 ключевые метрики */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
            <span>Точность в тренажёре</span>
            <TrendingUp className="w-4 h-4 text-[#1E3A5F] dark:text-sky-400" />
          </div>
          <div className="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {attempts.length > 0 ? `${accuracyPct}%` : '—'}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {attempts.length} попыток · {totalGot}/{totalMax} первичных б.
          </p>
        </div>

        <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
            <span>Последний пробный вариант</span>
            <ClipboardCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
          </div>
          <div className="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {latestExam ? `${latestExam.totalScore ?? 0}/43` : '—/43'}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {completedExams.length > 0
              ? `Завершено вариантов: ${completedExams.length}`
              : 'Официальный формат: 22 задания, 43 б.'}
          </p>
        </div>

        <div
          onClick={() => setActiveSection('flashcards')}
          className="cursor-pointer p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 hover:border-[#1E3A5F] transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
            <span>Карточки SM-2 на сегодня</span>
            <Layers className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {dueCards}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            Всего в колоде: {cards.length} карточек
          </p>
        </div>

        <div
          onClick={() => setActiveSection('errors')}
          className="cursor-pointer p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 hover:border-[#8C1D18] transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
            <span>Открытых ошибок</span>
            <AlertCircle className="w-4 h-4 text-[#8C1D18] dark:text-rose-400" />
          </div>
          <div className="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {unresolvedErrors}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Нажмите, чтобы отработать и создать карточки
          </p>
        </div>
      </section>

      {/* Карта освоения линий КИМ 1..22 */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl font-semibold text-slate-900 dark:text-slate-100">
            Профиль по заданиям 1–22 КИМ ЕГЭ-2027
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Нажмите на номер задания для перехода к тренировке
          </span>
        </div>
        <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-11 gap-2">
          {taskNoStats.map((st) => {
            const colorCls =
              st.pct === null
                ? 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-400'
                : st.pct >= 80
                  ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
                  : st.pct >= 50
                    ? 'border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200'
                    : 'border-rose-300 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200';
            return (
              <button
                key={st.taskNo}
                type="button"
                onClick={() => jumpToSectionWithTopic('trainer', null, st.taskNo)}
                className={`p-2.5 rounded-md border text-center hover:ring-2 hover:ring-[#1E3A5F] transition-all ${colorCls}`}
              >
                <div className="text-xs font-mono font-bold tabular-nums">№ {st.taskNo}</div>
                <div className="text-sm font-semibold tabular-nums mt-0.5">
                  {st.pct === null ? '—' : `${st.pct}%`}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Слабые места и быстрые разделы */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-xl font-semibold text-slate-900 dark:text-slate-100">
              Темы кодификатора, требующие внимания
            </h3>
            <Flame className="w-4 h-4 text-[#8C1D18] dark:text-amber-400" />
          </div>

          {weakTopics.length > 0 ? (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {weakTopics.map((w) => (
                <div key={w.code} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      <span className="font-mono text-xs text-[#8C1D18] dark:text-amber-400 mr-1.5">{w.code}</span>
                      {w.node.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      Результат: {w.got}/{w.max} б. ({w.pct}%)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => jumpToSectionWithTopic('knowledge', w.code)}
                    className="shrink-0 text-xs font-medium text-[#1E3A5F] dark:text-sky-400 hover:underline"
                  >
                    Повторить →
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              После решения первых заданий в тренажёре, диагностике или пробном экзамене здесь автоматически появятся темы кодификатора ФИПИ с наименьшим процентом выполнения. Сейчас в базе загружено {CODIFIER_DATA.length} тем кодификатора 2027 г.
            </p>
          )}
        </div>

        <div className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-xl font-semibold text-slate-900 dark:text-slate-100">
              Ключевые ориентиры экзамена 2027
            </h3>
            <BookOpen className="w-4 h-4 text-[#1E3A5F] dark:text-sky-400" />
          </div>
          <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
            <li>• <strong>22 задания</strong> за 210 минут (максимум 43 первичных балла: 20 + 23).</li>
            <li>• <strong>Новое задание № 15:</strong> связь исторического источника по России со всеобщей историей.</li>
            <li>• <strong>Обновлённое задание № 20:</strong> два точных ответа на вопросы к понятию (без отдельного определения).</li>
            <li>• <strong>Обновлённое задание № 22:</strong> 2 аргумента строго по истории России (без повтора фактов, макс. 2 б.).</li>
          </ul>
          <button
            type="button"
            onClick={() => setActiveSection('prep_plan')}
            className="text-xs font-semibold text-[#8C1D18] dark:text-amber-400 hover:underline"
          >
            Открыть полную спецификацию и протокол сверки с документами ФИПИ →
          </button>
        </div>
      </section>
    </div>
  );
};
