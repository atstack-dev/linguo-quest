import type { LanguageCode } from '../types/course';

export interface PlacementQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  unlockTargetLessonIndex: number; // lesson index in course unlocked if answered correctly
}

export const PLACEMENT_TESTS: Record<LanguageCode, PlacementQuestion[]> = {
  en: [
    {
      id: 'en-p1',
      prompt: 'Как сказать «Вода, пожалуйста»?',
      options: ['Water, please', 'Bread, morning', 'Friend, hello', 'Coffee, thank'],
      correctIndex: 0,
      unlockTargetLessonIndex: 3, // unlocks Unit 2 start
    },
    {
      id: 'en-p2',
      prompt: 'Переведите: «Where is the train station?»',
      options: ['Сколько стоит билет?', 'Где находится вокзал?', 'Когда вылетает самолёт?', 'Отель слева'],
      correctIndex: 1,
      unlockTargetLessonIndex: 6, // unlocks Unit 3 start
    },
    {
      id: 'en-p3',
      prompt: 'Выберите верную фразу: «Вчера я слушал музыку»',
      options: ['Yesterday I listen to music', 'Yesterday I listened to music', 'Tomorrow I listened music', 'I am always music'],
      correctIndex: 1,
      unlockTargetLessonIndex: 9, // unlocks Unit 4 start
    },
    {
      id: 'en-p4',
      prompt: 'Что значит «Can I pay by card?»?',
      options: ['Можно оплатить картой?', 'Где ближайшая аптека?', 'Сегодня есть скидка?', 'Я позвоню завтра'],
      correctIndex: 0,
      unlockTargetLessonIndex: 10,
    },
  ],
  es: [
    {
      id: 'es-p1',
      prompt: 'Как сказать «Большое спасибо» по-испански?',
      options: ['Buenos días', 'Muchas gracias', 'Por favor', 'Hasta mañana'],
      correctIndex: 1,
      unlockTargetLessonIndex: 3,
    },
    {
      id: 'es-p2',
      prompt: 'Что означает «La cuenta, por favor»?',
      options: ['Меню, пожалуйста', 'Счёт, пожалуйста', 'Где вокзал?', 'Отель справа'],
      correctIndex: 1,
      unlockTargetLessonIndex: 6,
    },
    {
      id: 'es-p3',
      prompt: 'Переведите: «Me encanta viajar»',
      options: ['Мне нужна помощь', 'Я обожаю путешествовать', 'Я читаю книгу', 'Вчера был хороший день'],
      correctIndex: 1,
      unlockTargetLessonIndex: 9,
    },
    {
      id: 'es-p4',
      prompt: 'Что значит «¿Hay descuento hoy?»?',
      options: ['Сегодня есть скидка?', 'Где аптека?', 'Можно картой?', 'Я скоро приду'],
      correctIndex: 0,
      unlockTargetLessonIndex: 10,
    },
  ],
  de: [
    {
      id: 'de-p1',
      prompt: 'Как переводится «Guten Morgen»?',
      options: ['Добрый вечер', 'Доброе утро', 'До завтра', 'Большое спасибо'],
      correctIndex: 1,
      unlockTargetLessonIndex: 3,
    },
    {
      id: 'de-p2',
      prompt: 'Что означает «Die Rechnung, bitte»?',
      options: ['Меню, пожалуйста', 'Счёт, пожалуйста', 'Билет до вокзала', 'Поверните налево'],
      correctIndex: 1,
      unlockTargetLessonIndex: 6,
    },
    {
      id: 'de-p3',
      prompt: 'Переведите: «Ich verstehe alles»',
      options: ['Мне нужна помощь', 'Я всё понимаю', 'Я говорю быстро', 'Я очень рад'],
      correctIndex: 1,
      unlockTargetLessonIndex: 9,
    },
    {
      id: 'de-p4',
      prompt: 'Как сказать «Можно оплатить картой?»?',
      options: ['Wo ist die Apotheke?', 'Kann ich mit Karte zahlen?', 'Ich muss mich ausruhen', 'Bis bald!'],
      correctIndex: 1,
      unlockTargetLessonIndex: 10,
    },
  ],
};
