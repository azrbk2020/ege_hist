import React, { useMemo, useState } from 'react';
import { CODIFIER_DATA } from '../data/codifier';
import { KNOWLEDGE_BASE_ENTRIES } from '../data/knowledgeBase';
import { HISTORICAL_MAPS_DATA } from '../data/mapsData';
import { useAppStore } from '../store/useAppStore';
import { SafeImage } from './shared/SafeImage';
import { Search, ZoomIn, ZoomOut, RotateCcw, MapPin, BookOpen, Shield, Globe2 } from 'lucide-react';

// ==========================================
// 6. ИСТОРИЧЕСКИЕ ЛИЧНОСТИ
// ==========================================
export const PersonsView: React.FC = () => {
  const { jumpToSectionWithTopic } = useAppStore();
  const [query, setQuery] = useState('');

  const kbPersons = KNOWLEDGE_BASE_ENTRIES.filter((e) => e.category === 'персоналия');

  const codifierPersons = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list: { name: string; code: string; sectionTitle: string; title: string }[] = [];
    CODIFIER_DATA.forEach((node) => {
      node.persons.forEach((p) => {
        if (!q || p.toLowerCase().includes(q) || node.title.toLowerCase().includes(q)) {
          list.push({ name: p, code: node.code, sectionTitle: node.sectionTitle, title: node.title });
        }
      });
    });
    return list;
  }, [query]);

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#8C1D18] dark:text-amber-400 mb-1">
            Деятели отечественной и всеобщей истории (задания № 5, 13, 15, 16, 18)
          </p>
          <h1 className="font-serif text-3xl font-semibold text-slate-900 dark:text-slate-100">
            Исторические личности
          </h1>
        </div>
        <button
          type="button"
          onClick={() => jumpToSectionWithTopic('trainer', null, 5)}
          className="px-4 py-2 rounded-md bg-[#1E3A5F] text-white text-sm font-medium"
        >
          Тренировать задание № 5 →
        </button>
      </header>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {kbPersons.map((p) => (
          <article key={p.id} className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>{p.dateOrPeriod} · {p.country}</span>
              <button
                type="button"
                onClick={() => jumpToSectionWithTopic('knowledge', p.codifierCodes[0])}
                className="font-mono text-[#1E3A5F] dark:text-sky-400 hover:underline"
              >
                ФИПИ {p.codifierCodes.join(', ')}
              </button>
            </div>
            <h2 className="font-serif text-xl font-semibold text-slate-900 dark:text-slate-100">{p.title}</h2>
            <p className="text-sm text-slate-700 dark:text-slate-300">{p.description}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{p.significance}</p>
          </article>
        ))}
      </section>

      <section className="space-y-3 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-serif text-2xl font-semibold text-slate-900 dark:text-slate-100">
            Полный именной указатель кодификатора ФИПИ 2027 ({codifierPersons.length})
          </h2>
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Найти исторического деятеля..."
              className="w-full pl-9 pr-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {codifierPersons.slice(0, 90).map((item, idx) => (
            <button
              key={`${item.code}-${idx}`}
              type="button"
              onClick={() => jumpToSectionWithTopic('knowledge', item.code)}
              className="text-left p-3 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 hover:border-[#1E3A5F] transition-colors"
            >
              <div className="text-sm font-medium text-slate-900 dark:text-slate-100">{item.name}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                <span className="font-mono text-[#8C1D18] dark:text-amber-400 mr-1">{item.code}</span>
                {item.sectionTitle}
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};

