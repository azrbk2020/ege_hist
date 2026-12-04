import { Task } from '../types/ege';
import { DEMO_2027_TASKS } from './demo2027Tasks';
import { AUTHOR_TASKS_PART_1 } from './authorTasksPart1';
import { AUTHOR_TASKS_PART_2 } from './authorTasksPart2';

export const ALL_INITIAL_TASKS: Task[] = [
  ...DEMO_2027_TASKS,
  ...AUTHOR_TASKS_PART_1,
  ...AUTHOR_TASKS_PART_2,
];

export { DEMO_2027_TASKS, AUTHOR_TASKS_PART_1, AUTHOR_TASKS_PART_2 };
