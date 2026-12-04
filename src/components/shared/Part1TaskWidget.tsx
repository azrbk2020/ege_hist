import React, { useEffect, useState } from 'react';
import { Task } from '../../types/ege';
import { SafeImage } from './SafeImage';
import { scorePart1Task, Part1ScoringResult } from '../../engine/scoring';
import { CheckCircle2, XCircle, AlertCircle, RotateCcw } from 'lucide-react';

interface Part1TaskWidgetProps {
  task: Task;
  initialAnswer?: string;
  hideCheckButton?: boolean; // used in mock exam before submission
  showExplanationOnCheck?: boolean;
  onAnswerChange?: (answer: string) => void;
  onChecked?: (result: Part1ScoringResult, answer: string) => void;
}

export const Part1TaskWidget: React.FC<Part1TaskWidgetProps> = ({
  task,
  initialAnswer = '',
  hideCheckButton = false,
  showExplanationOnCheck = true,
  onAnswerChange,
  onChecked,
}) => {
  const [answer, setAnswer] = useState(initialAnswer);
  const [result, setResult] = useState<Part1ScoringResult | null>(null);

  useEffect(() => {
    setAnswer(initialAnswer);
    setResult(null);
  }, [task.id, initialAnswer]);

  const updateAnswer = (next: string) => {
    setAnswer(next);
    onAnswerChange?.(next);
  };

  const handleCheck = () => {
    const res = scorePart1Task(task, answer);
    setResult(res);
    onChecked?.(res, answer);
  };

  const handleReset = () => {
    setAnswer('');
    setResult(null);
    onAnswerChange?.('');
  };

  // Вспомогательная строка букв для соответствий (1, 3, 5, 7 -> АБВГ; 4 -> АБВГДЕ)
  const matchingLetters =
    task.taskNo === 4 ? ['А', 'Б', 'В', 'Г', 'Д', 'Е'] : task.materials?.leftColumn ? ['А', 'Б', 'В', 'Г'] : [];

  const toggleMultiChoiceDigit = (digit: string) => {
    const clean = answer.replace(/[^0-9]/g, '');
    const exists = clean.includes(digit);
    const nextArr = exists ? clean.split('').filter((d) => d !== digit) : [...clean.split(''), digit];
    nextArr.sort();
    updateAnswer(nextArr.join(''));
  };

  const toggleChronologyDigit = (digit: string) => {
    if (answer.includes(digit)) {
      updateAnswer(answer.replace(digit, ''));
    } else if (answer.length < 3) {
      updateAnswer(answer + digit);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-base leading-relaxed text-slate-900 dark:text-slate-100 font-medium">
        {task.stem}
      </p>

      {/* Текст источника */}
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
        </div>
      )}

      {/* Изображение / карта (задания 8–12) */}
      {task.materials?.imageUrl && (
        <SafeImage
          src={task.materials.imageUrl}
          alt={task.materials.imageCaption ?? `Иллюстрация к заданию ${task.taskNo}`}
          caption={task.materials.imageCaption}
        />
      )}

      {/* Два столбца (задания 1, 3, 5, 7) */}
      {task.materials?.leftColumn && task.materials?.rightColumn && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-md bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              {task.materials.leftColumnTitle ?? 'Позиции'}
            </h4>
            <ul className="space-y-1.5 text-sm text-slate-800 dark:text-slate-200">
              {task.materials.leftColumn.map((row, idx) => (
                <li key={idx}>{row}</li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              {task.materials.rightColumnTitle ?? 'Варианты'}
            </h4>
            <ul className="space-y-1.5 text-sm text-slate-800 dark:text-slate-200">
              {task.materials.rightColumn.map((row, idx) => (
                <li key={idx}>{row}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Таблица (задание 4) */}
      {task.materials?.tableHeaders && task.materials?.tableRows && (
        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-md">
          <table className="w-full text-sm text-left border-collapse">
            <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200">
              <tr>
                {task.materials.tableHeaders.map((h, idx) => (
                  <th key={idx} className="p-2.5 font-semibold border-b border-slate-200 dark:border-slate-700">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-950">
              {task.materials.tableRows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="p-2.5 text-slate-800 dark:text-slate-200 align-top">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Список элементов / суждений (задания 2, 4, 6, 12) */}
      {task.materials?.items && (
        <div className="space-y-1.5">
          {task.taskNo === 4 && (
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Пропущенные элементы:
            </p>
          )}
          <div className={task.taskNo === 4 ? 'grid grid-cols-1 sm:grid-cols-2 gap-1.5' : 'space-y-1.5'}>
            {task.materials.items.map((item, idx) => {
              const digit = String(idx + 1);
              const isMulti = task.taskNo === 6 || task.taskNo === 12;
              const isChrono = task.taskNo === 2;
              const active = (isMulti || isChrono) && answer.includes(digit);

              if (isMulti || isChrono) {
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => (isMulti ? toggleMultiChoiceDigit(digit) : toggleChronologyDigit(digit))}
                    className={`w-full text-left p-2.5 rounded-md border text-sm transition-colors ${
                      active
                        ? 'border-[#8C1D18] bg-[#8C1D18]/5 dark:border-amber-500 dark:bg-amber-500/10 text-slate-900 dark:text-slate-100 font-medium'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {item}
                  </button>
                );
              }

              return (
                <div key={idx} className="p-2 rounded bg-slate-50 dark:bg-slate-900/50 text-sm text-slate-800 dark:text-slate-200">
                  {item}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Быстрая сетка по буквам для соответствий (1, 3, 4, 5, 7) */}
      {matchingLetters.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {matchingLetters.map((letter, idx) => (
            <div key={letter} className="flex flex-col items-center">
              <span className="text-xs font-mono font-bold text-slate-500 dark:text-slate-400 mb-1">{letter}</span>
              <input
                type="text"
                maxLength={1}
                value={answer[idx] ?? ''}
                onChange={(e) => {
                  const val = e.target.value.slice(-1);
                  const arr = Array.from({ length: matchingLetters.length }, (_, k) => answer[k] ?? '');
                  arr[idx] = val;
                  updateAnswer(arr.join(''));
                }}
                aria-label={`Позиция ${letter}`}
                className="w-10 h-10 text-center font-mono text-base font-bold rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
              />
            </div>
          ))}
        </div>
      )}

      {/* Основное поле ответа (формат Бланка № 1) */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
        <div className="flex-1">
          <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
            Ответ для бланка № 1 (без пробелов и запятых; слово или последовательность цифр):
          </label>
          <input
            type="text"
            value={answer}
            onChange={(e) => updateAnswer(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !hideCheckButton) handleCheck();
            }}
            placeholder={task.part === 1 && task.type === 'text_gap' ? 'Например: сорок четвёртом' : 'Например: 4315'}
            className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-base text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
          />
        </div>

        {!hideCheckButton && (
          <div className="flex items-end gap-2 pt-4">
            <button
              type="button"
              onClick={handleCheck}
              className="px-4 py-2.5 rounded-md bg-[#1E3A5F] hover:bg-[#162C49] text-white text-sm font-medium transition-colors"
            >
              Проверить ответ
            </button>
            <button
              type="button"
              onClick={handleReset}
              title="Очистить ответ"
              className="p-2.5 rounded-md border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Результат проверки */}
      {result && showExplanationOnCheck && (
        <div
          className={`p-4 rounded-md border text-sm space-y-2 ${
            result.isCorrect
              ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-950 dark:text-emerald-100'
              : result.isPartial
                ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-950 dark:text-amber-100'
                : 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-950 dark:text-rose-100'
          }`}
        >
          <div className="flex items-center justify-between gap-2 font-semibold">
            <span className="inline-flex items-center gap-2">
              {result.isCorrect ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              ) : result.isPartial ? (
                <AlertCircle className="w-4 h-4 text-amber-600" />
              ) : (
                <XCircle className="w-4 h-4 text-rose-600" />
              )}
              {result.feedback}
            </span>
            <span className="font-mono tabular-nums">
              {result.score} / {result.maxScore} б.
            </span>
          </div>
          <p className="text-slate-800 dark:text-slate-200">
            <strong>Эталон:</strong> <span className="font-mono">{task.modelAnswer}</span>
          </p>
          <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{task.explanation}</p>
          {task.commonMistakes && (
            <p className="text-xs text-slate-600 dark:text-slate-400">
              <strong>Типичная ошибка:</strong> {task.commonMistakes}
            </p>
          )}
          {task.textbookRef && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              <strong>Учебник (ФИПИ):</strong> {task.textbookRef}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
