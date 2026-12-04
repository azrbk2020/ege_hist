import pdfMake from 'pdfmake/build/pdfmake';
import vfsFonts from 'pdfmake/build/vfs_fonts';
import { Attempt, HomeworkAssignment, Student, Task, Variant } from '../types/ege';

let vfsInitialized = false;
function ensurePdfVfs() {
  if (!vfsInitialized) {
    const pm = pdfMake as unknown as {
      addVirtualFileSystem?: (vfs: Record<string, string>) => void;
      vfs?: Record<string, string>;
    };
    const fontsMap = (vfsFonts as unknown as { pdfMake?: { vfs: Record<string, string> } }).pdfMake?.vfs ?? (vfsFonts as unknown as Record<string, string>);
    if (typeof pm.addVirtualFileSystem === 'function') {
      pm.addVirtualFileSystem(fontsMap);
    } else {
      pm.vfs = fontsMap;
    }
    vfsInitialized = true;
  }
}

function makeFooter() {
  return (currentPage: number, pageCount: number) => ({
    text: `ЕГЭ по истории 2027 — тренажёр репетитора   ·   Стр. ${currentPage} из ${pageCount}`,
    alignment: 'center' as const,
    fontSize: 8,
    color: '#64748B',
    margin: [0, 8, 0, 0] as [number, number, number, number],
  });
}

function buildTaskBlocks(tasks: Task[], includeAnswers: boolean): unknown[] {
  const blocks: unknown[] = [];

  tasks.forEach((task, idx) => {
    blocks.push({
      text: `Задание ${idx + 1} (КИМ № ${task.taskNo} · ${task.level} · макс. ${task.scoring.maxScore} б. · ${task.sourceLabel})`,
      style: 'taskHeader',
      margin: [0, 10, 0, 4],
    });
    blocks.push({ text: task.stem, margin: [0, 0, 0, 6], fontSize: 10.5 });

    if (task.materials?.sourceText) {
      blocks.push({
        text: task.materials.sourceText,
        italics: true,
        fontSize: 9.5,
        color: '#334155',
        margin: [8, 2, 8, 6],
      });
    }
    if (task.materials?.sourceTextB) {
      blocks.push({
        text: task.materials.sourceTextB,
        italics: true,
        fontSize: 9.5,
        color: '#334155',
        margin: [8, 2, 8, 6],
      });
    }

    if (task.materials?.leftColumn && task.materials?.rightColumn) {
      const left = task.materials.leftColumn;
      const right = task.materials.rightColumn;
      const rowsCount = Math.max(left.length, right.length);
      const body: unknown[][] = [
        [
          { text: task.materials.leftColumnTitle ?? 'Позиции', bold: true, fontSize: 9.5 },
          { text: task.materials.rightColumnTitle ?? 'Варианты', bold: true, fontSize: 9.5 },
        ],
      ];
      for (let i = 0; i < rowsCount; i++) {
        body.push([
          { text: left[i] ?? '', fontSize: 9.5 },
          { text: right[i] ?? '', fontSize: 9.5 },
        ]);
      }
      blocks.push({
        table: { widths: ['50%', '50%'], body },
        layout: 'lightHorizontalLines',
        margin: [0, 2, 0, 6],
      });
    }

    if (task.materials?.tableHeaders && task.materials?.tableRows) {
      blocks.push({
        table: {
          widths: ['30%', '45%', '25%'],
          body: [
            task.materials.tableHeaders.map((h) => ({ text: h, bold: true, fontSize: 9.5 })),
            ...task.materials.tableRows.map((r) => r.map((c) => ({ text: c, fontSize: 9.5 }))),
          ],
        },
        margin: [0, 2, 0, 6],
      });
    }

    if (task.materials?.items?.length) {
      blocks.push({
        stack: task.materials.items.map((item) => ({ text: item, fontSize: 9.8, margin: [6, 1, 0, 1] })),
        margin: [0, 2, 0, 6],
      });
    }

    if (task.materials?.imageCaption) {
      blocks.push({
        text: `[Иллюстративный материал: ${task.materials.imageCaption}]`,
        fontSize: 9,
        color: '#475569',
        margin: [0, 2, 0, 6],
      });
    }

    if (task.part === 1) {
      blocks.push({
        text: 'Ответ: ____________________________',
        fontSize: 10,
        margin: [0, 2, 0, 6],
      });
    } else {
      blocks.push({
        text: 'Запишите развёрнутый ответ в бланк ответов № 2.',
        fontSize: 9,
        color: '#64748B',
        margin: [0, 2, 0, 6],
      });
    }

    if (includeAnswers) {
      blocks.push({
        text: `Эталон: ${task.modelAnswer}`,
        fontSize: 9.5,
        bold: true,
        color: '#0F766E',
        margin: [0, 2, 0, 2],
      });
      blocks.push({
        text: `Разбор: ${task.explanation}`,
        fontSize: 9,
        color: '#334155',
        margin: [0, 0, 0, 8],
      });
    }
  });

  return blocks;
}

