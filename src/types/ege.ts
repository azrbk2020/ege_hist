import { z } from 'zod';

export type TaskDifficulty = 'Базовый' | 'Повышенный' | 'Высокий';

export type TaskPart = 1 | 2;

export type TaskFormatType =
  | 'matching'         // 1, 3, 5, 7
  | 'chronology'       // 2
  | 'table_gap'        // 4
  | 'multi_choice'     // 6, 12
  | 'text_gap'         // 8, 9, 10, 11
  | 'source_attr'      // 13
  | 'source_extract'   // 14
  | 'source_world'     // 15
  | 'image_analysis'   // 16
  | 'culture_choice'   // 17
  | 'ww2_sources'      // 18
  | 'causality'        // 19
  | 'concept'          // 20
  | 'comparison'       // 21
  | 'argumentation';   // 22

export type SourceCategory = 'fipi_official' | 'author' | 'needs_review';
export type VerificationStatus = 'verified' | 'unverified' | 'needs_review';

export interface RubricCriterion {
  id: string;
  label: string;
  maxPoints: number;
  description: string;
}

export interface TaskScoringRule {
  maxScore: number;
  scoringType:
    | 'exact_1'          // 2, 8, 9, 10, 11
    | 'matching_2'       // 1, 3, 5, 7
    | 'multi_choice_2'   // 6, 12
    | 'table_3'          // 4
    | 'rubric_2'         // 13, 14, 15, 16, 17, 20, 22
    | 'rubric_3';        // 18, 19, 21
}

export interface Task {
  id: string;
  examYear: number;
  taskNo: number; // 1..22
  part: TaskPart;
  type: TaskFormatType;
  level: TaskDifficulty;
  codifierCodes: string[];
  textbookRef?: string;
  stem: string;
  materials?: {
    leftColumnTitle?: string;
    leftColumn?: string[];
    rightColumnTitle?: string;
    rightColumn?: string[];
    items?: string[];
    tableHeaders?: string[];
    tableRows?: string[][];
    sourceText?: string;
    sourceTextB?: string;
    sourceTitle?: string;
    imageUrl?: string;
    imageUrls?: { label: string; url: string }[];
    imageCaption?: string;
  };
  options?: string[];
  answerKey: string;
  acceptedAnswers: string[];
  scoring: TaskScoringRule;
  rubric?: RubricCriterion[];
  modelAnswer: string;
  explanation: string;
  commonMistakes: string;
  source: SourceCategory;
  sourceLabel: string;
  createdAt: string;
  verified: VerificationStatus;
  verifiedBy?: string;
  notes?: string;
}

export interface RepetitionRecord {
  date: string;
  quality: number; // 0..5
  intervalAfter: number;
}

export interface Card {
  id: string;
  front: string;
  back: string;
  explanation: string;
  codifierCodes: string[];
  period: string;
  tags: string[];
  dueDate: string; // ISO date YYYY-MM-DD
  interval: number; // days
  easeFactor: number;
  repetitions: number;
  lapses: number;
  difficulty: number;
  repetitionHistory: RepetitionRecord[];
  source: SourceCategory;
  verified: VerificationStatus;
}

export interface Attempt {
  id: string;
  studentId: string; // 'self' for tutor's own prep
  taskId: string;
  taskNo: number;
  codifierCodes: string[];
  answer: string;
  score: number;
  maxScore: number;
  timeSec: number;
  timestamp: string;
  mode: 'diagnostic' | 'trainer' | 'mock_exam' | 'tutor_check';
  rubricChecks?: Record<string, number>;
  comment?: string;
}

export interface Student {
  id: string;
  name: string;
  examDate: string;
  targetScore: number;
  currentEstimate: number;
  goals: string;
  notes: string;
  createdAt: string;
}

export interface HomeworkAssignment {
  id: string;
  studentId: string;
  title: string;
  codifierCodes: string[];
  taskNos: number[];
  taskIds: string[];
  difficulty: TaskDifficulty | 'Смешанный';
  dueDate: string;
  status: 'assigned' | 'submitted' | 'checked';
  createdAt: string;
  score?: number;
  maxScore?: number;
  teacherComment?: string;
}

