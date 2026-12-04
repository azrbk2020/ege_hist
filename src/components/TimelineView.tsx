import React, { useMemo, useState } from 'react';
import { TIMELINE_EVENTS } from '../data/timelineData';
import { useAppStore } from '../store/useAppStore';
import { Clock, Shuffle, CheckCircle2, XCircle } from 'lucide-react';

export const TimelineView: React.FC = () => {
  const { jumpToSectionWithTopic } = useAppStore();
  const [countryFilter, setCountryFilter] = useState<'all' | 'Россия' | 'Зарубежные страны'>('all');
  const [epochFilter, setEpochFilter] = useState<string>('all');
  const [quizMode, setQuizMode] = useState(false);

  // Режим «Синхронизация (Задание № 2)»
  const [quizEvents, setQuizEvents] = useState(() => TIMELINE_EVENTS.slice(4, 7));
  const [quizOrder, setQuizOrder] = useState<string>('');
  const [quizChecked, setQuizChecked] = useState<boolean | null>(null);

  const epochs = useMemo(() => Array.from(new Set(TIMELINE_EVENTS.map((e) => e.epoch))), []);

  const filtered = useMemo(() => {
    return TIMELINE_EVENTS.filter((e) => {
      if (countryFilter !== 'all' && e.country !== countryFilter) return false;
      if (epochFilter !== 'all' && e.epoch !== epochFilter) return false;
      return true;
    }).sort((a, b) => a.year - b.year);
  }, [countryFilter, epochFilter]);

  const startNewChronoRound = () => {
    const shuffled = [...TIMELINE_EVENTS].sort(() => Math.random() - 0.5).slice(0, 3);
    // Убедимся, что годы различны
    setQuizEvents(shuffled);
    setQuizOrder('');
    setQuizChecked(null);
  };

  const checkQuizOrder = () => {
    const sorted = [...quizEvents].map((e, i) => ({ year: e.year, num: i + 1 })).sort((a, b) => a.year - b.year);
    const expected = sorted.map((s) => s.num).join('');
    setQuizChecked(quizOrder.trim() === expected);
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#8C1D18] dark:text-amber-400 mb-1">
            Синхронизация истории России и мира (для заданий № 1 и № 2)
          </p>
          <h1 className="font-serif text-3xl font-semibold text-slate-900 dark:text-slate-100">
            Хронологическая лента
          </h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setQuizMode((m) => !m);
            if (!quizMode) startNewChronoRound();
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#1E3A5F] text-white text-sm font-medium"
        >
          <Shuffle className="w-4 h-4" />
          {quizMode ? 'Вернуться к ленте' : 'Блиц-тренировка хронологии (№ 2)'}
        </button>
      </header>

      {quizMode ? (
        <section className="p-6 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold">Расположите события от раннего к позднему</h2>
            <button
              type="button"
              onClick={startNewChronoRound}
              className="text-xs font-medium text-[#1E3A5F] dark:text-sky-400 hover:underline"
            >
              Новые 3 события →
            </button>
          </div>
          <div className="space-y-2">
            {quizEvents.map((ev, idx) => (
              <div key={ev.id} className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-sm">
                <span className="font-mono font-bold mr-2">{idx + 1})</span>
                {ev.title}{' '}
                <span className="text-xs text-slate-500 dark:text-slate-400">({ev.country})</span>
                {quizChecked !== null && (
                  <span className="ml-2 font-mono text-xs font-semibold text-[#8C1D18] dark:text-amber-400">
                    — {ev.dateLabel}
                  </span>
                )}
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              maxLength={3}
              value={quizOrder}
              onChange={(e) => setQuizOrder(e.target.value)}
              placeholder="Например: 213"
              className="w-36 px-3 py-2 rounded border border-slate-300 dark:border-slate-700 font-mono text-base bg-white dark:bg-slate-950"
            />
            <button
              type="button"
              onClick={checkQuizOrder}
              className="px-4 py-2 rounded bg-[#8C1D18] text-white text-sm font-medium"
            >
              Проверить
            </button>
            {quizChecked !== null && (
              <span className={`inline-flex items-center gap-1.5 text-sm font-medium ${quizChecked ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
                {quizChecked ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                {quizChecked ? 'Верно! (1 балл)' : 'Ошибка — сверьте даты выше'}
              </span>
            )}
          </div>
        </section>
      ) : (
        <>
          <div className="flex flex-wrap gap-3">
            <select
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value as 'all' | 'Россия' | 'Зарубежные страны')}
              aria-label="Регион"
              className="px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              <option value="all">Россия и Зарубежные страны</option>
              <option value="Россия">История России</option>
              <option value="Зарубежные страны">Всеобщая история</option>
            </select>

            <select
              value={epochFilter}
              onChange={(e) => setEpochFilter(e.target.value)}
              aria-label="Эпоха"
              className="px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              <option value="all">Все эпохи</option>
              {epochs.map((ep) => (
                <option key={ep} value={ep}>
                  {ep}
                </option>
              ))}
            </select>
          </div>

          <div className="relative pl-6 border-l-2 border-slate-200 dark:border-slate-800 space-y-5">
            {filtered.map((ev) => (
              <article
                key={ev.id}
                className="relative p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-2"
              >
                <span
                  aria-hidden="true"
                  className={`absolute -left-[31px] top-5 w-3 h-3 rounded-full border-2 border-white dark:border-slate-950 ${
                    ev.country === 'Россия' ? 'bg-[#8C1D18]' : 'bg-[#1E3A5F]'
                  }`}
                />
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5" />
                    <span className="font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                      {ev.dateLabel}
                    </span>
                    <span>·</span>
                    <span>{ev.country}</span>
                    <span>·</span>
                    <span>{ev.epoch}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => jumpToSectionWithTopic('knowledge', ev.codifierCode)}
                    className="font-mono text-[#1E3A5F] dark:text-sky-400 hover:underline"
                  >
                    ФИПИ {ev.codifierCode} →
                  </button>
                </div>
                <h2 className="font-serif text-lg font-semibold text-slate-900 dark:text-slate-100">{ev.title}</h2>
                <p className="text-sm text-slate-700 dark:text-slate-300">{ev.description}</p>
                {ev.contemporaries && ev.contemporaries.length > 0 && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    <strong>Синхронно в эту эпоху:</strong> {ev.contemporaries.join(' · ')}
                  </p>
                )}
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
