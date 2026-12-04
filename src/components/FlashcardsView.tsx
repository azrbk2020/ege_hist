import React, { useEffect, useMemo, useState } from 'react';
import { db } from '../db/database';
import { CODIFIER_DATA } from '../data/codifier';
import { calculateNextSM2, isCardDue } from '../engine/sm2';
import { useAppStore } from '../store/useAppStore';
import { Card } from '../types/ege';
import {
  Layers,
  RotateCw,
  Plus,
  Search,
  Sparkles,
  BookOpen,
  CheckCircle2,
  X,
  SkipForward,
} from 'lucide-react';

const TAG_OPTIONS = [
  { id: 'all', label: 'Все теги' },
  { id: 'понятие', label: 'Понятия' },
  { id: 'даты', label: 'Даты и хронология' },
  { id: 'культура', label: 'Культура' },
  { id: 'ВОВ', label: 'Великая Отечественная война' },
  { id: 'всеобщая история', label: 'Всеобщая история' },
  { id: 'из журнала ошибок', label: 'Из журнала ошибок' },
];

const SM2_BUTTONS = [
  { quality: 0, label: '0 — Не помню', hint: 'Сброс, повтор сегодня', cls: 'border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40' },
  { quality: 2, label: '2 — С трудом', hint: 'Через 1 день', cls: 'border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40' },
  { quality: 3, label: '3 — Вспомнил', hint: 'С усилием', cls: 'border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800' },
  { quality: 4, label: '4 — Уверенно', hint: 'Штатный интервал', cls: 'border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40' },
  { quality: 5, label: '5 — Легко', hint: 'Макс. рост интервала', cls: 'border-[#1E3A5F] bg-[#1E3A5F] text-white hover:bg-[#162C49]' },
];

