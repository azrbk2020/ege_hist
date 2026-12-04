import 'dotenv/config';
import express from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '1mb' }));

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('Ключ GEMINI_API_KEY не настроен на сервере. Добавьте его в Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const explainSchema = z.object({
  mode: z.enum(['concept', 'error', 'summary', 'part2_help']),
  topic: z.string().min(1).max(2000),
  context: z.string().max(6000).optional(),
  userAnswer: z.string().max(4000).optional(),
  correctAnswer: z.string().max(2000).optional(),
  codifierCode: z.string().max(32).optional(),
});

const evaluatePart2Schema = z.object({
  taskNo: z.number().int().min(13).max(22),
  stem: z.string().min(1).max(4000),
  materials: z.string().max(8000).optional(),
  rubricSummary: z.string().max(4000).optional(),
  modelAnswer: z.string().max(4000).optional(),
  maxScore: z.number().int().min(1).max(3),
  userAnswer: z.string().min(1).max(8000),
});

const generateTaskSchema = z.object({
  taskNo: z.number().int().min(1).max(22),
  codifierCode: z.string().min(1).max(32),
  codifierTitle: z.string().min(1).max(500),
  difficulty: z.enum(['Базовый', 'Повышенный', 'Высокий']),
});

app.get('/api/ai/status', (_req, res) => {
  const configured = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');
  res.json({ configured });
});

app.post('/api/ai/explain', async (req, res) => {
  try {
    const parsed = explainSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Некорректные параметры запроса.', details: parsed.error.flatten() });
    }
    const { mode, topic, context, userAnswer, correctAnswer, codifierCode } = parsed.data;
    const ai = getGeminiClient();

    const modeInstructions: Record<string, string> = {
      concept: 'Дай строгое академическое объяснение исторического понятия в контексте ЕГЭ по истории 2027 года: определение (родовое понятие + видовые признаки), хронологические рамки и 2 достоверных исторических факта.',
      error: 'Разбери допущенную ошибку строго по историческим фактам и критериям ФИПИ ЕГЭ-2027. Объясни, почему ответ неверный, и какой алгоритм поможет избежать ошибки.',
      summary: 'Составь структурированный учебный конспект по теме кодификатора ФИПИ ЕГЭ-2027: ключевые события и даты, персоналии, понятия, причинно-следственные связи и итоги.',
      part2_help: 'Помоги выстроить структуру развёрнутого ответа для задания второй части ЕГЭ-2027 по критериям ФИПИ без домыслов.',
    };

    const promptParts = [
      modeInstructions[mode],
      codifierCode ? `Код кодификатора ФИПИ: ${codifierCode}` : '',
      `Тема / задание: ${topic}`,
      context ? `Материалы / контекст: ${context}` : '',
      userAnswer ? `Ответ учащегося: ${userAnswer}` : '',
      correctAnswer ? `Эталонный ответ: ${correctAnswer}` : '',
    ].filter(Boolean).join('\n\n');

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: promptParts,
      config: {
        systemInstruction: 'Ты — методист и эксперт ЕГЭ по истории (ФГОС, кодификатор и спецификация ФИПИ 2027 года). Отвечай на русском языке, строго академически, без вымышленных дат, имён, названий документов и номеров параграфов. Если каких-то фактов недостаточно, прямо укажи на это.',
      },
    });

    res.json({ text: response.text ?? '' });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Ошибка обращения к сервису ИИ.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/ai/evaluate-part2', async (req, res) => {
  try {
    const parsed = evaluatePart2Schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Некорректные данные ответа для проверки.', details: parsed.error.flatten() });
    }
    const { taskNo, stem, materials, rubricSummary, modelAnswer, maxScore, userAnswer } = parsed.data;
    const ai = getGeminiClient();

    const prompt = [
      `Задание № ${taskNo} ЕГЭ по истории 2027 (максимальный первичный балл: ${maxScore}).`,
      `Условие задания:\n${stem}`,
      materials ? `Материалы источника:\n${materials}` : '',
      rubricSummary ? `Критерии оценивания ФИПИ:\n${rubricSummary}` : '',
      modelAnswer ? `Эталонный ответ:\n${modelAnswer}` : '',
      `Ответ ученика для предварительной проверки:\n${userAnswer}`,
    ].filter(Boolean).join('\n\n');

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction: 'Ты проводишь ПРЕДВАРИТЕЛЬНУЮ учебную оценку развёрнутого ответа по критериям ФИПИ ЕГЭ по истории 2027 года. Разбирай каждый элемент критерия отдельно, указывай фактические ошибки, объясняй, что засчитано, а что нет. Никогда не придумывай исторические факты и прямо подчеркивай, что оценка предварительная, а не официальный балл предметной комиссии.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            estimatedScore: { type: Type.INTEGER, description: 'Предварительный первичный балл от 0 до maxScore' },
            maxScore: { type: Type.INTEGER, description: 'Максимальный первичный балл за задание' },
            disclaimer: { type: Type.STRING, description: 'Напоминание о том, что это предварительная оценка, а не официальный экспертный балл' },
            criteriaBreakdown: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  criterion: { type: Type.STRING },
                  credited: { type: Type.BOOLEAN },
                  comment: { type: Type.STRING },
                },
              },
            },
            factualErrors: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            recommendations: { type: Type.STRING },
          },
        },
      },
    });

    const raw = (response.text ?? '{}').trim();
    const evaluation = JSON.parse(raw);
    res.json({ evaluation });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Ошибка предварительной оценки ответа.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/ai/generate-task', async (req, res) => {
  try {
    const parsed = generateTaskSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Некорректные параметры генерации задания.' });
    }
    const { taskNo, codifierCode, codifierTitle, difficulty } = parsed.data;
    const ai = getGeminiClient();

    const prompt = `Составь 1 авторское тренировочное задание в формате ЕГЭ по истории 2027 года для позиции № ${taskNo}, уровень сложности: ${difficulty}, элемент кодификатора ${codifierCode} («${codifierTitle}»). Используй только достоверные исторические факты. Для заданий на соответствие или выбор ответов обязательно укажи точный ключ answerKey без пробелов.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction: 'Ты — методист ЕГЭ по истории. Создаёшь строго структурированные задания формата ФИПИ 2027 года. Не придумывай несуществующие даты, имена, документы и параграфы учебников. Все сгенерированные материалы подлежат проверке преподавателем.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            stem: { type: Type.STRING, description: 'Полная формулировка задания в стиле КИМ ЕГЭ 2027' },
            materials: { type: Type.STRING, description: 'Дополнительные материалы, таблица, столбцы или отрывок текста, если применимо' },
            answerKey: { type: Type.STRING, description: 'Точный эталонный краткий ответ (для 1-12) или ключевой тезис (для 13-22)' },
            explanation: { type: Type.STRING, description: 'Подробный разбор и историческое обоснование' },
            modelAnswer: { type: Type.STRING, description: 'Эталонный развёрнутый ответ или пояснение к ответу' },
            commonMistakes: { type: Type.STRING, description: 'Типичные ошибки выпускников' },
          },
        },
      },
    });

    const raw = (response.text ?? '{}').trim();
    const generated = JSON.parse(raw);
    res.json({ generated });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Ошибка генерации задания.';
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: disableHmr ? false : { server: httpServer },
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
