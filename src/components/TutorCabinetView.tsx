import React, { useEffect, useMemo, useState } from 'react';
import { db } from '../db/database';
import { recordTaskAttempt } from '../db/recordAttempt';
import { CODIFIER_DATA, CODIFIER_SECTIONS } from '../data/codifier';
import { METHODOLOGY_GUIDES_2027 } from '../engine/fipiDiscrepancies';
import { scorePart1Task } from '../engine/scoring';
import { isCardDue } from '../engine/sm2';
import {
  exportAnswerBlanksToPdf,
  exportHomeworkToPdf,
  exportOverallAnalyticsPdf,
  exportStudentReportToPdf,
  exportVariantToPdf,
} from '../utils/pdfExport';
import {
  Attempt,
  Card,
  HomeworkAssignment,
  Student,
  Task,
  TaskDifficulty,
  TaskFormatType,
  Variant,
  VerificationStatus,
} from '../types/ege';
import { useAppStore } from '../store/useAppStore';
import {
  Users,
  FileText,
  CheckSquare,
  BarChart3,
  BookMarked,
  ShieldCheck,
  Plus,
  Trash2,
  FileDown,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
} from 'lucide-react';

type CabinetTab = 'students' | 'builder' | 'checker' | 'analytics' | 'methodology' | 'verification';

const TASK_FORMAT_BY_NO: Record<number, TaskFormatType> = {
  1: 'matching',
  2: 'chronology',
  3: 'matching',
  4: 'table_gap',
  5: 'matching',
  6: 'multi_choice',
  7: 'matching',
  8: 'text_gap',
  9: 'text_gap',
  10: 'text_gap',
  11: 'text_gap',
  12: 'multi_choice',
  13: 'source_attr',
  14: 'source_extract',
  15: 'source_world',
  16: 'image_analysis',
  17: 'culture_choice',
  18: 'ww2_sources',
  19: 'causality',
  20: 'concept',
  21: 'comparison',
  22: 'argumentation',
};

const MAX_SCORE_BY_NO: Record<number, number> = {
  1: 2, 2: 1, 3: 2, 4: 3, 5: 2, 6: 2, 7: 2, 8: 1, 9: 1, 10: 1, 11: 1, 12: 2,
  13: 2, 14: 2, 15: 2, 16: 2, 17: 2, 18: 3, 19: 3, 20: 2, 21: 3, 22: 2,
};

