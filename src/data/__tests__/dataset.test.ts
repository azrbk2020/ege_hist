import { describe, expect, it } from 'vitest';
import { CODIFIER_BY_CODE, CODIFIER_DATA } from '../codifier';
import { ALL_INITIAL_TASKS, AUTHOR_TASKS_PART_1, AUTHOR_TASKS_PART_2, DEMO_2027_TASKS } from '../allTasks';
import { INITIAL_FLASHCARDS } from '../flashcards';
import { HISTORICAL_MAPS_DATA } from '../mapsData';
import { TIMELINE_EVENTS } from '../timelineData';
import { EXAM_SPEC_2027, FIPI_DISCREPANCIES_2027, METHODOLOGY_GUIDES_2027 } from '../../engine/fipiDiscrepancies';
import { scorePart1Task } from '../../engine/scoring';

describe('Целостность базы данных ЕГЭ-2027 ФИПИ', () => {
  it('содержит все 89 элементов кодификатора 2027 года без дублей кодов', () => {
    expect(CODIFIER_DATA.length).toBe(89);
    const codes = new Set(CODIFIER_DATA.map((n) => n.code));
    expect(codes.size).toBe(89);
    expect(CODIFIER_BY_CODE['8.3']?.title).toContain('Человек и война');
    expect(CODIFIER_BY_CODE['9.4']?.title).toContain('перестройки');
  });

  it('содержит ровно 22 официальных задания Демоверсии 2027 с суммой 43 первичных балла', () => {
    expect(DEMO_2027_TASKS.length).toBe(22);
    const totalMax = DEMO_2027_TASKS.reduce((acc, t) => acc + t.scoring.maxScore, 0);
    expect(totalMax).toBe(43);

    const part1Max = DEMO_2027_TASKS.filter((t) => t.part === 1).reduce((a, t) => a + t.scoring.maxScore, 0);
    const part2Max = DEMO_2027_TASKS.filter((t) => t.part === 2).reduce((a, t) => a + t.scoring.maxScore, 0);
    expect(part1Max).toBe(20);
    expect(part2Max).toBe(23);

    // Все официальные задания Демо-2027 проверены
    expect(DEMO_2027_TASKS.every((t) => t.source === 'fipi_official' && t.verified === 'verified')).toBe(true);
  });

  it('проверяет эталонные ответы всех 12 заданий первой части Демо-2027 на максимальный балл', () => {
    const part1Demo = DEMO_2027_TASKS.filter((t) => t.part === 1);
    for (const task of part1Demo) {
      const res = scorePart1Task(task, task.answerKey);
      expect(res.score).toBe(task.scoring.maxScore);
    }

    // Специальная проверка задания 11 («Немана» и «Неман»)
    const task11 = DEMO_2027_TASKS.find((t) => t.taskNo === 11)!;
    expect(scorePart1Task(task11, 'Неман').score).toBe(1);
    expect(scorePart1Task(task11, 'Немана').score).toBe(1);
  });

  it('содержит не менее 5 авторских заданий для каждой линии 1–12 и задания линии 13–22 с пометкой unverified', () => {
    for (let no = 1; no <= 12; no++) {
      const count = AUTHOR_TASKS_PART_1.filter((t) => t.taskNo === no).length;
      expect(count).toBeGreaterThanOrEqual(5);
    }
    expect(AUTHOR_TASKS_PART_2.length).toBeGreaterThanOrEqual(10);
    expect(AUTHOR_TASKS_PART_1.every((t) => t.verified === 'unverified')).toBe(true);
    expect(AUTHOR_TASKS_PART_2.every((t) => t.verified === 'unverified')).toBe(true);

    const uniqueTaskIds = new Set(ALL_INITIAL_TASKS.map((t) => t.id));
    expect(uniqueTaskIds.size).toBe(ALL_INITIAL_TASKS.length);
  });

  it('содержит более 300 уникальных карточек SM-2, привязанных к кодификатору', () => {
    expect(INITIAL_FLASHCARDS.length).toBeGreaterThanOrEqual(300);
    const ids = new Set(INITIAL_FLASHCARDS.map((c) => c.id));
    expect(ids.size).toBe(INITIAL_FLASHCARDS.length);
  });

  it('содержит 22 спецификации, 22 методических руководства, таблицу расхождений ФИПИ, ленту времени и карты', () => {
    expect(EXAM_SPEC_2027.length).toBe(22);
    expect(METHODOLOGY_GUIDES_2027.length).toBe(22);
    expect(FIPI_DISCREPANCIES_2027.length).toBeGreaterThanOrEqual(5);
    expect(TIMELINE_EVENTS.length).toBeGreaterThanOrEqual(40);
    expect(HISTORICAL_MAPS_DATA.length).toBeGreaterThanOrEqual(3);
  });
});