export interface Variant {
  id: string;
  title: string;
  taskIds: string[];
  createdAt: string;
  timeLimit: number; // minutes
  studentId?: string;
  filterSummary?: string;
}

export interface CodifierNode {
  code: string;
  sectionCode: string;
  sectionTitle: string;
  title: string;
  level: string;
  textbookRef: string;
  periodGroup: 'russia_ancient_1914' | 'russia_1914_1945' | 'ww2' | 'ussr_1945_1991' | 'rf_1992_2022' | 'world_ancient_1914' | 'world_1914_1945' | 'world_1945_2022';
  summary: string;
  events: string[];
  chronology: { date: string; event: string }[];
  persons: string[];
  concepts: { term: string; definition: string }[];
  causality: string[];
  outcomes: string[];
  culture: string[];
}

export interface KnowledgeEntry {
  id: string;
  category:
    | 'событие'
    | 'персоналия'
    | 'понятие'
    | 'архитектура'
    | 'живопись'
    | 'скульптура'
    | 'литература'
    | 'музыка'
    | 'процесс'
    | 'международные отношения'
    | 'война';
  title: string;
  dateOrPeriod: string;
  country: 'Россия' | 'Зарубежные страны' | 'Россия и мир';
  codifierCodes: string[];
  taskNos: number[];
  description: string;
  significance: string;
  relatedPersons?: string[];
  imageUrl?: string;
  source: SourceCategory;
  verified: VerificationStatus;
  verifiedBy?: string;
  notes?: string;
}

export interface TimelineEvent {
  id: string;
  year: number;
  dateLabel: string;
  title: string;
  country: 'Россия' | 'Зарубежные страны';
  epoch: string;
  codifierCode: string;
  description: string;
  contemporaries?: string[];
}

export interface MapMarker {
  id: string;
  xPercent: number;
  yPercent: number;
  label: string;
  hint: string;
  answer: string;
}

export interface HistoricalMapItem {
  id: string;
  title: string;
  period: string;
  codifierCodes: string[];
  imageUrl: string;
  isAuthenticFipi: boolean;
  sourceNote: string;
  description: string;
  directions: string[];
  markers: MapMarker[];
  questions: {
    question: string;
    answer: string;
    explanation: string;
  }[];
  verified: VerificationStatus;
}

export interface ErrorJournalEntry {
  id: string;
  taskId: string;
  taskNo: number;
  topic: string;
  codifierCodes: string[];
  date: string;
  errorType: string;
  lostPoints: number;
  userAnswer: string;
  correctAnswer: string;
  resolved: boolean;
  cardCreated: boolean;
}

export interface MockExamSession {
  id: string;
  startedAt: string;
  paused: boolean;
  remainingSec: number;
  taskIds: string[];
  answers: Record<string, string>;
  part2Scores: Record<string, Record<string, number>>;
  finished: boolean;
  finishedAt?: string;
  totalScore?: number;
  maxScore?: number;
}

export interface MethodologyGuide {
  taskNo: number;
  title: string;
  maxScore: number;
  level: TaskDifficulty;
  recommendedMinutes: number;
  explanationAlgorithm: string[];
  solvingMethod: string[];
  commonStudentErrors: string[];
  workedExample: string;
  miniLessonPlan: string;
  homeworkTemplate: string;
}

export interface ScoreConversionRow {
  primary: number;
  secondary: number | null;
}

export interface AppSettings {
  theme: 'light' | 'dark';
  aiEnabled: boolean;
  diagnosticCompleted: boolean;
  scoreScaleConfigured: boolean;
  scoreConversionTable: ScoreConversionRow[];
  tutorName: string;
}

export const BackupDataSchema = z.object({
  version: z.number(),
  exportedAt: z.string(),
  tasks: z.array(z.any()).optional(),
  cards: z.array(z.any()).optional(),
  attempts: z.array(z.any()).optional(),
  students: z.array(z.any()).optional(),
  variants: z.array(z.any()).optional(),
  homeworks: z.array(z.any()).optional(),
  errorJournal: z.array(z.any()).optional(),
  settings: z.any().optional(),
});