// ==========================================
// 7. КУЛЬТУРА
// ==========================================
export const CultureView: React.FC = () => {
  const { jumpToSectionWithTopic } = useAppStore();
  const [catFilter, setCatFilter] = useState<string>('all');

  const cultureItems = useMemo(() => {
    const cats = ['архитектура', 'скульптура', 'живопись', 'литература', 'музыка'];
    return KNOWLEDGE_BASE_ENTRIES.filter(
      (k) => cats.includes(k.category) && (catFilter === 'all' || k.category === catFilter)
    );
  }, [catFilter]);

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#8C1D18] dark:text-amber-400 mb-1">
            Памятники культуры для заданий № 7 и № 17
          </p>
          <h1 className="font-serif text-3xl font-semibold text-slate-900 dark:text-slate-100">
            Культура России
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => jumpToSectionWithTopic('trainer', null, 7)}
            className="px-3.5 py-2 rounded-md bg-[#1E3A5F] text-white text-xs font-medium"
          >
            Практика № 7 →
          </button>
          <button
            type="button"
            onClick={() => jumpToSectionWithTopic('trainer', null, 17)}
            className="px-3.5 py-2 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-medium"
          >
            Практика № 17 →
          </button>
        </div>
      </header>

      <div className="flex flex-wrap gap-2">
        {['all', 'архитектура', 'скульптура', 'живопись', 'литература', 'музыка'].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCatFilter(cat)}
            className={`px-3 py-1.5 rounded text-xs font-medium border ${
              catFilter === cat
                ? 'bg-[#8C1D18] text-white border-[#8C1D18]'
                : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            {cat === 'all' ? 'Все виды искусства' : cat.charAt(0).toUpperCase() + cat.slice(1)}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {cultureItems.map((item) => (
          <article key={item.id} className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>{item.category} · {item.dateOrPeriod}</span>
              <span className="font-mono">ФИПИ {item.codifierCodes.join(', ')}</span>
            </div>
            <h2 className="font-serif text-xl font-semibold text-slate-900 dark:text-slate-100">{item.title}</h2>
            {item.imageUrl && (
              <SafeImage src={item.imageUrl} alt={item.title} className="h-52 w-full object-contain" />
            )}
            <p className="text-sm text-slate-700 dark:text-slate-300">{item.description}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{item.significance}</p>
          </article>
        ))}
      </div>
    </div>
  );
};

// ==========================================
// 8. ИСТОРИЧЕСКИЕ КАРТЫ (интерактив + зум + маркеры)
// ==========================================
export const MapsView: React.FC = () => {
  const { jumpToSectionWithTopic } = useAppStore();
  const [selectedMapId, setSelectedMapId] = useState(HISTORICAL_MAPS_DATA[0].id);
  const [zoom, setZoom] = useState(1);
  const [activeMarkerId, setActiveMarkerId] = useState<string | null>(null);
  const [revealedAnswers, setRevealedAnswers] = useState<Record<string, boolean>>({});

  const activeMap = HISTORICAL_MAPS_DATA.find((m) => m.id === selectedMapId) ?? HISTORICAL_MAPS_DATA[0];
  const activeMarker = activeMap.markers.find((mk) => mk.id === activeMarkerId);

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#8C1D18] dark:text-amber-400 mb-1">
            Историческая география и картография (задания № 9–12)
          </p>
          <h1 className="font-serif text-3xl font-semibold text-slate-900 dark:text-slate-100">
            Исторические карты
          </h1>
        </div>
        <button
          type="button"
          onClick={() => jumpToSectionWithTopic('trainer', null, 9)}
          className="px-4 py-2 rounded-md bg-[#1E3A5F] text-white text-sm font-medium"
        >
          Решать блок 9–12 →
        </button>
      </header>

      <div className="flex flex-wrap gap-2">
        {HISTORICAL_MAPS_DATA.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => {
              setSelectedMapId(m.id);
              setZoom(1);
              setActiveMarkerId(null);
            }}
            className={`px-3.5 py-2 rounded-md border text-xs font-medium text-left ${
              m.id === activeMap.id
                ? 'bg-[#8C1D18] text-white border-[#8C1D18]'
                : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200'
            }`}
          >
            {m.title}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
            <span>{activeMap.sourceNote}</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
                className="p-1.5 rounded border border-slate-300 dark:border-slate-700"
                title="Уменьшить"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono tabular-nums px-1">{Math.round(zoom * 100)}%</span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
                className="p-1.5 rounded border border-slate-300 dark:border-slate-700"
                title="Увеличить"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                className="p-1.5 rounded border border-slate-300 dark:border-slate-700"
                title="Сброс масштаба"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="overflow-auto max-h-[65vh] border border-slate-200 dark:border-slate-800 rounded bg-[#F8F5EE]">
            <div className="relative inline-block origin-top-left transition-transform" style={{ transform: `scale(${zoom})` }}>
              <img
                src={activeMap.imageUrl}
                alt={activeMap.title}
                referrerPolicy="no-referrer"
                className="block max-w-full h-auto"
              />
              {activeMap.markers.map((mk) => (
                <button
                  key={mk.id}
                  type="button"
                  onClick={() => setActiveMarkerId(mk.id)}
                  style={{ left: `${mk.xPercent}%`, top: `${mk.yPercent}%` }}
                  className={`-translate-x-1/2 -translate-y-1/2 absolute px-2 py-0.5 rounded text-[11px] font-bold shadow transition-transform hover:scale-110 ${
                    activeMarkerId === mk.id
                      ? 'bg-[#8C1D18] text-white ring-2 ring-white'
                      : 'bg-white/95 text-[#1E3A5F] border border-[#1E3A5F]'
                  }`}
                >
                  <MapPin className="w-3 h-3 inline mr-0.5" />
                  {mk.label}
                </button>
              ))}
            </div>
          </div>

          {activeMarker && (
            <div className="p-3.5 rounded border border-[#1E3A5F]/30 bg-[#1E3A5F]/5 dark:bg-sky-950/30 text-sm space-y-1">
              <div className="font-semibold text-slate-900 dark:text-slate-100">{activeMarker.label}</div>
              <p className="text-xs text-slate-600 dark:text-slate-400">Подсказка: {activeMarker.hint}</p>
              <p className="text-sm font-medium text-emerald-800 dark:text-emerald-300">
                Объект: {activeMarker.answer}
              </p>
            </div>
          )}
        </div>

        <aside className="lg:col-span-4 space-y-4">
          <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-3">
            <h2 className="font-serif text-xl font-semibold text-slate-900 dark:text-slate-100">
              Разбор схемы
            </h2>
            <p className="text-sm text-slate-700 dark:text-slate-300">{activeMap.description}</p>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Основные направления ударов / событий
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                {activeMap.directions.map((d, i) => (
                  <li key={i}>• {d}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Вопросы самопроверки по карте
            </h3>
            {activeMap.questions.map((q, idx) => {
              const key = `${activeMap.id}-${idx}`;
              const shown = revealedAnswers[key];
              return (
                <div key={key} className="text-xs space-y-1 pb-2 border-b last:border-0 border-slate-200 dark:border-slate-800">
                  <p className="font-medium text-slate-900 dark:text-slate-100">{q.question}</p>
                  <button
                    type="button"
                    onClick={() => setRevealedAnswers((r) => ({ ...r, [key]: !shown }))}
                    className="text-[#1E3A5F] dark:text-sky-400 hover:underline"
                  >
                    {shown ? 'Скрыть ответ' : 'Показать ответ'}
                  </button>
                  {shown && (
                    <p className="text-emerald-800 dark:text-emerald-300">
                      <strong>{q.answer}</strong> — {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
};

// ==========================================
// 9. ВЕЛИКАЯ ОТЕЧЕСТВЕННАЯ ВОЙНА (раздел 8)
// ==========================================
export const WW2View: React.FC = () => {
  const { jumpToSectionWithTopic } = useAppStore();
  const ww2Nodes = CODIFIER_DATA.filter((n) => n.sectionCode === '8');

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#8C1D18] dark:text-amber-400 mb-1">
            Раздел 8 кодификатора ФИПИ · Обязательные задания № 8 и № 18
          </p>
          <h1 className="font-serif text-3xl font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2.5">
            <Shield className="w-7 h-7 text-[#8C1D18] dark:text-amber-400" />
            Великая Отечественная война (1941–1945 гг.)
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => jumpToSectionWithTopic('trainer', null, 8)}
            className="px-3.5 py-2 rounded-md bg-[#8C1D18] text-white text-xs font-medium"
          >
            Практика № 8 (изображения) →
          </button>
          <button
            type="button"
            onClick={() => jumpToSectionWithTopic('trainer', null, 18)}
            className="px-3.5 py-2 rounded-md bg-[#1E3A5F] text-white text-xs font-medium"
          >
            Практика № 18 (два источника) →
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {ww2Nodes.map((node) => (
          <article key={node.code} className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono font-bold text-[#8C1D18] dark:text-amber-400">ФИПИ {node.code}</span>
              <span className="text-slate-500 dark:text-slate-400">{node.textbookRef}</span>
            </div>
            <h2 className="font-serif text-xl font-semibold text-slate-900 dark:text-slate-100">{node.title}</h2>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{node.summary}</p>
            <div className="text-xs space-y-1 text-slate-600 dark:text-slate-400">
              {node.chronology.map((ch, idx) => (
                <div key={idx}>
                  <span className="font-mono font-semibold text-slate-900 dark:text-slate-200 mr-1.5">{ch.date}</span>
                  {ch.event}
                </div>
              ))}
            </div>
            <div className="flex gap-3 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
              <button
                type="button"
                onClick={() => jumpToSectionWithTopic('knowledge', node.code)}
                className="inline-flex items-center gap-1 text-[#1E3A5F] dark:text-sky-400 hover:underline font-medium"
              >
                <BookOpen className="w-3.5 h-3.5" />
                Подробно в базе
              </button>
              <button
                type="button"
                onClick={() => jumpToSectionWithTopic('flashcards', node.code)}
                className="text-slate-700 dark:text-slate-300 hover:underline"
              >
                Карточки SM-2 по теме →
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};

// ==========================================
// 10. ВСЕОБЩАЯ ИСТОРИЯ (разделы 5, 11, 12)
// ==========================================
export const WorldHistoryView: React.FC = () => {
  const { jumpToSectionWithTopic } = useAppStore();
  const [section, setSection] = useState<'all' | '5' | '11' | '12'>('all');

  const worldNodes = CODIFIER_DATA.filter(
    (n) => ['5', '11', '12'].includes(n.sectionCode) && (section === 'all' || n.sectionCode === section)
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#8C1D18] dark:text-amber-400 mb-1">
            Разделы 5, 11, 12 кодификатора · Задание № 2 и НОВОЕ задание № 15 ЕГЭ-2027
          </p>
          <h1 className="font-serif text-3xl font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2.5">
            <Globe2 className="w-7 h-7 text-[#1E3A5F] dark:text-sky-400" />
            Всеобщая история
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => jumpToSectionWithTopic('trainer', null, 2)}
            className="px-3.5 py-2 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-medium"
          >
            Практика № 2 (хронология) →
          </button>
          <button
            type="button"
            onClick={() => jumpToSectionWithTopic('trainer', null, 15)}
            className="px-3.5 py-2 rounded-md bg-[#8C1D18] text-white text-xs font-medium"
          >
            Новое задание № 15 (2027) →
          </button>
        </div>
      </header>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'all', label: `Все темы (${CODIFIER_DATA.filter((n) => ['5', '11', '12'].includes(n.sectionCode)).length})` },
          { id: '5', label: 'Раздел 5: Древность – нач. XX в. (20 тем)' },
          { id: '11', label: 'Раздел 11: 1914–1945 гг.' },
          { id: '12', label: 'Раздел 12: 1945–2020-е гг.' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSection(tab.id as 'all' | '5' | '11' | '12')}
            className={`px-3 py-1.5 rounded border text-xs font-medium ${
              section === tab.id
                ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {worldNodes.map((node) => (
          <article key={node.code} className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-2.5">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono font-bold text-[#8C1D18] dark:text-amber-400">{node.code}</span>
              <span className="truncate ml-2">{node.textbookRef}</span>
            </div>
            <h2 className="font-serif text-lg font-semibold text-slate-900 dark:text-slate-100">{node.title}</h2>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{node.summary}</p>
            <div className="flex items-center gap-3 pt-1 text-xs">
              <button
                type="button"
                onClick={() => jumpToSectionWithTopic('knowledge', node.code)}
                className="text-[#1E3A5F] dark:text-sky-400 hover:underline font-medium"
              >
                Открыть тему →
              </button>
              <button
                type="button"
                onClick={() => jumpToSectionWithTopic('flashcards', node.code)}
                className="text-slate-600 dark:text-slate-400 hover:underline"
              >
                Карточки SM-2 →
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
