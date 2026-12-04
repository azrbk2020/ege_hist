import React from 'react';
import { CheckCircle2, AlertTriangle, HelpCircle } from 'lucide-react';
import { Task } from '../../types/ege';

interface TaskMetaLineProps {
  task: Task;
  indexLabel?: string;
}

export const TaskMetaLine: React.FC<TaskMetaLineProps> = ({ task, indexLabel }) => {
  const verifIcon =
    task.verified === 'verified' ? (
      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
        <CheckCircle2 className="w-3.5 h-3.5" />
        {task.source === 'fipi_official' ? 'ФИПИ 2027' : 'Проверено'}
      </span>
    ) : task.verified === 'needs_review' ? (
      <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-medium">
        <AlertTriangle className="w-3.5 h-3.5" />
        На проверке
      </span>
    ) : (
      <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-400 font-medium">
        <HelpCircle className="w-3.5 h-3.5" />
        Авторское (требует проверки)
      </span>
    );

  return (
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 pb-2.5">
      <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
        {indexLabel ? `${indexLabel} · ` : ''}КИМ № {task.taskNo}
      </span>
      <span>·</span>
      <span>Часть {task.part}</span>
      <span>·</span>
      <span>{task.level}</span>
      <span>·</span>
      <span className="tabular-nums font-medium text-slate-800 dark:text-slate-200">
        макс. {task.scoring.maxScore} б.
      </span>
      {task.codifierCodes.length > 0 && (
        <>
          <span>·</span>
          <span className="font-mono text-slate-700 dark:text-slate-300">
            ФИПИ: {task.codifierCodes.join(', ')}
          </span>
        </>
      )}
      <span>·</span>
      {verifIcon}
    </div>
  );
};
