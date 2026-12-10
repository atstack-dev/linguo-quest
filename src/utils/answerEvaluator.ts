import type { Exercise } from '../types/course';

export interface EvaluationResult {
  isCorrect: boolean;
  expectedDisplay: string;
  hintNote?: string;
}

export function normalizeText(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[¡¿.,!?;:«»"'`’‘„“()—–-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function stripDiacritics(input: string): string {
  return input
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ё/g, 'е');
}

export function evaluateTextAnswers(userText: string, acceptedAnswers: string[]): EvaluationResult {
  const normUser = normalizeText(userText);
  const expectedDisplay = acceptedAnswers[0] ?? '';

  if (!normUser) {
    return { isCorrect: false, expectedDisplay };
  }

  for (const candidate of acceptedAnswers) {
    if (normalizeText(candidate) === normUser) {
      return { isCorrect: true, expectedDisplay };
    }
  }

  const foldedUser = stripDiacritics(normUser);
  for (const candidate of acceptedAnswers) {
    if (stripDiacritics(normalizeText(candidate)) === foldedUser) {
      return {
        isCorrect: true,
        expectedDisplay,
        hintNote: `Почти идеально! Обратите внимание на написание: «${candidate}»`,
      };
    }
  }

  return { isCorrect: false, expectedDisplay };
}

export function evaluateExerciseAnswer(
  exercise: Exercise,
  payload: {
    selectedIndex?: number | null;
    builtTokens?: string[];
    typedText?: string;
    matchedAll?: boolean;
  }
): EvaluationResult {
  switch (exercise.type) {
    case 'choice': {
      const idx = payload.selectedIndex ?? -1;
      const expectedDisplay = exercise.options[exercise.correctIndex] ?? '';
      return {
        isCorrect: idx === exercise.correctIndex,
        expectedDisplay,
      };
    }
    case 'dialogue': {
      const idx = payload.selectedIndex ?? -1;
      const expectedDisplay = exercise.options[exercise.correctIndex] ?? '';
      return {
        isCorrect: idx === exercise.correctIndex,
        expectedDisplay,
      };
    }
    case 'build': {
      const joined = (payload.builtTokens ?? []).join(' ');
      return evaluateTextAnswers(joined, exercise.acceptedAnswers);
    }
    case 'listen': {
      if (exercise.mode === 'choice') {
        const idx = payload.selectedIndex ?? -1;
        const correctIdx = exercise.correctIndex ?? 0;
        const expectedDisplay = exercise.options?.[correctIdx] ?? exercise.speechText;
        return {
          isCorrect: idx === correctIdx,
          expectedDisplay,
        };
      }
      const joined = (payload.builtTokens ?? []).join(' ');
      return evaluateTextAnswers(joined, exercise.acceptedAnswers ?? [exercise.speechText]);
    }
    case 'type': {
      return evaluateTextAnswers(payload.typedText ?? '', exercise.acceptedAnswers);
    }
    case 'match': {
      return {
        isCorrect: Boolean(payload.matchedAll),
        expectedDisplay: exercise.pairs.map((p) => `${p.target} — ${p.ru}`).join(', '),
      };
    }
  }
}