export const FlashcardsView: React.FC = () => {
  const { filterCodifierCode, setFilterCodifierCode, jumpToSectionWithTopic, aiEnabled, openAiDrawer, pushToast } =
    useAppStore();

  const [cards, setCards] = useState<Card[]>([]);
  const [queueMode, setQueueMode] = useState<'due' | 'all'>('due');
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [selectedSection, setSelectedSection] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [showAnswer, setShowAnswer] = useState<boolean>(false);
  const [reviewedTodayCount, setReviewedTodayCount] = useState<number>(0);

  // Форма создания карточки
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');
  const [newExplanation, setNewExplanation] = useState('');
  const [newCode, setNewCode] = useState(CODIFIER_DATA[0]?.code ?? '1.1');
  const [newTag, setNewTag] = useState('понятие');

  const loadCards = async () => {
    const all = await db.cards.toArray();
    all.sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.id.localeCompare(b.id));
    setCards(all);
  };

  useEffect(() => {
    loadCards();
  }, []);

  const todayStr = new Date().toISOString().slice(0, 10);

  const stats = useMemo(() => {
    const dueCount = cards.filter((c) => isCardDue(c, todayStr)).length;
    const masteredCount = cards.filter((c) => c.repetitions >= 3 && c.interval >= 6).length;
    const errorTagCount = cards.filter((c) => c.tags.includes('из журнала ошибок')).length;
    return { total: cards.length, dueCount, masteredCount, errorTagCount };
  }, [cards, todayStr]);

  const sectionsList = useMemo(() => {
    const map = new Map<string, string>();
    CODIFIER_DATA.forEach((n) => {
      if (!map.has(n.sectionCode)) map.set(n.sectionCode, `${n.sectionCode}. ${n.sectionTitle}`);
    });
    return Array.from(map.entries());
  }, []);

  const filteredQueue = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cards.filter((card) => {
      if (queueMode === 'due' && !isCardDue(card, todayStr)) return false;
      if (selectedTag !== 'all' && !card.tags.some((t) => t.toLowerCase() === selectedTag.toLowerCase())) {
        return false;
      }
      if (selectedSection !== 'all') {
        const matchesSection = card.codifierCodes.some((c) => c.startsWith(`${selectedSection}.`));
        if (!matchesSection) return false;
      }
      if (filterCodifierCode) {
        const matchesCode = card.codifierCodes.some((c) => c.startsWith(filterCodifierCode));
        if (!matchesCode) return false;
      }
      if (q) {
        const hay = `${card.front} ${card.back} ${card.period} ${card.codifierCodes.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [cards, queueMode, todayStr, selectedTag, selectedSection, filterCodifierCode, searchQuery]);

  useEffect(() => {
    setCurrentIndex(0);
    setShowAnswer(false);
  }, [queueMode, selectedTag, selectedSection, filterCodifierCode, searchQuery]);

  const safeIndex = filteredQueue.length > 0 ? Math.min(currentIndex, filteredQueue.length - 1) : 0;
  const currentCard = filteredQueue[safeIndex];

  const handleGrade = async (quality: number) => {
    if (!currentCard) return;
    const sm2 = calculateNextSM2(currentCard, quality);
    const updated: Card = {
      ...currentCard,
      interval: sm2.interval,
      easeFactor: sm2.easeFactor,
      repetitions: sm2.repetitions,
      lapses: sm2.lapses,
      dueDate: sm2.dueDate,
      repetitionHistory: [
        ...currentCard.repetitionHistory,
        { date: todayStr, quality, intervalAfter: sm2.interval },
      ],
    };

    await db.cards.put(updated);
    setCards((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    setReviewedTodayCount((n) => n + 1);
    setShowAnswer(false);

    if (queueMode === 'all') {
      setCurrentIndex((prev) => (prev + 1 < filteredQueue.length ? prev + 1 : 0));
    } else if (quality === 0) {
      // Если оценка 0, карточка остаётся на сегодня — сдвинем индекс, чтобы не зацикливаться на ней мгновенно
      setCurrentIndex((prev) => (prev + 1 < filteredQueue.length ? prev + 1 : 0));
    }
  };

  const handleCreateCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFront.trim() || !newBack.trim()) {
      pushToast('Заполните лицевую и оборотную стороны карточки.', 'error');
      return;
    }
    const node = CODIFIER_DATA.find((n) => n.code === newCode);
    const card: Card = {
      id: `fc-custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      front: newFront.trim(),
      back: newBack.trim(),
      explanation: newExplanation.trim() || 'Авторская карточка репетитора.',
      codifierCodes: [newCode],
      period: node ? `${node.code}. ${node.title}` : 'Личная колода',
      tags: [newTag],
      dueDate: todayStr,
      interval: 0,
      easeFactor: 2.5,
      repetitions: 0,
      lapses: 0,
      difficulty: 1,
      repetitionHistory: [],
      source: 'author',
      verified: 'verified',
    };

    await db.cards.put(card);
    setCards((prev) => [card, ...prev]);
    setNewFront('');
    setNewBack('');
    setNewExplanation('');
    setShowCreateForm(false);
    pushToast('Карточка добавлена в колоду на сегодня.', 'success');
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#8C1D18] dark:text-amber-400 mb-1">
            Интервальное повторение SM-2
          </p>
          <h1 className="font-serif text-3xl font-semibold text-slate-900 dark:text-slate-100">
            Карточки для повторения
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowCreateForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#1E3A5F] hover:bg-[#162C49] text-white text-sm font-medium shrink-0"
        >
          <Plus className="w-4 h-4" />
          {showCreateForm ? 'Скрыть форму' : 'Создать карточку'}
        </button>
      </header>

      {/* Сводка колоды */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
          <p className="text-xs text-slate-500 dark:text-slate-400">Всего карточек</p>
          <p className="font-mono text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-1">
            {stats.total}
          </p>
        </div>
        <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
          <p className="text-xs text-slate-500 dark:text-slate-400">К повторению сегодня</p>
          <p className="font-mono text-2xl font-bold text-[#8C1D18] dark:text-amber-400 tabular-nums mt-1">
            {stats.dueCount}
          </p>
        </div>
        <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
          <p className="text-xs text-slate-500 dark:text-slate-400">Устойчиво усвоено</p>
          <p className="font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-1">
            {stats.masteredCount}
          </p>
        </div>
        <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
          <p className="text-xs text-slate-500 dark:text-slate-400">Пройдено за сеанс</p>
          <p className="font-mono text-2xl font-bold text-[#1E3A5F] dark:text-sky-400 tabular-nums mt-1">
            {reviewedTodayCount}
          </p>
        </div>
      </section>

      {/* Форма создания своей карточки */}
      {showCreateForm && (
        <form
          onSubmit={handleCreateCard}
          className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-4"
        >
          <h2 className="font-serif text-xl font-semibold text-slate-900 dark:text-slate-100">
            Новая карточка в колоду SM-2
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Лицевая сторона (вопрос / дата / понятие)
              </label>
              <textarea
                rows={3}
                value={newFront}
                onChange={(e) => setNewFront(e.target.value)}
                placeholder="Например: В каком году принят Соборный уложение Алексея Михайловича?"
                className="w-full p-2.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Оборотная сторона (точный ответ)
              </label>
              <textarea
                rows={3}
                value={newBack}
                onChange={(e) => setNewBack(e.target.value)}
                placeholder="1649 г. (Земский собор в Москве)"
                className="w-full p-2.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Код кодификатора ФИПИ
              </label>
              <select
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              >
                {CODIFIER_DATA.map((n) => (
                  <option key={n.code} value={n.code}>
                    {n.code} · {n.title.slice(0, 48)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Категория / тег
              </label>
              <select
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              >
                {TAG_OPTIONS.filter((t) => t.id !== 'all').map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Пояснение / мнемоника (необязательно)
              </label>
              <input
                type="text"
                value={newExplanation}
                onChange={(e) => setNewExplanation(e.target.value)}
                placeholder="Окончательное закрепощение крестьян..."
                className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="px-4 py-2 rounded-md border border-slate-300 dark:border-slate-700 text-sm text-slate-700 dark:text-slate-300"
            >
              Отмена
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium"
            >
              Сохранить карточку
            </button>
          </div>
        </form>
      )}

      {/* Фильтры очереди */}
      <section className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-md border border-slate-300 dark:border-slate-700 overflow-hidden">
            <button
              type="button"
              onClick={() => setQueueMode('due')}
              className={`px-3 py-1.5 text-sm font-medium ${
                queueMode === 'due'
                  ? 'bg-[#8C1D18] text-white'
                  : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300'
              }`}
            >
              На сегодня ({stats.dueCount})
            </button>
            <button
              type="button"
              onClick={() => setQueueMode('all')}
              className={`px-3 py-1.5 text-sm font-medium border-l border-slate-300 dark:border-slate-700 ${
                queueMode === 'all'
                  ? 'bg-[#1E3A5F] text-white'
                  : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300'
              }`}
            >
              Вся колода ({stats.total})
            </button>
          </div>

          <select
            value={selectedTag}
            onChange={(e) => setSelectedTag(e.target.value)}
            aria-label="Фильтр по категории карточек"
            className="px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          >
            {TAG_OPTIONS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>

          <select
            value={selectedSection}
            onChange={(e) => setSelectedSection(e.target.value)}
            aria-label="Фильтр по разделу кодификатора"
            className="px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm max-w-xs"
          >
            <option value="all">Все разделы кодификатора</option>
            {sectionsList.map(([code, label]) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </select>

          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Поиск по термину, дате, коду..."
              className="w-full pl-9 pr-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>

          {filterCodifierCode && (
            <button
              type="button"
              onClick={() => setFilterCodifierCode(null)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-amber-300 dark:border-amber-800 text-xs font-mono text-amber-800 dark:text-amber-300"
            >
              Код: {filterCodifierCode}
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </section>

      {/* Интерактивная карточка SM-2 */}
      {currentCard ? (
        <section className="p-6 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                Карточка {safeIndex + 1} из {filteredQueue.length}
              </span>
              <span>·</span>
              <span className="font-mono">{currentCard.codifierCodes.join(', ') || 'ЕГЭ-2027'}</span>
              <span>·</span>
              <span>{currentCard.period}</span>
            </div>
            <div className="font-mono tabular-nums">
              Повторов: {currentCard.repetitions} · Интервал: {currentCard.interval} дн. · EF: {currentCard.easeFactor}
            </div>
          </div>

          <div className="py-4 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Вопрос / термин / дата ({currentCard.tags.join(', ')})
            </p>
            <div className="font-serif text-2xl leading-snug text-slate-900 dark:text-slate-100 whitespace-pre-line">
              {currentCard.front}
            </div>
          </div>

          {!showAnswer ? (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setShowAnswer(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#1E3A5F] hover:bg-[#162C49] text-white text-sm font-medium"
              >
                <RotateCw className="w-4 h-4" />
                Показать ответ
              </button>

              {filteredQueue.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setCurrentIndex((prev) => (prev + 1 < filteredQueue.length ? prev + 1 : 0));
                    setShowAnswer(false);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  Пропустить
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-5 pt-4 border-t border-slate-200 dark:border-slate-800">
              <div className="p-4 rounded-md bg-[#FBF9F5] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  Точный ответ
                </p>
                <p className="text-base font-medium text-slate-900 dark:text-slate-100 whitespace-pre-line">
                  {currentCard.back}
                </p>
                {currentCard.explanation && (
                  <p className="text-sm text-slate-600 dark:text-slate-300 pt-1 leading-relaxed">
                    {currentCard.explanation}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Оцените качество воспроизведения (алгоритм SM-2):
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                  {SM2_BUTTONS.map((btn) => (
                    <button
                      key={btn.quality}
                      type="button"
                      onClick={() => handleGrade(btn.quality)}
                      className={`p-2.5 rounded-md border text-left transition-colors ${btn.cls}`}
                    >
                      <span className="block text-xs font-bold">{btn.label}</span>
                      <span className="block text-[11px] opacity-80 mt-0.5">{btn.hint}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {currentCard.codifierCodes[0] && (
                  <button
                    type="button"
                    onClick={() => jumpToSectionWithTopic('knowledge', currentCard.codifierCodes[0])}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E3A5F] dark:text-sky-400 hover:underline"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Открыть тему {currentCard.codifierCodes[0]} в Базе знаний
                  </button>
                )}

                {aiEnabled && (
                  <button
                    type="button"
                    onClick={() =>
                      openAiDrawer({
                        mode: 'concept',
                        topic: currentCard.front,
                        context: `Эталон: ${currentCard.back}\n${currentCard.explanation}`,
                        codifierCode: currentCard.codifierCodes[0],
                      })
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8C1D18] dark:text-amber-400 hover:underline"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Объяснить понятие с ИИ
                  </button>
                )}
              </div>
            </div>
          )}
        </section>
      ) : (
        <div className="p-8 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-center space-y-3">
          <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
          <p className="font-serif text-xl font-semibold text-slate-900 dark:text-slate-100">
            {queueMode === 'due'
              ? 'Все запланированные на сегодня карточки повторены'
              : 'По заданным фильтрам карточки не найдены'}
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {queueMode === 'due'
              ? 'Вы можете переключиться в режим «Вся колода» для свободного повторения или создать новую карточку.'
              : 'Сбросьте строку поиска или фильтры по разделу и тегу.'}
          </p>
          {queueMode === 'due' && (
            <button
              type="button"
              onClick={() => setQueueMode('all')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#1E3A5F] text-white text-sm font-medium"
            >
              <Layers className="w-4 h-4" />
              Перейти ко всей колоде ({stats.total})
            </button>
          )}
        </div>
      )}
    </div>
  );
};
