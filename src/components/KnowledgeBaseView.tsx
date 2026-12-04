import React, { useEffect, useMemo, useState } from 'react';
import { CODIFIER_DATA, CODIFIER_SECTIONS } from '../data/codifier';
import { KNOWLEDGE_BASE_ENTRIES } from '../data/knowledgeBase';
import { useAppStore } from '../store/useAppStore';
import { Search, Sparkles, BookOpen, Layers } from 'lucide-react';

export const KnowledgeBaseView: React.FC = () => {
  const { filterCodifierCode, setFilterCodifierCode, jumpToSectionWithTopic, aiEnabled, openAiDrawer } = useAppStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSection, setSelectedSection] = useState<string>('all');
  const [activeCode, setActiveCode] = useState<string>(filterCodifierCode ?? CODIFIER_DATA[0].code);

  useEffect(() => {
    if (filterCodifierCode) {
      setActiveCode(filterCodifierCode);
    }
  }, [filterCodifierCode]);

  const filteredNodes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CODIFIER_DATA.filter((node) => {
      if (selectedSection !== 'all' && node.sectionCode !== selectedSection) return false;
      if (!q) return true;
      return (
        node.code.toLowerCase().includes(q) ||
        node.title.toLowerCase().includes(q) ||
        node.summary.toLowerCase().includes(q) ||
        node.persons.some((p) => p.toLowerCase().includes(q)) ||
        node.concepts.some((c) => c.term.toLowerCase().includes(q))
      );
    });
  }, [searchQuery, selectedSection]);

  const activeNode = useMemo(
    () => CODIFIER_DATA.find((n) => n.code === activeCode) ?? filteredNodes[0] ?? CODIFIER_DATA[0],
    [activeCode, filteredNodes]
  );

  const relatedKbEntries = useMemo(
    () => KNOWLEDGE_BASE_ENTRIES.filter((k) => k.codifierCodes.includes(activeNode.code)),
    [activeNode.code]
  );

  return (
    <div className="space-y-6">
      <header className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#8C1D18] dark:text-amber-400 mb-1">
          Официальный кодификатор ФИПИ ЕГЭ 2027 · Все {CODIFIER_DATA.length} тем
        </p>
        <h1 className="font-serif text-3xl font-semibold text-slate-900 dark:text-slate-100">
          Историческая база знаний
        </h1>
      </header>

      {/* Поиск и раздел */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Поиск по теме, дате, персоналии или термину (например: Суворов, полюдье, 8.2)..."
            className="w-full pl-9 pr-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          />
        </div>
        <select
          value={selectedSection}
          onChange={(e) => setSelectedSection(e.target.value)}
          aria-label="Раздел кодификатора"
          className="px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
        >
          <option value="all">Все разделы (1–5, 7–12)</option>
          {CODIFIER_SECTIONS.map((sec) => (
            <option key={sec.sectionCode} value={sec.sectionCode}>
              {sec.sectionCode}. {sec.sectionTitle}
            </option>
          ))}
        </select>
      </div>

      {/* Двухколоночное дерево кодификатора + карточка темы */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-4 max-h-[68vh] overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 divide-y divide-slate-200 dark:divide-slate-800">
          {filteredNodes.map((node) => {
            const isSelected = node.code === activeNode.code;
            return (
              <button
                key={node.code}
                type="button"
                onClick={() => {
                  setActiveCode(node.code);
                  setFilterCodifierCode(node.code);
                }}
                className={`w-full text-left p-3 transition-colors ${
                  isSelected
                    ? 'bg-[#1E3A5F]/10 dark:bg-sky-950/50 text-slate-900 dark:text-slate-100 font-medium'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-0.5">
                  <span className="font-mono font-bold text-[#8C1D18] dark:text-amber-400">{node.code}</span>
                  <span className="truncate ml-2">{node.sectionCode}. {node.sectionTitle.slice(0, 22)}</span>
                </div>
                <p className="text-xs leading-snug line-clamp-2">{node.title}</p>
              </button>
            );
          })}
          {filteredNodes.length === 0 && (
            <div className="p-4 text-xs text-slate-500 dark:text-slate-400">Совпадений не найдено.</div>
          )}
        </aside>

        <article className="lg:col-span-8 p-6 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <p className="text-xs font-mono text-[#8C1D18] dark:text-amber-400 font-semibold">
                Кодификатор ФИПИ {activeNode.code} · {activeNode.sectionTitle} · {activeNode.level}
              </p>
              <h2 className="font-serif text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-1">
                {activeNode.title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{activeNode.textbookRef}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => jumpToSectionWithTopic('trainer', activeNode.code)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#1E3A5F] text-white text-xs font-medium"
              >
                <BookOpen className="w-3.5 h-3.5" />
                Решать задания
              </button>
              <button
                type="button"
                onClick={() => jumpToSectionWithTopic('flashcards', activeNode.code)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 text-xs font-medium"
              >
                <Layers className="w-3.5 h-3.5" />
                Карточки SM-2
              </button>
              {aiEnabled && (
                <button
                  type="button"
                  onClick={() =>
                    openAiDrawer({
                      mode: 'summary',
                      topic: `${activeNode.code} ${activeNode.title}`,
                      context: activeNode.summary,
                      codifierCode: activeNode.code,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#8C1D18]/40 text-[#8C1D18] dark:text-amber-400 text-xs font-medium"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Конспект ИИ
                </button>
              )}
            </div>
          </div>

          <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">{activeNode.summary}</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Хронология и ключевые даты
              </h3>
              <ul className="space-y-1.5 text-sm">
                {activeNode.chronology.map((ch, i) => (
                  <li key={i} className="text-slate-800 dark:text-slate-200">
                    <span className="font-mono font-semibold text-[#8C1D18] dark:text-amber-400 mr-2">{ch.date}</span>
                    {ch.event}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Ключевые персоналии
              </h3>
              <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                {activeNode.persons.join(' · ')}
              </p>

              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mt-4 mb-2">
                Культура и памятники эпохи
              </h3>
              <ul className="space-y-1 text-sm text-slate-700 dark:text-slate-300">
                {activeNode.culture.map((c, i) => (
                  <li key={i}>• {c}</li>
                ))}
              </ul>
            </div>
          </div>

          {activeNode.concepts.length > 0 && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Исторические понятия темы (для задания № 20)
              </h3>
              <div className="space-y-2">
                {activeNode.concepts.map((c, i) => (
                  <div key={i} className="p-3 rounded bg-slate-50 dark:bg-slate-900 text-sm">
                    <strong className="text-slate-900 dark:text-slate-100">{c.term}:</strong>{' '}
                    <span className="text-slate-700 dark:text-slate-300">{c.definition}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-200 dark:border-slate-800 text-sm">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Причинно-следственные связи (№ 19)
              </h3>
              {activeNode.causality.map((line, i) => (
                <p key={i} className="text-slate-700 dark:text-slate-300">{line}</p>
              ))}
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Историческое значение и итоги
              </h3>
              {activeNode.outcomes.map((line, i) => (
                <p key={i} className="text-slate-700 dark:text-slate-300">{line}</p>
              ))}
            </div>
          </div>

          {relatedKbEntries.length > 0 && (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Связанные материалы базы знаний
              </h3>
              {relatedKbEntries.map((kb) => (
                <div key={kb.id} className="p-3 rounded border border-slate-200 dark:border-slate-800 text-sm">
                  <div className="font-semibold text-slate-900 dark:text-slate-100">
                    {kb.title} <span className="font-normal text-xs text-slate-500">({kb.dateOrPeriod})</span>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-300 mt-1">{kb.description}</p>
                </div>
              ))}
            </div>
          )}
        </article>
      </div>
    </div>
  );
};