function downloadDoc(docDef: Record<string, unknown>, filename: string) {
  ensurePdfVfs();
  const pm = pdfMake as unknown as {
    createPdf: (def: Record<string, unknown>) => { download: (name: string) => void };
  };
  pm.createPdf({
    pageSize: 'A4',
    pageMargins: [40, 46, 40, 46],
    defaultStyle: { font: 'Roboto', fontSize: 10.5, lineHeight: 1.3 },
    styles: {
      docTitle: { fontSize: 16, bold: true, color: '#0F172A' },
      docSubtitle: { fontSize: 10, color: '#475569' },
      sectionTitle: { fontSize: 12.5, bold: true, color: '#8C1D18', margin: [0, 12, 0, 6] },
      taskHeader: { fontSize: 10.5, bold: true, color: '#1E3A5F' },
    },
    footer: makeFooter(),
    ...docDef,
  }).download(filename);
}

export function exportVariantToPdf(
  variant: Variant,
  tasks: Task[],
  options: { includeKeys?: boolean; studentName?: string } = {}
) {
  const includeKeys = Boolean(options.includeKeys);
  const content: unknown[] = [
    { text: variant.title, style: 'docTitle' },
    {
      text: `ЕГЭ по истории 2027 · Заданий: ${tasks.length} · Время: ${variant.timeLimit} мин.${
        options.studentName ? ` · Ученик: ${options.studentName}` : ''
      } · Дата: ${new Date().toLocaleDateString('ru-RU')}`,
      style: 'docSubtitle',
      margin: [0, 4, 0, 10],
    },
    ...(variant.filterSummary ? [{ text: `Параметры: ${variant.filterSummary}`, fontSize: 9.5, color: '#475569', margin: [0, 0, 0, 8] }] : []),
    ...buildTaskBlocks(tasks, includeKeys),
  ];

  const suffix = includeKeys ? 'klyuchi' : 'variant';
  downloadDoc({ content }, `ege2027-${suffix}-${Date.now()}.pdf`);
}

export function exportHomeworkToPdf(hw: HomeworkAssignment, tasks: Task[], student?: Student, includeKeys = false) {
  const content: unknown[] = [
    { text: `Домашнее задание: ${hw.title}`, style: 'docTitle' },
    {
      text: `Ученик: ${student?.name ?? 'Индивидуальный план'} · Срок сдачи: ${hw.dueDate} · Коды ФИПИ: ${hw.codifierCodes.join(', ') || 'Комплексно'}`,
      style: 'docSubtitle',
      margin: [0, 4, 0, 12],
    },
    ...buildTaskBlocks(tasks, includeKeys),
  ];
  downloadDoc({ content }, `dz-${hw.title.slice(0, 24).replace(/\s+/g, '_')}.pdf`);
}

export function exportAnswerBlanksToPdf(title = 'Бланк ответов ЕГЭ по истории 2027') {
  const rowsPart1 = Array.from({ length: 12 }, (_, idx) => [
    { text: `№ ${idx + 1}`, bold: true, alignment: 'center' },
    { text: '☐ ☐ ☐ ☐ ☐ ☐ ☐ ☐ ☐ ☐ ☐ ☐ ☐ ☐ ☐ ☐', fontSize: 11, color: '#475569' },
  ]);

  const content: unknown[] = [
    { text: title, style: 'docTitle' },
    { text: 'ФИО участника: _________________________________________   Дата: ____________', margin: [0, 8, 0, 12] },
    { text: 'Бланк ответов № 1 (задания 1–12)', style: 'sectionTitle' },
    {
      table: {
        widths: [50, '*'],
        body: rowsPart1,
      },
      margin: [0, 0, 0, 16],
    },
    { text: 'Бланк ответов № 2 (задания 13–22 с развёрнутым ответом)', style: 'sectionTitle' },
    ...Array.from({ length: 16 }, () => ({
      text: '___________________________________________________________________________________',
      color: '#94A3B8',
      margin: [0, 7, 0, 0],
    })),
  ];

  downloadDoc({ content }, 'ege2027-blanki-1-2.pdf');
}

