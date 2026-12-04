import React, { useEffect, useState } from 'react';
import { Task } from '../../types/ege';
import { SafeImage } from './SafeImage';
import { CheckSquare, Eye, Sparkles, AlertTriangle } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';

interface Part2AnswerFormProps {
  task: Task;
  initialAnswer?: string;
  initialRubricChecks?: Record<string, number>;
  hideGradingInExam?: boolean;
  onAnswerChange?: (combinedAnswer: string) => void;
  onSaveEvaluation?: (combinedAnswer: string, score: number, rubricChecks: Record<string, number>) => void;
}

export const Part2AnswerForm: React.FC<Part2AnswerFormProps> = ({
  task,
  initialAnswer = '',
  initialRubricChecks = {},
  hideGradingInExam = false,
  onAnswerChange,
  onSaveEvaluation,
}) => {
  const { aiEnabled } = useAppStore();

  // Специализированные поля по официальной структуре заданий 19, 20, 21, 22 ФИПИ-2027
  const [f19a, setF19a] = useState('');
  const [f19b, setF19b] = useState('');
  const [f19c, setF19c] = useState('');

  const [f20q1, setF20q1] = useState('');
  const [f20q2, setF20q2] = useState('');

  const [f21Thesis, setF21Thesis] = useState('');
  const [f21Just1, setF21Just1] = useState('');
  const [f21Just2, setF21Just2] = useState('');

  const [f22Arg1, setF22Arg1] = useState('');
  const [f22Arg2, setF22Arg2] = useState('');

  const [freeText, setFreeText] = useState(initialAnswer);
  const [showKey, setShowKey] = useState(false);
  const [rubricScores, setRubricScores] = useState<Record<string, number>>(initialRubricChecks);
  const [savedFlag, setSavedFlag] = useState(false);

  // Предварительная оценка ИИ (если ИИ включён)
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<{
    estimatedScore: number;
    maxScore: number;
    disclaimer: string;
    criteriaBreakdown?: { criterion: string; credited: boolean; comment: string }[];
    factualErrors?: string[];
    recommendations?: string;
  } | null>(null);

  useEffect(() => {
    setFreeText(initialAnswer);
    setRubricScores(initialRubricChecks);
    setShowKey(false);
    setSavedFlag(false);
    setAiResult(null);
    setAiError(null);
    setF19a('');
    setF19b('');
    setF19c('');
    setF20q1('');
    setF20q2('');
    setF21Thesis('');
    setF21Just1('');
    setF21Just2('');
    setF22Arg1('');
    setF22Arg2('');
  }, [task.id]);

  const getCombinedAnswer = (): string => {
    if (task.taskNo === 19) {
      if (f19a || f19b || f19c) {
        return `а) ${f19a.trim()}\nб) ${f19b.trim()}\nв) ${f19c.trim()}`;
      }
      return freeText;
    }
    if (task.taskNo === 20) {
      if (f20q1 || f20q2) {
        return `1) ${f20q1.trim()}\n2) ${f20q2.trim()}`;
      }
      return freeText;
    }
    if (task.taskNo === 21) {
      if (f21Thesis || f21Just1 || f21Just2) {
        return `Тезис: ${f21Thesis.trim()}\nОбоснование 1: ${f21Just1.trim()}\nОбоснование 2: ${f21Just2.trim()}`;
      }
      return freeText;
    }
    if (task.taskNo === 22) {
      if (f22Arg1 || f22Arg2) {
        return `Аргумент 1: ${f22Arg1.trim()}\nАргумент 2: ${f22Arg2.trim()}`;
      }
      return freeText;
    }
    return freeText;
  };

  useEffect(() => {
    onAnswerChange?.(getCombinedAnswer());
  }, [f19a, f19b, f19c, f20q1, f20q2, f21Thesis, f21Just1, f21Just2, f22Arg1, f22Arg2, freeText]);

  const totalRubricScore = Math.min(
    task.scoring.maxScore,
    Object.values(rubricScores).reduce((sum, v) => sum + (Number(v) || 0), 0)
  );

  // Проверка независимости фактов в задании 22 (эвристическая подсказка)
  const arg22OverlapWarning =
    task.taskNo === 22 &&
    f22Arg1.trim().length > 15 &&
    f22Arg2.trim().length > 15 &&
    (() => {
      const words1 = new Set(
        f22Arg1
          .toLowerCase()
          .split(/[^а-яё0-9]+/)
          .filter((w) => w.length >= 6)
      );
      const common = f22Arg2
        .toLowerCase()
        .split(/[^а-яё0-9]+/)
        .filter((w) => w.length >= 6 && words1.has(w));
      return common.length >= 4;
    })();

  const handleSaveScore = () => {
    const combined = getCombinedAnswer();
    onSaveEvaluation?.(combined, totalRubricScore, rubricScores);
    setSavedFlag(true);
  };

  const handleAiCheck = async () => {
    const combined = getCombinedAnswer().trim();
    if (!combined) {
      setAiError('Сначала введите текст ответа для предварительной оценки.');
      return;
    }
    setAiLoading(true);
    setAiError(null);
    try {
      const resp = await fetch('/api/ai/evaluate-part2', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskNo: task.taskNo,
          stem: task.stem,
          materials: [task.materials?.sourceText, task.materials?.sourceTextB].filter(Boolean).join('\n\n'),
          rubricSummary: task.rubric?.map((r) => `${r.label}: ${r.description}`).join('\n'),
          modelAnswer: task.modelAnswer,
          maxScore: task.scoring.maxScore,
          userAnswer: combined,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Ошибка ИИ-проверки');
      setAiResult(data.evaluation);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Сервис ИИ недоступен (проверьте сеть или ключ GEMINI_API_KEY).');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-base leading-relaxed text-slate-900 dark:text-slate-100 font-medium">
        {task.stem}
      </p>

      {/* Материалы источников */}
      {task.materials?.sourceText && (
        <div className="p-4 rounded-md bg-[#FBF9F5] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
          {task.materials.sourceTitle && (
            <p className="text-xs font-semibold uppercase tracking-wider text-[#8C1D18] dark:text-amber-400">
              {task.materials.sourceTitle}
            </p>
          )}
          <blockquote className="text-sm leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-line font-serif">
            {task.materials.sourceText}
          </blockquote>
          {task.materials.sourceTextB && (
            <blockquote className="pt-3 border-t border-slate-200 dark:border-slate-800 text-sm leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-line font-serif">
              {task.materials.sourceTextB}
            </blockquote>
          )}
        </div>
      )}

      {/* Одиночное изображение (задание 16) */}
      {task.materials?.imageUrl && (
        <SafeImage
          src={task.materials.imageUrl}
          alt={task.materials.imageCaption ?? `Изображение к заданию ${task.taskNo}`}
          caption={task.materials.imageCaption}
        />
      )}

      {/* Сетка из 4 памятников культуры (задание 17) */}
      {task.materials?.imageUrls && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {task.materials.imageUrls.map((item, idx) => (
            <div key={idx} className="p-2 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Памятник {idx + 1}
              </p>
              <SafeImage src={item.url} alt={item.label} className="h-52 w-full object-contain" />
            </div>
          ))}
        </div>
      )}

      {/* Специализированные пошаговые формы (задания 19, 20, 21, 22 по ФИПИ-2027) */}
      {task.taskNo === 19 ? (
        <div className="space-y-3 p-4 rounded-md bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Форма ответа задания № 19 (строгий порядок ФИПИ 2027: а → б → в)
          </p>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              а) Причина / предпосылка (с опорой на исторические факты):
            </label>
            <textarea
              rows={2}
              value={f19a}
              onChange={(e) => setF19a(e.target.value)}
              className="w-full p-2.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              placeholder="Укажите конкретную предпосылку..."
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              б) Следствие:
            </label>
            <textarea
              rows={2}
              value={f19b}
              onChange={(e) => setF19b(e.target.value)}
              className="w-full p-2.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              placeholder="Укажите конкретное следствие..."
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              в) Влияние на дальнейшие процессы / внешнюю политику:
            </label>
            <textarea
              rows={2}
              value={f19c}
              onChange={(e) => setF19c(e.target.value)}
              className="w-full p-2.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              placeholder="Укажите конкретное влияние и итоги..."
            />
          </div>
        </div>
      ) : task.taskNo === 20 ? (
        <div className="space-y-3 p-4 rounded-md bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Форма ответа задания № 20 (обновлённый формат 2027 г.: два ответа на вопросы к понятию)
          </p>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              1) Ответ на первый вопрос:
            </label>
            <textarea
              rows={2}
              value={f20q1}
              onChange={(e) => setF20q1(e.target.value)}
              className="w-full p-2.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              2) Ответ на второй вопрос:
            </label>
            <textarea
              rows={2}
              value={f20q2}
              onChange={(e) => setF20q2(e.target.value)}
              className="w-full p-2.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>
      ) : task.taskNo === 21 ? (
        <div className="space-y-3 p-4 rounded-md bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Форма ответа задания № 21 (Тезис + 2 парных обоснования)
          </p>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Тезис (один общий признак сходства или различия):
            </label>
            <textarea
              rows={2}
              value={f21Thesis}
              onChange={(e) => setF21Thesis(e.target.value)}
              className="w-full p-2.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              placeholder="В оба сравниваемых периода..."
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Обоснование 1 (факты для ОБОИХ периодов):
            </label>
            <textarea
              rows={2}
              value={f21Just1}
              onChange={(e) => setF21Just1(e.target.value)}
              className="w-full p-2.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Обоснование 2 (другие факты для ОБОИХ периодов):
            </label>
            <textarea
              rows={2}
              value={f21Just2}
              onChange={(e) => setF21Just2(e.target.value)}
              className="w-full p-2.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>
      ) : task.taskNo === 22 ? (
        <div className="space-y-3 p-4 rounded-md bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Форма ответа задания № 22 (строго история России, макс. 2 балла, без повтора фактов)
          </p>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Аргумент 1 (факт по истории России + объяснение связи с тезисом):
            </label>
            <textarea
              rows={3}
              value={f22Arg1}
              onChange={(e) => setF22Arg1(e.target.value)}
              className="w-full p-2.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Аргумент 2 (другой независимый факт + связь с тезисом):
            </label>
            <textarea
              rows={3}
              value={f22Arg2}
              onChange={(e) => setF22Arg2(e.target.value)}
              className="w-full p-2.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          {arg22OverlapWarning && (
            <p className="flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-400">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              Обнаружены повторяющиеся ключевые слова между Аргументом 1 и Аргументом 2. По критериям ФИПИ-2027 повтор фактов во втором аргументе обнуляет его.
            </p>
          )}
        </div>
      ) : (
        <div>
          <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
            Ваш развёрнутый ответ (бланк № 2):
          </label>
          <textarea
            rows={4}
            value={freeText}
            onChange={(e) => setFreeText(e.target.value)}
            placeholder="Запишите пронумерованные элементы ответа..."
            className="w-full p-3 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
          />
        </div>
      )}

      {!hideGradingInExam && (
        <div className="space-y-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowKey((s) => !s)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Eye className="w-4 h-4" />
              {showKey ? 'Скрыть критерии и эталон' : 'Открыть критерии ФИПИ и самооценку'}
            </button>

            {aiEnabled && (
              <button
                type="button"
                onClick={handleAiCheck}
                disabled={aiLoading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#8C1D18] hover:bg-[#731612] disabled:opacity-60 text-white text-sm font-medium"
              >
                <Sparkles className="w-4 h-4" />
                {aiLoading ? 'Анализ ответа...' : 'Предварительная ИИ-проверка'}
              </button>
            )}
          </div>

          {aiError && (
            <p className="text-xs text-rose-600 dark:text-rose-400">{aiError}</p>
          )}

          {aiResult && (
            <div className="p-4 rounded-md border border-amber-300 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/20 space-y-2 text-sm">
              <div className="flex items-center justify-between font-semibold text-slate-900 dark:text-slate-100">
                <span>Предварительная ИИ-оценка</span>
                <span className="font-mono tabular-nums">
                  {aiResult.estimatedScore} / {aiResult.maxScore} б.
                </span>
              </div>
              <p className="text-xs text-amber-800 dark:text-amber-300">{aiResult.disclaimer}</p>
              {aiResult.criteriaBreakdown?.map((item, i) => (
                <div key={i} className="text-xs text-slate-800 dark:text-slate-200">
                  <strong>{item.credited ? '✓' : '✕'} {item.criterion}:</strong> {item.comment}
                </div>
              ))}
              {aiResult.factualErrors && aiResult.factualErrors.length > 0 && (
                <div className="text-xs text-rose-700 dark:text-rose-300">
                  <strong>Возможные неточности:</strong> {aiResult.factualErrors.join('; ')}
                </div>
              )}
              {aiResult.recommendations && (
                <p className="text-xs text-slate-700 dark:text-slate-300">{aiResult.recommendations}</p>
              )}
            </div>
          )}

          {showKey && (
            <div className="p-4 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-4">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-1">
                  Эталонный ответ ФИПИ
                </h4>
                <p className="text-sm whitespace-pre-line text-slate-900 dark:text-slate-100">{task.modelAnswer}</p>
              </div>

              <div className="text-sm text-slate-700 dark:text-slate-300 space-y-1">
                <p><strong>Пояснение:</strong> {task.explanation}</p>
                {task.commonMistakes && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    <strong>Типичные ошибки:</strong> {task.commonMistakes}
                  </p>
                )}
              </div>

              {/* Чек-лист критериев */}
              {task.rubric && task.rubric.length > 0 && (
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      Самооценка по критериям (макс. {task.scoring.maxScore} б.)
                    </span>
                    <span className="font-mono font-bold text-sm tabular-nums text-[#1E3A5F] dark:text-sky-400">
                      Выставлено: {totalRubricScore} / {task.scoring.maxScore} б.
                    </span>
                  </div>
                  {task.rubric.map((crit) => {
                    const current = rubricScores[crit.id] ?? 0;
                    return (
                      <div
                        key={crit.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded bg-slate-50 dark:bg-slate-900 text-sm"
                      >
                        <div>
                          <p className="font-medium text-slate-900 dark:text-slate-100">{crit.label}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{crit.description}</p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {Array.from({ length: crit.maxPoints + 1 }, (_, pt) => (
                            <button
                              key={pt}
                              type="button"
                              onClick={() => {
                                setRubricScores((prev) => ({ ...prev, [crit.id]: pt }));
                                setSavedFlag(false);
                              }}
                              className={`px-2.5 py-1 rounded text-xs font-mono font-semibold border ${
                                current === pt
                                  ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                                  : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                              }`}
                            >
                              {pt} б.
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {savedFlag ? 'Балл сохранён в статистику (при потере баллов — добавлено в Журнал ошибок).' : 'Отметьте баллы по критериям и сохраните.'}
                    </span>
                    <button
                      type="button"
                      onClick={handleSaveScore}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium"
                    >
                      <CheckSquare className="w-4 h-4" />
                      Сохранить результат ({totalRubricScore} б.)
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
