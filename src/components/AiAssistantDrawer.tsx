import React, { useEffect, useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { X, Sparkles, Send } from 'lucide-react';

export const AiAssistantDrawer: React.FC = () => {
  const { aiEnabled, aiDrawerOpen, aiDrawerContext, closeAiDrawer } = useAppStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [answerText, setAnswerText] = useState<string>('');
  const [customPrompt, setCustomPrompt] = useState<string>('');

  const runExplain = async (topicOverride?: string) => {
    if (!aiDrawerContext) return;
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch('/api/ai/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: aiDrawerContext.mode,
          topic: topicOverride || aiDrawerContext.topic,
          context: aiDrawerContext.context,
          codifierCode: aiDrawerContext.codifierCode,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Не удалось получить ответ от ИИ-помощника');
      setAnswerText(data.text ?? '');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Сервис ИИ недоступен в офлайне или не настроен GEMINI_API_KEY на сервере.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (aiDrawerOpen && aiEnabled && aiDrawerContext) {
      setAnswerText('');
      setCustomPrompt('');
      runExplain();
    }
  }, [aiDrawerOpen, aiDrawerContext?.topic, aiDrawerContext?.mode]);

  if (!aiDrawerOpen || !aiEnabled || !aiDrawerContext) return null;

  const modeLabels: Record<string, string> = {
    concept: 'Объяснение понятия',
    error: 'Разбор ошибки по критериям ФИПИ',
    summary: 'Учебный конспект по теме',
    part2_help: 'Методика задания части 2',
  };

  const handleFollowUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customPrompt.trim()) return;
    runExplain(`${aiDrawerContext.topic}\nДополнительный вопрос репетитора: ${customPrompt.trim()}`);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[1px]">
      <aside className="w-full max-w-lg bg-[#FBF9F5] dark:bg-slate-950 border-l border-slate-200 dark:border-slate-800 h-full flex flex-col shadow-2xl">
        <header className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#8C1D18] dark:text-amber-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              {modeLabels[aiDrawerContext.mode] ?? 'ИИ-консультация'}
            </p>
            <h2 className="font-serif text-lg font-semibold text-slate-900 dark:text-slate-100 line-clamp-1">
              {aiDrawerContext.topic}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeAiDrawer}
            aria-label="Закрыть панель ИИ"
            className="p-2 rounded-md text-slate-500 hover:bg-slate-200/60 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="p-3 rounded-md bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
            Ответ ИИ носит справочно-методический характер. Обязательно сверяйте факты, даты и формулировки с кодификатором ФИПИ-2027 и официальными учебниками.
          </div>

          {loading && (
            <p className="text-sm text-slate-600 dark:text-slate-400">Формулируется академический разбор...</p>
          )}

          {error && (
            <div className="p-3 rounded-md bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {answerText && (
            <div className="text-sm leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-line">
              {answerText}
            </div>
          )}
        </div>

        <form onSubmit={handleFollowUp} className="p-4 border-t border-slate-200 dark:border-slate-800 flex gap-2">
          <input
            type="text"
            value={customPrompt}
            onChange={(e) => setCustomPrompt(e.target.value)}
            placeholder="Уточняющий вопрос по теме..."
            className="flex-1 px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#1E3A5F] text-white text-sm font-medium disabled:opacity-60"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </aside>
    </div>
  );
};