export const TutorCabinetView: React.FC = () => {
  const { aiEnabled, pushToast, setActiveStudentId, activeStudentId } = useAppStore();
  const [activeTab, setActiveTab] = useState<CabinetTab>('students');

  const [students, setStudents] = useState<Student[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [variants, setVariants] = useState<Variant[]>([]);
  const [homeworks, setHomeworks] = useState<HomeworkAssignment[]>([]);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [cards, setCards] = useState<Card[]>([]);

  // --- Ученики ---
  const [stName, setStName] = useState('');
  const [stExamDate, setStExamDate] = useState('2027-06-08');
  const [stTargetScore, setStTargetScore] = useState(85);
  const [stEstimate, setStEstimate] = useState(55);
  const [stGoals, setStGoals] = useState('');
  const [stNotes, setStNotes] = useState('');
  const [confirmDeleteStudentId, setConfirmDeleteStudentId] = useState<string | null>(null);

  // --- Конструктор вариантов и ДЗ ---
  const [builderTaskNo, setBuilderTaskNo] = useState<string>('all');
  const [builderSection, setBuilderSection] = useState<string>('all');
  const [builderDifficulty, setBuilderDifficulty] = useState<string>('all');
  const [builderSource, setBuilderSource] = useState<string>('all');
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([]);
  const [variantTitle, setVariantTitle] = useState('Индивидуальный вариант ЕГЭ-2027');
  const [variantTimeLimit, setVariantTimeLimit] = useState(210);
  const [builderStudentId, setBuilderStudentId] = useState<string>('');
  const [hwDueDate, setHwDueDate] = useState('2027-05-15');

  // ИИ-генератор черновиков
  const [aiGenTaskNo, setAiGenTaskNo] = useState<number>(19);
  const [aiGenCode, setAiGenCode] = useState<string>(CODIFIER_DATA[0]?.code ?? '1.1');
  const [aiGenDifficulty, setAiGenDifficulty] = useState<TaskDifficulty>('Повышенный');
  const [aiGenLoading, setAiGenLoading] = useState(false);

  // --- Быстрая проверка ---
  const [checkStudentId, setCheckStudentId] = useState<string>('');
  const [checkSourceType, setCheckSourceType] = useState<'homework' | 'variant'>('homework');
  const [checkTargetId, setCheckTargetId] = useState<string>('');
  const [checkAnswers, setCheckAnswers] = useState<Record<string, string>>({});
  const [checkScores, setCheckScores] = useState<Record<string, number>>({});
  const [checkComments, setCheckComments] = useState<Record<string, string>>({});
  const [overallHwComment, setOverallHwComment] = useState('');

  // --- Аналитика ---
  const [analyticsScope, setAnalyticsScope] = useState<string>('all');

  // --- Методический режим ---
  const [methodTaskNo, setMethodTaskNo] = useState<number>(1);

  // --- Верификация ---
  const [verifFilter, setVerifFilter] = useState<'all' | VerificationStatus>('unverified');
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editStem, setEditStem] = useState('');
  const [editAnswerKey, setEditAnswerKey] = useState('');
  const [editModelAnswer, setEditModelAnswer] = useState('');
  const [editNotes, setEditNotes] = useState('');

  const loadAll = async () => {
    const [st, tk, vr, hw, att, crd] = await Promise.all([
      db.students.toArray(),
      db.tasks.toArray(),
      db.variants.toArray(),
      db.homeworks.toArray(),
      db.attempts.toArray(),
      db.cards.toArray(),
    ]);
    st.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    tk.sort((a, b) => a.taskNo - b.taskNo || a.id.localeCompare(b.id));
    vr.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    hw.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    setStudents(st);
    setTasks(tk);
    setVariants(vr);
    setHomeworks(hw);
    setAttempts(att);
    setCards(crd);

    if (st.length > 0 && !builderStudentId) {
      setBuilderStudentId(st[0].id);
    }
    if (st.length > 0 && !checkStudentId) {
      setCheckStudentId(st[0].id);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const tasksById = useMemo(() => Object.fromEntries(tasks.map((t) => [t.id, t])), [tasks]);
  const studentsById = useMemo(() => Object.fromEntries(students.map((s) => [s.id, s])), [students]);

  // ==========================
  // Ученики CRUD
  // ==========================
  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stName.trim()) {
      pushToast('Укажите имя ученика.', 'error');
      return;
    }
    const student: Student = {
      id: `stu-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: stName.trim(),
      examDate: stExamDate,
      targetScore: Number(stTargetScore) || 80,
      currentEstimate: Number(stEstimate) || 50,
      goals: stGoals.trim(),
      notes: stNotes.trim(),
      createdAt: new Date().toISOString(),
    };
    await db.students.put(student);
    setStName('');
    setStGoals('');
    setStNotes('');
    await loadAll();
    pushToast(`Профиль ученика «${student.name}» создан.`, 'success');
  };

  const handleDeleteStudent = async (id: string) => {
    await db.students.delete(id);
    if (activeStudentId === id) setActiveStudentId('self');
    setConfirmDeleteStudentId(null);
    await loadAll();
    pushToast('Профиль ученика удалён.', 'info');
  };

  // ==========================
  // Конструктор вариантов и ДЗ
  // ==========================
  const filteredBuilderTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (builderTaskNo !== 'all' && t.taskNo !== Number(builderTaskNo)) return false;
      if (builderSection !== 'all' && !t.codifierCodes.some((c) => c.startsWith(`${builderSection}.`))) return false;
      if (builderDifficulty !== 'all' && t.level !== builderDifficulty) return false;
      if (builderSource !== 'all' && t.source !== builderSource) return false;
      return true;
    });
  }, [tasks, builderTaskNo, builderSection, builderDifficulty, builderSource]);

  const toggleSelectTask = (id: string) => {
    setSelectedTaskIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const buildFull22Variant = () => {
    const picked: string[] = [];
    for (let no = 1; no <= 22; no++) {
      const pool = filteredBuilderTasks.filter((t) => t.taskNo === no);
      const fallbackPool = pool.length > 0 ? pool : tasks.filter((t) => t.taskNo === no);
      if (fallbackPool.length > 0) {
        const chosen = fallbackPool[Math.floor(Math.random() * fallbackPool.length)];
        picked.push(chosen.id);
      }
    }
    setSelectedTaskIds(picked);
    pushToast(`Собран полный набор из ${picked.length} заданий (КИМ 1–22).`, 'success');
  };

  const handleSaveVariant = async () => {
    if (selectedTaskIds.length === 0) {
      pushToast('Выберите хотя бы одно задание.', 'error');
      return;
    }
    const variant: Variant = {
      id: `var-${Date.now()}`,
      title: variantTitle.trim() || 'Вариант ЕГЭ-2027',
      taskIds: selectedTaskIds,
      createdAt: new Date().toISOString(),
      timeLimit: Number(variantTimeLimit) || 210,
      studentId: builderStudentId || undefined,
      filterSummary: `Раздел: ${builderSection}, уровень: ${builderDifficulty}`,
    };
    await db.variants.put(variant);
    await loadAll();
    pushToast(`Вариант «${variant.title}» сохранён (${selectedTaskIds.length} зад.).`, 'success');
  };

  const handleAssignHomework = async () => {
    if (selectedTaskIds.length === 0) {
      pushToast('Выберите задания для домашней работы.', 'error');
      return;
    }
    if (!builderStudentId) {
      pushToast('Сначала выберите или создайте ученика во вкладке «Ученики».', 'error');
      return;
    }
    const selectedTasks = selectedTaskIds.map((id) => tasksById[id]).filter(Boolean);
    const codifierCodes = Array.from(new Set(selectedTasks.flatMap((t) => t.codifierCodes)));
    const taskNos = Array.from(new Set(selectedTasks.map((t) => t.taskNo))).sort((a, b) => a - b);

    const hw: HomeworkAssignment = {
      id: `hw-${Date.now()}`,
      studentId: builderStudentId,
      title: variantTitle.trim() || `ДЗ по заданиям ${taskNos.join(', ')}`,
      codifierCodes,
      taskNos,
      taskIds: selectedTaskIds,
      difficulty: builderDifficulty === 'all' ? 'Смешанный' : (builderDifficulty as TaskDifficulty),
      dueDate: hwDueDate,
      status: 'assigned',
      createdAt: new Date().toISOString(),
    };
    await db.homeworks.put(hw);
    await loadAll();
    pushToast(`Домашнее задание назначено ученику (${selectedTasks.length} зад.).`, 'success');
  };

  const handleAiGenerateDraft = async () => {
    setAiGenLoading(true);
    try {
      const node = CODIFIER_DATA.find((n) => n.code === aiGenCode);
      const resp = await fetch('/api/ai/generate-task', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskNo: aiGenTaskNo,
          codifierCode: aiGenCode,
          codifierTitle: node?.title ?? aiGenCode,
          difficulty: aiGenDifficulty,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Ошибка генерации');
      const gen = data.generated ?? {};

      const maxScore = MAX_SCORE_BY_NO[aiGenTaskNo] ?? 2;
      const part = aiGenTaskNo <= 12 ? 1 : 2;
      const newTask: Task = {
        id: `ai-draft-${Date.now()}`,
        examYear: 2027,
        taskNo: aiGenTaskNo,
        part,
        type: TASK_FORMAT_BY_NO[aiGenTaskNo] ?? 'text_gap',
        level: aiGenDifficulty,
        codifierCodes: [aiGenCode],
        stem: String(gen.stem || 'Черновик задания требует редактирования'),
        materials: gen.materials ? { sourceText: String(gen.materials) } : undefined,
        answerKey: String(gen.answerKey || ''),
        acceptedAnswers: gen.answerKey ? [String(gen.answerKey)] : [],
        scoring: {
          maxScore,
          scoringType:
            part === 1
              ? maxScore === 3
                ? 'table_3'
                : maxScore === 2
                  ? aiGenTaskNo === 6 || aiGenTaskNo === 12
                    ? 'multi_choice_2'
                    : 'matching_2'
                  : 'exact_1'
              : maxScore === 3
                ? 'rubric_3'
                : 'rubric_2',
        },
        rubric:
          part === 2
            ? Array.from({ length: maxScore }, (_, i) => ({
                id: `k${i + 1}`,
                label: `Элемент ${i + 1}`,
                maxPoints: 1,
                description: 'Оценивание по критериям ФИПИ-2027 (проверьте эталон перед использованием).',
              }))
            : undefined,
        modelAnswer: String(gen.modelAnswer || gen.answerKey || ''),
        explanation: String(gen.explanation || ''),
        commonMistakes: String(gen.commonMistakes || ''),
        source: 'needs_review',
        sourceLabel: 'Черновик ИИ (требует проверки репетитора)',
        createdAt: new Date().toISOString(),
        verified: 'unverified',
        notes: 'Создано с помощью ИИ-генератора. Перед назначением ученикам обязательно проверьте даты и ключ.',
      };

      await db.tasks.put(newTask);
      await loadAll();
      setSelectedTaskIds((prev) => [...prev, newTask.id]);
      pushToast('Черновик ИИ добавлен в очередь верификации и в текущий набор.', 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Не удалось сгенерировать задание.', 'error');
    } finally {
      setAiGenLoading(false);
    }
  };

  // ==========================
  // Быстрая проверка 1–22
  // ==========================
  const checkTasksList = useMemo(() => {
    if (checkSourceType === 'homework') {
      const hw = homeworks.find((h) => h.id === checkTargetId);
      return hw ? hw.taskIds.map((id) => tasksById[id]).filter(Boolean) : [];
    }
    const v = variants.find((vr) => vr.id === checkTargetId);
    return v ? v.taskIds.map((id) => tasksById[id]).filter(Boolean) : [];
  }, [checkSourceType, checkTargetId, homeworks, variants, tasksById]);

  const handleAutoScoreCheckPart1 = (task: Task) => {
    const ans = checkAnswers[task.id] ?? '';
    const res = scorePart1Task(task, ans);
    setCheckScores((prev) => ({ ...prev, [task.id]: res.score }));
  };

  const handleSaveStudentCheck = async () => {
    if (!checkStudentId) {
      pushToast('Выберите ученика для сохранения оценки.', 'error');
      return;
    }
    if (checkTasksList.length === 0) {
      pushToast('Выберите домашнее задание или вариант для проверки.', 'error');
      return;
    }

    let totalGot = 0;
    let totalMax = 0;

    for (const task of checkTasksList) {
      const ans = checkAnswers[task.id] ?? '';
      let sc = checkScores[task.id];
      if (sc === undefined) {
        sc = task.part === 1 ? scorePart1Task(task, ans).score : 0;
      }
      totalGot += sc;
      totalMax += task.scoring.maxScore;

      await recordTaskAttempt({
        task,
        answer: ans || '(проверено преподавателем)',
        score: sc,
        maxScore: task.scoring.maxScore,
        mode: 'tutor_check',
        studentId: checkStudentId,
        comment: checkComments[task.id] || undefined,
      });
    }

    if (checkSourceType === 'homework' && checkTargetId) {
      await db.homeworks.update(checkTargetId, {
        status: 'checked',
        score: totalGot,
        maxScore: totalMax,
        teacherComment: overallHwComment.trim() || undefined,
      });
    }

    await loadAll();
    pushToast(`Проверка сохранена: ${totalGot} из ${totalMax} первичных баллов.`, 'success');
  };

  // ==========================
  // Аналитика
  // ==========================
  const scopedAttempts = useMemo(() => {
    if (analyticsScope === 'all') return attempts;
    return attempts.filter((a) => a.studentId === analyticsScope);
  }, [attempts, analyticsScope]);

  const analyticsByTaskNo = useMemo(() => {
    const map = new Map<number, { got: number; max: number; count: number }>();
    scopedAttempts.forEach((a) => {
      const cur = map.get(a.taskNo) ?? { got: 0, max: 0, count: 0 };
      cur.got += a.score;
      cur.max += a.maxScore;
      cur.count += 1;
      map.set(a.taskNo, cur);
    });
    return Array.from({ length: 22 }, (_, i) => {
      const no = i + 1;
      const stat = map.get(no);
      const pct = stat && stat.max > 0 ? Math.round((stat.got / stat.max) * 100) : null;
      return { taskNo: no, count: stat?.count ?? 0, got: stat?.got ?? 0, max: stat?.max ?? 0, pct };
    });
  }, [scopedAttempts]);

  const analyticsWeakCodes = useMemo(() => {
    const map = new Map<string, { got: number; max: number; count: number }>();
    scopedAttempts.forEach((a) => {
      a.codifierCodes.forEach((c) => {
        const cur = map.get(c) ?? { got: 0, max: 0, count: 0 };
        cur.got += a.score;
        cur.max += a.maxScore;
        cur.count += 1;
        map.set(c, cur);
      });
    });
    return Array.from(map.entries())
      .map(([code, s]) => ({
        code,
        count: s.count,
        got: s.got,
        max: s.max,
        pct: s.max > 0 ? Math.round((s.got / s.max) * 100) : 0,
      }))
      .sort((a, b) => a.pct - b.pct)
      .slice(0, 12);
  }, [scopedAttempts]);

  // ==========================
  // Очередь верификации
  // ==========================
  const verificationCounts = useMemo(() => {
    return {
      unverified: tasks.filter((t) => t.verified === 'unverified').length,
      needs_review: tasks.filter((t) => t.verified === 'needs_review').length,
      verified: tasks.filter((t) => t.verified === 'verified').length,
    };
  }, [tasks]);

  const verificationTasks = useMemo(() => {
    if (verifFilter === 'all') return tasks;
    return tasks.filter((t) => t.verified === verifFilter);
  }, [tasks, verifFilter]);

  const setTaskVerificationStatus = async (task: Task, status: VerificationStatus) => {
    await db.tasks.update(task.id, {
      verified: status,
      verifiedBy: status === 'verified' ? 'Репетитор' : undefined,
    });
    await loadAll();
    pushToast(`Статус задания ${task.id} обновлён: ${status}.`, 'success');
  };

  const startEditTask = (task: Task) => {
    setEditingTaskId(task.id);
    setEditStem(task.stem);
    setEditAnswerKey(task.answerKey);
    setEditModelAnswer(task.modelAnswer);
    setEditNotes(task.notes ?? '');
  };

  const saveEditTask = async (task: Task) => {
    await db.tasks.update(task.id, {
      stem: editStem,
      answerKey: editAnswerKey,
      acceptedAnswers: Array.from(new Set([editAnswerKey, ...task.acceptedAnswers].filter(Boolean))),
      modelAnswer: editModelAnswer,
      notes: editNotes,
      verified: 'verified',
      verifiedBy: 'Репетитор',
    });
    setEditingTaskId(null);
    await loadAll();
    pushToast('Изменения сохранены и задание отмечено как проверенное.', 'success');
  };

  const activeMethodGuide =
    METHODOLOGY_GUIDES_2027.find((g) => g.taskNo === methodTaskNo) ?? METHODOLOGY_GUIDES_2027[0];

  const TABS: { id: CabinetTab; label: string; icon: React.ReactNode }[] = [
    { id: 'students', label: `Ученики (${students.length})`, icon: <Users className="w-4 h-4" /> },
    { id: 'builder', label: 'Конструктор вариантов и ДЗ', icon: <FileText className="w-4 h-4" /> },
    { id: 'checker', label: 'Быстрая проверка 1–22', icon: <CheckSquare className="w-4 h-4" /> },
    { id: 'analytics', label: 'Аналитика', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'methodology', label: 'Методический режим 1–22', icon: <BookMarked className="w-4 h-4" /> },
    {
      id: 'verification',
      label: `Верификация (${verificationCounts.unverified + verificationCounts.needs_review})`,
      icon: <ShieldCheck className="w-4 h-4" />,
    },
  ];

  return (
    <div className="space-y-6">
      <header className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#8C1D18] dark:text-amber-400 mb-1">
          Инструменты преподавателя · Индивидуальная работа и печать A4
        </p>
        <h1 className="font-serif text-3xl font-semibold text-slate-900 dark:text-slate-100">
          Кабинет репетитора
        </h1>
      </header>

      {/* Вкладки */}
      <nav className="flex flex-wrap border-b border-slate-200 dark:border-slate-800 gap-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              activeTab === t.id
                ? 'border-[#8C1D18] dark:border-amber-400 text-[#8C1D18] dark:text-amber-400'
                : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </nav>

      {/* 1. УЧЕНИКИ */}
      {activeTab === 'students' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleAddStudent}
            className="lg:col-span-5 p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-4 h-fit"
          >
            <h2 className="font-serif text-xl font-semibold text-slate-900 dark:text-slate-100">
              Новый профиль ученика
            </h2>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Имя / фамилия ученика
              </label>
              <input
                type="text"
                value={stName}
                onChange={(e) => setStName(e.target.value)}
                placeholder="Например: Анна Соколова"
                className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Дата ЕГЭ</label>
                <input
                  type="date"
                  value={stExamDate}
                  onChange={(e) => setStExamDate(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Цель (б.)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={stTargetScore}
                  onChange={(e) => setStTargetScore(Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Старт (б.)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={stEstimate}
                  onChange={(e) => setStEstimate(Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono tabular-nums"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Учебные цели</label>
              <input
                type="text"
                value={stGoals}
                onChange={(e) => setStGoals(e.target.value)}
                placeholder="Подтянуть карты (9–12) и аргументацию (21–22)"
                className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Заметки репетитора</label>
              <textarea
                rows={2}
                value={stNotes}
                onChange={(e) => setStNotes(e.target.value)}
                placeholder="Индивидуальный темп, особенности..."
                className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#1E3A5F] hover:bg-[#162C49] text-white text-sm font-medium"
            >
              <Plus className="w-4 h-4" />
              Добавить ученика
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            {students.length === 0 ? (
              <div className="p-8 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-center text-sm text-slate-500 dark:text-slate-400">
                Профили учеников пока не созданы. Добавьте первого ученика слева, чтобы назначать ДЗ, проверять работы и выгружать отчёты PDF.
              </div>
            ) : (
              students.map((st) => {
                const stAttempts = attempts.filter((a) => a.studentId === st.id);
                const stHomeworks = homeworks.filter((h) => h.studentId === st.id);
                const got = stAttempts.reduce((s, a) => s + a.score, 0);
                const max = stAttempts.reduce((s, a) => s + a.maxScore, 0);
                const pct = max > 0 ? Math.round((got / max) * 100) : 0;

                return (
                  <article
                    key={st.id}
                    className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="font-serif text-xl font-semibold text-slate-900 dark:text-slate-100">
                          {st.name}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                          Экзамен: {st.examDate} · Цель: {st.targetScore} б. · Старт: {st.currentEstimate} б.
                        </p>
                      </div>
                      <div className="text-right font-mono tabular-nums">
                        <p className="text-sm font-bold text-[#1E3A5F] dark:text-sky-400">
                          {stAttempts.length} попыток ({pct}%)
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          ДЗ: {stHomeworks.length}
                        </p>
                      </div>
                    </div>

                    {st.goals && <p className="text-sm text-slate-700 dark:text-slate-300">{st.goals}</p>}
                    {st.notes && <p className="text-xs text-slate-500 dark:text-slate-400">{st.notes}</p>}

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => exportStudentReportToPdf(st, stAttempts, stHomeworks)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-900"
                      >
                        <FileDown className="w-3.5 h-3.5" />
                        Отчёт PDF
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setBuilderStudentId(st.id);
                          setActiveTab('builder');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#1E3A5F] text-xs font-medium text-[#1E3A5F] dark:text-sky-400"
                      >
                        Назначить ДЗ
                      </button>

                      {confirmDeleteStudentId === st.id ? (
                        <div className="inline-flex items-center gap-1.5 ml-auto">
                          <button
                            type="button"
                            onClick={() => handleDeleteStudent(st.id)}
                            className="px-2.5 py-1 rounded bg-rose-700 text-white text-xs font-medium"
                          >
                            Подтвердить удаление
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteStudentId(null)}
                            className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 text-xs"
                          >
                            Отмена
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteStudentId(st.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 ml-auto"
                          title="Удалить профиль"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* 2. КОНСТРУКТОР ВАРИАНТОВ И ДЗ */}
      {activeTab === 'builder' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Левая колонка: подбор заданий */}
            <div className="lg:col-span-7 space-y-4">
              <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-serif text-xl font-semibold text-slate-900 dark:text-slate-100">
                    Отбор заданий ({filteredBuilderTasks.length})
                  </h2>
                  <button
                    type="button"
                    onClick={buildFull22Variant}
                    className="px-3 py-1.5 rounded bg-[#8C1D18] hover:bg-[#731612] text-white text-xs font-medium"
                  >
                    Автосборка КИМ 1–22
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <select
                    value={builderTaskNo}
                    onChange={(e) => setBuilderTaskNo(e.target.value)}
                    className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  >
                    <option value="all">Все № (1–22)</option>
                    {Array.from({ length: 22 }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>
                        № {n}
                      </option>
                    ))}
                  </select>

                  <select
                    value={builderSection}
                    onChange={(e) => setBuilderSection(e.target.value)}
                    className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  >
                    <option value="all">Все разделы</option>
                    {CODIFIER_SECTIONS.map((s) => (
                      <option key={s.sectionCode} value={s.sectionCode}>
                        {s.sectionCode}. {s.sectionTitle.slice(0, 26)}
                      </option>
                    ))}
                  </select>

                  <select
                    value={builderDifficulty}
                    onChange={(e) => setBuilderDifficulty(e.target.value)}
                    className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  >
                    <option value="all">Любой уровень</option>
                    <option value="Базовый">Базовый</option>
                    <option value="Повышенный">Повышенный</option>
                    <option value="Высокий">Высокий</option>
                  </select>

                  <select
                    value={builderSource}
                    onChange={(e) => setBuilderSource(e.target.value)}
                    className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  >
                    <option value="all">Все источники</option>
                    <option value="fipi_official">ФИПИ Демо-2027</option>
                    <option value="author">Авторские</option>
                    <option value="needs_review">На проверке / ИИ</option>
                  </select>
                </div>

                <div className="max-h-[420px] overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800">
                  {filteredBuilderTasks.map((t) => {
                    const checked = selectedTaskIds.includes(t.id);
                    return (
                      <label
                        key={t.id}
                        className="flex items-start gap-3 py-2.5 px-1 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-900/50 text-sm"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSelectTask(t.id)}
                          className="mt-1 rounded border-slate-300"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                            <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                              № {t.taskNo}
                            </span>
                            <span>·</span>
                            <span>{t.level}</span>
                            <span>·</span>
                            <span className="font-mono">{t.codifierCodes.join(', ')}</span>
                            <span>·</span>
                            <span>{t.source === 'fipi_official' ? 'ФИПИ' : t.verified === 'verified' ? 'Автор. (пров.)' : 'Требует проверки'}</span>
                          </div>
                          <p className="text-slate-800 dark:text-slate-200 line-clamp-2 mt-0.5">{t.stem}</p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Опциональная генерация черновика ИИ */}
              {aiEnabled && (
                <div className="p-4 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50/40 dark:bg-amber-950/20 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    <Sparkles className="w-4 h-4 text-[#8C1D18] dark:text-amber-400" />
                    Генератор черновика задания (ИИ) — обязательно попадает в Очередь верификации
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <select
                      value={aiGenTaskNo}
                      onChange={(e) => setAiGenTaskNo(Number(e.target.value))}
                      className="px-2.5 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    >
                      {Array.from({ length: 22 }, (_, i) => i + 1).map((n) => (
                        <option key={n} value={n}>
                          КИМ № {n}
                        </option>
                      ))}
                    </select>
                    <select
                      value={aiGenCode}
                      onChange={(e) => setAiGenCode(e.target.value)}
                      className="sm:col-span-2 px-2.5 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    >
                      {CODIFIER_DATA.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.code} · {c.title.slice(0, 42)}
                        </option>
                      ))}
                    </select>
                    <select
                      value={aiGenDifficulty}
                      onChange={(e) => setAiGenDifficulty(e.target.value as TaskDifficulty)}
                      className="px-2.5 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    >
                      <option value="Базовый">Базовый</option>
                      <option value="Повышенный">Повышенный</option>
                      <option value="Высокий">Высокий</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    disabled={aiGenLoading}
                    onClick={handleAiGenerateDraft}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[#8C1D18] hover:bg-[#731612] disabled:opacity-60 text-white text-xs font-medium"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {aiGenLoading ? 'Генерация черновика...' : 'Создать черновик задания'}
                  </button>
                </div>
              )}
            </div>

            {/* Правая колонка: параметры и сохранение */}
            <div className="lg:col-span-5 space-y-4">
              <div className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-xl font-semibold text-slate-900 dark:text-slate-100">
                    Параметры комплекта
                  </h2>
                  <span className="font-mono text-sm font-bold text-[#1E3A5F] dark:text-sky-400 tabular-nums">
                    Выбрано: {selectedTaskIds.length}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Название варианта / домашнего задания
                  </label>
                  <input
                    type="text"
                    value={variantTitle}
                    onChange={(e) => setVariantTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Время (мин.)
                    </label>
                    <input
                      type="number"
                      min={10}
                      max={300}
                      value={variantTimeLimit}
                      onChange={(e) => setVariantTimeLimit(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Срок сдачи ДЗ
                    </label>
                    <input
                      type="date"
                      value={hwDueDate}
                      onChange={(e) => setHwDueDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Ученик (для ДЗ)
                  </label>
                  <select
                    value={builderStudentId}
                    onChange={(e) => setBuilderStudentId(e.target.value)}
                    className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  >
                    <option value="">— Без привязки / общий вариант —</option>
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleSaveVariant}
                    className="px-4 py-2 rounded-md bg-[#1E3A5F] hover:bg-[#162C49] text-white text-sm font-medium"
                  >
                    Сохранить вариант
                  </button>
                  <button
                    type="button"
                    onClick={handleAssignHomework}
                    className="px-4 py-2 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium"
                  >
                    Назначить ДЗ ученику
                  </button>
                </div>

                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => exportAnswerBlanksToPdf()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    Скачать пустые бланки № 1 и 2 (PDF)
                  </button>
                  {selectedTaskIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedTaskIds([])}
                      className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 text-xs text-slate-500"
                    >
                      Очистить выбор
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Сохранённые варианты и ДЗ + экспорт в PDF */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-3">
              <h3 className="font-serif text-lg font-semibold text-slate-900 dark:text-slate-100">
                Сохранённые варианты ({variants.length})
              </h3>
              {variants.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">Варианты ещё не созданы.</p>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {variants.map((v) => {
                    const vTasks = v.taskIds.map((id) => tasksById[id]).filter(Boolean);
                    return (
                      <div key={v.id} className="py-3 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{v.title}</p>
                          <span className="font-mono text-xs text-slate-500 tabular-nums">
                            {vTasks.length} зад. · {v.timeLimit} мин
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              exportVariantToPdf(v, vTasks, {
                                includeKeys: false,
                                studentName: v.studentId ? studentsById[v.studentId]?.name : undefined,
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 text-xs font-medium"
                          >
                            <FileDown className="w-3.5 h-3.5" />
                            PDF ученику
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              exportVariantToPdf(v, vTasks, {
                                includeKeys: true,
                                studentName: v.studentId ? studentsById[v.studentId]?.name : undefined,
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-medium"
                          >
                            <FileDown className="w-3.5 h-3.5" />
                            PDF с ключами
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-3">
              <h3 className="font-serif text-lg font-semibold text-slate-900 dark:text-slate-100">
                Назначенные домашние задания ({homeworks.length})
              </h3>
              {homeworks.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">Домашние задания ещё не назначались.</p>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {homeworks.map((hw) => {
                    const st = studentsById[hw.studentId];
                    const hwTasks = hw.taskIds.map((id) => tasksById[id]).filter(Boolean);
                    return (
                      <div key={hw.id} className="py-3 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{hw.title}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              Ученик: {st?.name ?? 'Удалён'} · Срок: {hw.dueDate} · Статус: {hw.status === 'checked' ? `проверено (${hw.score}/${hw.maxScore} б.)` : 'назначено'}
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => exportHomeworkToPdf(hw, hwTasks, st, false)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 text-xs font-medium"
                          >
                            <FileDown className="w-3.5 h-3.5" />
                            ДЗ (PDF)
                          </button>
                          <button
                            type="button"
                            onClick={() => exportHomeworkToPdf(hw, hwTasks, st, true)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-medium"
                          >
                            <FileDown className="w-3.5 h-3.5" />
                            ДЗ с разбором (PDF)
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setCheckStudentId(hw.studentId);
                              setCheckSourceType('homework');
                              setCheckTargetId(hw.id);
                              setActiveTab('checker');
                            }}
                            className="px-2.5 py-1 rounded bg-[#1E3A5F] text-white text-xs font-medium"
                          >
                            Проверить работу
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* 3. БЫСТРАЯ ПРОВЕРКА 1–22 */}
      {activeTab === 'checker' && (
        <div className="space-y-5">
          <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Ученик</label>
              <select
                value={checkStudentId}
                onChange={(e) => setCheckStudentId(e.target.value)}
                className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              >
                <option value="">Выберите ученика...</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Источник работы</label>
              <select
                value={checkSourceType}
                onChange={(e) => {
                  setCheckSourceType(e.target.value as 'homework' | 'variant');
                  setCheckTargetId('');
                }}
                className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              >
                <option value="homework">Домашнее задание</option>
                <option value="variant">Сохранённый вариант</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {checkSourceType === 'homework' ? 'Выберите ДЗ' : 'Выберите вариант'}
              </label>
              <select
                value={checkTargetId}
                onChange={(e) => setCheckTargetId(e.target.value)}
                className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              >
                <option value="">— Выбрать —</option>
                {(checkSourceType === 'homework' ? homeworks : variants).map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {checkTasksList.length === 0 ? (
            <div className="p-8 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-center text-sm text-slate-500">
              Выберите назначенное ДЗ или сохранённый вариант, чтобы быстро проверить ответы ученика по шкале ФИПИ-2027.
            </div>
          ) : (
            <div className="space-y-4">
              {checkTasksList.map((task, idx) => (
                <article
                  key={task.id}
                  className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 border-b border-slate-200 dark:border-slate-800 pb-2">
                    <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                      {idx + 1}. КИМ № {task.taskNo} (макс. {task.scoring.maxScore} б.)
                    </span>
                    <span className="font-mono text-emerald-700 dark:text-emerald-400">
                      Эталон: {task.part === 1 ? task.answerKey : task.modelAnswer.slice(0, 90) + (task.modelAnswer.length > 90 ? '...' : '')}
                    </span>
                  </div>

                  <p className="text-sm text-slate-800 dark:text-slate-200">{task.stem}</p>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
                    <div className="md:col-span-5">
                      <label className="block text-xs text-slate-500 mb-1">Ответ ученика</label>
                      {task.part === 1 ? (
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={checkAnswers[task.id] ?? ''}
                            onChange={(e) => setCheckAnswers((p) => ({ ...p, [task.id]: e.target.value }))}
                            className="flex-1 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-sm"
                          />
                          <button
                            type="button"
                            onClick={() => handleAutoScoreCheckPart1(task)}
                            className="px-2.5 py-1.5 rounded bg-slate-800 text-white text-xs"
                          >
                            Авто
                          </button>
                        </div>
                      ) : (
                        <textarea
                          rows={2}
                          value={checkAnswers[task.id] ?? ''}
                          onChange={(e) => setCheckAnswers((p) => ({ ...p, [task.id]: e.target.value }))}
                          placeholder="Текст или конспект ответа ученика..."
                          className="w-full p-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                        />
                      )}
                    </div>

                    <div className="md:col-span-3">
                      <label className="block text-xs text-slate-500 mb-1">Балл преподавателя</label>
                      <div className="flex items-center gap-1">
                        {Array.from({ length: task.scoring.maxScore + 1 }, (_, pt) => (
                          <button
                            key={pt}
                            type="button"
                            onClick={() => setCheckScores((p) => ({ ...p, [task.id]: pt }))}
                            className={`px-2.5 py-1.5 rounded text-xs font-mono font-bold border ${
                              (checkScores[task.id] ?? -1) === pt
                                ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                                : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700'
                            }`}
                          >
                            {pt}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="md:col-span-4">
                      <label className="block text-xs text-slate-500 mb-1">Комментарий к заданию</label>
                      <input
                        type="text"
                        value={checkComments[task.id] ?? ''}
                        onChange={(e) => setCheckComments((p) => ({ ...p, [task.id]: e.target.value }))}
                        placeholder="Указать на ошибку или критерий..."
                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                      />
                    </div>
                  </div>
                </article>
              ))}

              <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <input
                  type="text"
                  value={overallHwComment}
                  onChange={(e) => setOverallHwComment(e.target.value)}
                  placeholder="Итоговый комментарий преподавателя к работе..."
                  className="flex-1 px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
                <button
                  type="button"
                  onClick={handleSaveStudentCheck}
                  className="px-5 py-2.5 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium shrink-0"
                >
                  Сохранить результаты проверки
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. АНАЛИТИКА */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <select
              value={analyticsScope}
              onChange={(e) => setAnalyticsScope(e.target.value)}
              className="px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              <option value="all">Все попытки (общая база)</option>
              <option value="self">Личная подготовка репетитора</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  Ученик: {s.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                const due = cards.filter((c) => isCardDue(c)).length;
                exportOverallAnalyticsPdf(scopedAttempts, cards.length, due);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#1E3A5F] text-white text-sm font-medium"
            >
              <FileDown className="w-4 h-4" />
              Выгрузить аналитику PDF
            </button>
          </div>

          <section className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-4">
            <h2 className="font-serif text-xl font-semibold text-slate-900 dark:text-slate-100">
              Статистика по позициям КИМ 1–22 (попыток: {scopedAttempts.length})
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-11 gap-2">
              {analyticsByTaskNo.map((row) => (
                <div
                  key={row.taskNo}
                  className="p-2.5 rounded border border-slate-200 dark:border-slate-800 text-center"
                >
                  <p className="font-mono text-xs text-slate-500">№ {row.taskNo}</p>
                  <p
                    className={`font-mono text-base font-bold tabular-nums mt-0.5 ${
                      row.pct === null
                        ? 'text-slate-400'
                        : row.pct >= 80
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : row.pct >= 50
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-rose-700 dark:text-rose-400'
                    }`}
                  >
                    {row.pct === null ? '—' : `${row.pct}%`}
                  </p>
                  <p className="font-mono text-[11px] text-slate-400 tabular-nums">{row.count} шт.</p>
                </div>
              ))}
            </div>
          </section>

          <section className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-3">
            <h2 className="font-serif text-xl font-semibold text-slate-900 dark:text-slate-100">
              Проблемные темы кодификатора
            </h2>
            {analyticsWeakCodes.length === 0 ? (
              <p className="text-sm text-slate-500">Пока нет данных о попытках в выбранном срезе.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left border-collapse">
                  <thead className="bg-slate-50 dark:bg-slate-900 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="p-2.5 border-b border-slate-200 dark:border-slate-800">Код ФИПИ</th>
                      <th className="p-2.5 border-b border-slate-200 dark:border-slate-800">Тема</th>
                      <th className="p-2.5 border-b border-slate-200 dark:border-slate-800">Баллы</th>
                      <th className="p-2.5 border-b border-slate-200 dark:border-slate-800">Успешность</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {analyticsWeakCodes.map((w) => {
                      const node = CODIFIER_DATA.find((n) => n.code === w.code);
                      return (
                        <tr key={w.code}>
                          <td className="p-2.5 font-mono font-semibold">{w.code}</td>
                          <td className="p-2.5">{node?.title ?? '—'}</td>
                          <td className="p-2.5 font-mono tabular-nums">
                            {w.got} / {w.max}
                          </td>
                          <td className="p-2.5 font-mono font-bold tabular-nums">{w.pct}%</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* 5. МЕТОДИЧЕСКИЙ РЕЖИМ 1–22 */}
      {activeTab === 'methodology' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <aside className="lg:col-span-4 space-y-1 max-h-[540px] overflow-y-auto pr-1">
            {METHODOLOGY_GUIDES_2027.map((guide) => (
              <button
                key={guide.taskNo}
                type="button"
                onClick={() => setMethodTaskNo(guide.taskNo)}
                className={`w-full text-left px-3 py-2 rounded-md border text-sm transition-colors ${
                  methodTaskNo === guide.taskNo
                    ? 'border-[#8C1D18] bg-[#8C1D18]/5 dark:border-amber-500 dark:bg-amber-500/10 font-semibold text-slate-900 dark:text-slate-100'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300'
                }`}
              >
                <span className="font-mono font-bold mr-2">№ {guide.taskNo}</span>
                <span>{guide.title}</span>
              </button>
            ))}
          </aside>

          <article className="lg:col-span-8 p-6 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-5">
            <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
              <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                КИМ № {activeMethodGuide.taskNo} · {activeMethodGuide.level} · макс. {activeMethodGuide.maxScore} б. · ~{activeMethodGuide.recommendedMinutes} мин.
              </p>
              <h2 className="font-serif text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-1">
                {activeMethodGuide.title}
              </h2>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#8C1D18] dark:text-amber-400 mb-2">
                Алгоритм объяснения ученику
              </h3>
              <ol className="list-decimal pl-5 space-y-1 text-sm text-slate-800 dark:text-slate-200">
                {activeMethodGuide.explanationAlgorithm.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#1E3A5F] dark:text-sky-400 mb-2">
                Методика решения и проверки
              </h3>
              <ul className="list-disc pl-5 space-y-1 text-sm text-slate-800 dark:text-slate-200">
                {activeMethodGuide.solvingMethod.map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-rose-700 dark:text-rose-400 mb-2">
                Типичные ошибки выпускников
              </h3>
              <ul className="list-disc pl-5 space-y-1 text-sm text-slate-800 dark:text-slate-200">
                {activeMethodGuide.commonStudentErrors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-md bg-[#FBF9F5] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 text-sm">
              <p>
                <strong>Разобранный образец:</strong> {activeMethodGuide.workedExample}
              </p>
              <p>
                <strong>План мини-урока:</strong> {activeMethodGuide.miniLessonPlan}
              </p>
              <p>
                <strong>Шаблон домашнего задания:</strong> {activeMethodGuide.homeworkTemplate}
              </p>
            </div>
          </article>
        </div>
      )}

      {/* 6. ОЧЕРЕДЬ ВЕРИФИКАЦИИ */}
      {activeTab === 'verification' && (
        <div className="space-y-4">
          <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm text-slate-700 dark:text-slate-300">
              Официальные задания Демо-2027 ФИПИ проверены по первоисточнику. Авторские задания и черновики ИИ отмечены статусом{' '}
              <span className="font-mono font-semibold">unverified</span> до вашей проверки.
            </div>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ['unverified', `Не проверены (${verificationCounts.unverified})`],
                  ['needs_review', `На проверке (${verificationCounts.needs_review})`],
                  ['verified', `Проверены (${verificationCounts.verified})`],
                  ['all', `Все (${tasks.length})`],
                ] as const
              ).map(([status, label]) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setVerifFilter(status)}
                  className={`px-3 py-1.5 rounded text-xs font-medium border ${
                    verifFilter === status
                      ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                      : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {verificationTasks.map((task) => {
              const isEditing = editingTaskId === task.id;
              return (
                <article
                  key={task.id}
                  className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 border-b border-slate-200 dark:border-slate-800 pb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                        {task.id} · КИМ № {task.taskNo}
                      </span>
                      <span>·</span>
                      <span>{task.sourceLabel}</span>
                    </div>
                    <span className="inline-flex items-center gap-1 font-medium">
                      {task.verified === 'verified' ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Проверено
                        </>
                      ) : task.verified === 'needs_review' ? (
                        <>
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600" /> На проверке
                        </>
                      ) : (
                        <>
                          <HelpCircle className="w-3.5 h-3.5 text-slate-500" /> Требует проверки
                        </>
                      )}
                    </span>
                  </div>

                  {isEditing ? (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">Условие задания</label>
                        <textarea
                          rows={3}
                          value={editStem}
                          onChange={(e) => setEditStem(e.target.value)}
                          className="w-full p-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                        />
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-500 mb-1">Краткий ключ (answerKey)</label>
                          <input
                            type="text"
                            value={editAnswerKey}
                            onChange={(e) => setEditAnswerKey(e.target.value)}
                            className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-500 mb-1">Эталон / пояснение</label>
                          <input
                            type="text"
                            value={editModelAnswer}
                            onChange={(e) => setEditModelAnswer(e.target.value)}
                            className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">Заметка методиста</label>
                        <input
                          type="text"
                          value={editNotes}
                          onChange={(e) => setEditNotes(e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                        />
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => saveEditTask(task)}
                          className="px-3 py-1.5 rounded bg-emerald-700 text-white text-xs font-medium"
                        >
                          Сохранить и подтвердить
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingTaskId(null)}
                          className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 text-xs"
                        >
                          Отмена
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p className="text-sm text-slate-800 dark:text-slate-200">{task.stem}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        <strong>Ключ / эталон:</strong> <span className="font-mono">{task.answerKey || task.modelAnswer}</span>
                      </p>
                      {task.notes && <p className="text-xs text-amber-700 dark:text-amber-300">Заметка: {task.notes}</p>}

                      <div className="flex flex-wrap gap-2 pt-1">
                        {task.verified !== 'verified' && (
                          <button
                            type="button"
                            onClick={() => setTaskVerificationStatus(task, 'verified')}
                            className="px-3 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium"
                          >
                            Подтвердить достоверность
                          </button>
                        )}
                        {task.verified !== 'needs_review' && task.source !== 'fipi_official' && (
                          <button
                            type="button"
                            onClick={() => setTaskVerificationStatus(task, 'needs_review')}
                            className="px-3 py-1 rounded border border-amber-400 text-amber-800 dark:text-amber-300 text-xs font-medium"
                          >
                            Отправить на доработку
                          </button>
                        )}
                        {task.source !== 'fipi_official' && (
                          <button
                            type="button"
                            onClick={() => startEditTask(task)}
                            className="px-3 py-1 rounded border border-slate-300 dark:border-slate-700 text-xs font-medium"
                          >
                            Редактировать
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
