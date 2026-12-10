export type LanguageCode = 'en' | 'es' | 'de';

export type UnitColor = 'emerald' | 'sky' | 'violet' | 'amber' | 'rose';

export interface BaseExercise {
  id: string;
  explanation: string;
  tip?: string;
}

export interface ChoiceExercise extends BaseExercise {
  type: 'choice';
  badge?: string;
  prompt: string;
  promptSub?: string;
  speechText?: string;
  options: string[];
  correctIndex: number;
}

export interface BuildExercise extends BaseExercise {
  type: 'build';
  badge?: string;
  direction: 'to-target' | 'to-ru';
  prompt: string;
  speechText?: string;
  tiles: string[];
  acceptedAnswers: string[];
}

export interface MatchPair {
  id: string;
  target: string;
  ru: string;
}

export interface MatchExercise extends BaseExercise {
  type: 'match';
  badge?: string;
  prompt: string;
  pairs: MatchPair[];
}

export interface ListenExercise extends BaseExercise {
  type: 'listen';
  badge?: string;
  prompt: string;
  speechText: string;
  phoneticHint: string;
  mode: 'choice' | 'build';
  options?: string[];
  correctIndex?: number;
  tiles?: string[];
  acceptedAnswers?: string[];
}

export interface TypeExercise extends BaseExercise {
  type: 'type';
  badge?: string;
  prompt: string;
  sentenceBefore?: string;
  sentenceAfter?: string;
  speechText?: string;
  acceptedAnswers: string[];
  placeholder?: string;
  quickChars?: string[];
}

export interface DialogueExercise extends BaseExercise {
  type: 'dialogue';
  badge?: string;
  contextTitle: string;
  speakerA: string;
  lineA: string;
  lineATranslation: string;
  speakerB: string;
  lineBBefore: string;
  lineBAfter: string;
  options: string[];
  correctIndex: number;
  fullLineBSpeech: string;
}

export type Exercise =
  | ChoiceExercise
  | BuildExercise
  | MatchExercise
  | ListenExercise
  | TypeExercise
  | DialogueExercise;

export interface VocabItem {
  id: string;
  term: string;
  translation: string;
  transcription?: string;
  example?: string;
  exampleRu?: string;
  unitId: string;
}

export interface GuidebookPoint {
  target: string;
  ru: string;
  note?: string;
}

export interface Unit {
  id: string;
  number: number;
  title: string;
  description: string;
  color: UnitColor;
  guidebook: {
    summary: string;
    points: GuidebookPoint[];
  };
}

export interface Lesson {
  id: string;
  unitId: string;
  title: string;
  subtitle: string;
  icon: string;
  xpReward: number;
  vocabIds: string[];
  exercises: Exercise[];
}

export interface StoryStep {
  id: string;
  speaker?: string;
  avatar?: string;
  text: string;
  translation: string;
  question?: {
    prompt: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
}

export interface Story {
  id: string;
  courseId: LanguageCode;
  title: string;
  subtitle: string;
  icon: string;
  xpReward: number;
  gemsReward: number;
  steps: StoryStep[];
}

export interface Course {
  id: LanguageCode;
  name: string;
  nativeName: string;
  flag: string;
  speechLang: string;
  tagline: string;
  units: Unit[];
  lessons: Lesson[];
  vocab: VocabItem[];
}
