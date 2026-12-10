import type { Course, Exercise, LanguageCode, Lesson, Unit } from '../../types/course';
import { englishCourse } from './english';
import { spanishCourse } from './spanish';
import { germanCourse } from './german';

export const COURSES: Course[] = [englishCourse, spanishCourse, germanCourse];

export const COURSE_MAP: Record<LanguageCode, Course> = {
  en: englishCourse,
  es: spanishCourse,
  de: germanCourse,
};

export function getCourse(id: LanguageCode): Course {
  return COURSE_MAP[id] ?? englishCourse;
}

export function getLessonById(course: Course, lessonId: string): Lesson | undefined {
  return course.lessons.find((lesson) => lesson.id === lessonId);
}

export function getUnitById(course: Course, unitId: string): Unit | undefined {
  return course.units.find((unit) => unit.id === unitId);
}

export function getExerciseById(
  course: Course,
  lessonId: string,
  exerciseId: string
): { lesson: Lesson; exercise: Exercise } | undefined {
  const lesson = getLessonById(course, lessonId);
  if (!lesson) return undefined;
  const exercise = lesson.exercises.find((ex) => ex.id === exerciseId);
  if (!exercise) return undefined;
  return { lesson, exercise };
}