export function exportStudentReportToPdf(student: Student, attempts: Attempt[], homeworks: HomeworkAssignment[]) {
  const totalScore = attempts.reduce((acc, a) => acc + a.score, 0);
  const totalMax = attempts.reduce((acc, a) => acc + a.maxScore, 0);
  const pct = totalMax > 0 ? Math.round((totalScore / totalMax) * 100) : 0;

  const byTaskNo = new Map<number, { got: number; max: number; count: number }>();
  attempts.forEach((a) => {
    const cur = byTaskNo.get(a.taskNo) ?? { got: 0, max: 0, count: 0 };
    cur.got += a.score;
    cur.max += a.maxScore;
    cur.count += 1;
    byTaskNo.set(a.taskNo, cur);
  });

  const rows = Array.from(byTaskNo.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([taskNo, stat]) => [
      `Задание № ${taskNo}`,
      String(stat.count),
      `${stat.got} / ${stat.max}`,
      `${stat.max > 0 ? Math.round((stat.got / stat.max) * 100) : 0}%`,
    ]);

  const content: unknown[] = [
    { text: `Отчёт о подготовке ученика: ${student.name}`, style: 'docTitle' },
    {
      text: `Цель: ${student.targetScore} баллов · Дата экзамена: ${student.examDate} · Дата отчёта: ${new Date().toLocaleDateString('ru-RU')}`,
      style: 'docSubtitle',
      margin: [0, 4, 0, 12],
    },
    {
      text: `Выполнено заданий: ${attempts.length} · Суммарный первичный балл: ${totalScore} из ${totalMax} (${pct}%)`,
      bold: true,
      margin: [0, 0, 0, 10],
    },
    ...(student.goals ? [{ text: `Учебная цель: ${student.goals}`, margin: [0, 0, 0, 6] }] : []),
    ...(student.notes ? [{ text: `Комментарий преподавателя: ${student.notes}`, margin: [0, 0, 0, 10] }] : []),
    { text: 'Результаты по позициям КИМ 1–22', style: 'sectionTitle' },
    rows.length
      ? {
          table: {
            widths: ['35%', '20%', '25%', '20%'],
            body: [['Позиция КИМ', 'Попыток', 'Первичные баллы', 'Успешность'], ...rows],
          },
        }
      : { text: 'Пока нет зафиксированных попыток выполнения.', color: '#64748B' },
    { text: 'Назначенные домашние задания', style: 'sectionTitle' },
    ...(homeworks.length
      ? homeworks.map((h) => ({
          text: `• ${h.title} (до ${h.dueDate}) — статус: ${h.status}${
            h.score !== undefined ? `, балл: ${h.score}/${h.maxScore ?? ''}` : ''
          }`,
          margin: [0, 2, 0, 2],
        }))
      : [{ text: 'Домашние задания ещё не назначались.', color: '#64748B' }]),
  ];

  downloadDoc({ content }, `otchet-${student.name.replace(/\s+/g, '_')}.pdf`);
}

export function exportOverallAnalyticsPdf(attempts: Attempt[], cardsCount: number, dueCardsCount: number) {
  const totalScore = attempts.reduce((a, b) => a + b.score, 0);
  const totalMax = attempts.reduce((a, b) => a + b.maxScore, 0);
  const accuracy = totalMax > 0 ? Math.round((totalScore / totalMax) * 100) : 0;

  const byCode = new Map<string, { got: number; max: number }>();
  attempts.forEach((a) => {
    a.codifierCodes.forEach((code) => {
      const cur = byCode.get(code) ?? { got: 0, max: 0 };
      cur.got += a.score;
      cur.max += a.maxScore;
      byCode.set(code, cur);
    });
  });

  const weakRows = Array.from(byCode.entries())
    .map(([code, s]) => ({ code, pct: s.max > 0 ? Math.round((s.got / s.max) * 100) : 0, got: s.got, max: s.max }))
    .sort((a, b) => a.pct - b.pct)
    .slice(0, 15)
    .map((r) => [r.code, `${r.got} / ${r.max}`, `${r.pct}%`]);

  const content: unknown[] = [
    { text: 'Сводная статистика подготовки к ЕГЭ по истории 2027', style: 'docTitle' },
    { text: `Сформировано: ${new Date().toLocaleString('ru-RU')}`, style: 'docSubtitle', margin: [0, 4, 0, 12] },
    { text: `Всего решено заданий: ${attempts.length}`, margin: [0, 2, 0, 2] },
    { text: `Набрано баллов: ${totalScore} из ${totalMax} (${accuracy}%)`, margin: [0, 2, 0, 2] },
    { text: `База карточек SM-2: ${cardsCount} шт. (к повторению сегодня: ${dueCardsCount})`, margin: [0, 2, 0, 12] },
    { text: 'Темы кодификатора, требующие повторения (нижние 15)', style: 'sectionTitle' },
    weakRows.length
      ? {
          table: {
            widths: ['30%', '35%', '35%'],
            body: [['Код ФИПИ', 'Баллы', 'Результат'], ...weakRows],
          },
        }
      : { text: 'Недостаточно данных по попыткам.', color: '#64748B' },
  ];

  downloadDoc({ content }, `statistika-ege2027-${new Date().toISOString().slice(0, 10)}.pdf`);
}
