export type LessonSeed = {
  title: string;
  summary: string;
  body: string;
  practice: string;
  isPreview: boolean;
};

export type ChapterSeed = {
  title: string;
  lessons?: LessonSeed[];
};

export type ModuleSeed = {
  title: string;
  description: string;
  chapters: ChapterSeed[];
};

export type CourseSeed = {
  slug: string;
  title: string;
  shortDescription: string;
  description: string;
  category: "Subject Course" | "Exam Preparation";
  subject: string;
  exam: string;
  language: string;
  audience: string;
  thumbnailUrl: string;
  thumbnailAlt: string;
  pricePaise: number;
  syllabusVerified: boolean;
  validityDays: number;
  featured: boolean;
  sortOrder: number;
  objectives: string[];
  outcomes: string[];
  syllabus: string;
  syllabusNote: string;
  features: string[];
  lecturesInfo: string;
  materialsInfo: string;
  testsInfo: string;
  liveInfo: string;
  metaTitle: string;
  metaDescription: string;
  modules: ModuleSeed[];
};

export type QuestionSeed = {
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  subject: string;
};

export type TestSeed = {
  courseSlug: string | null;
  title: string;
  description: string;
  kind: "topic" | "subject" | "mock" | "previous_year" | "quiz";
  subject: string;
  durationMinutes: number;
  marksCorrect: number;
  negativeMarks: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  questions: QuestionSeed[];
};

export type FaqSeed = {
  courseSlug: string | null;
  question: string;
  answer: string;
};

export type ArticleSeed = {
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  category: string;
  authorName: string;
  coverUrl: string;
  coverAlt: string;
  metaDescription: string;
};
