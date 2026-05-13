// ============================================================
// Core Types for PolyglotReader App
// ============================================================

export type SupportedLanguage = 'en' | 'ja' | 'ko' | 'zh';

export interface Book {
  id: string;
  title: string;
  author?: string;
  filePath: string;
  fileType: 'pdf' | 'epub';
  language: SupportedLanguage;
  coverImage?: string;
  totalPages?: number;
  currentPage: number;
  currentCfi?: string; // EPUB CFI position
  lastOpened: number;
  addedAt: number;
  fileSize: number;
}

export interface VocabularyWord {
  id: string;
  word: string;
  reading?: string;       // Furigana for Japanese, Pinyin for Chinese
  definition: string;
  context: string;        // The sentence where the word was found
  language: SupportedLanguage;
  bookId: string;
  bookTitle: string;
  pageNumber?: number;
  addedAt: number;
  reviewCount: number;
  masteryLevel: 0 | 1 | 2 | 3 | 4 | 5; // 0=new, 5=mastered
  nextReviewAt?: number;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  bookId?: string;
  bookTitle?: string;
  pageNumber?: number;
  selectedText?: string;
  createdAt: number;
  updatedAt: number;
  color: string;
  tags: string[];
}

export interface DraftEntry {
  id: string;
  content: string;
  createdAt: number;
  updatedAt: number;
}

export interface Exercise {
  id: string;
  type: 'multiple_choice' | 'fill_blank' | 'context_usage' | 'translation';
  question: string;
  options?: string[];
  correctAnswer: string;
  explanation: string;
  vocabulary?: VocabularyWord;
  bookId?: string;
  language: SupportedLanguage;
  difficulty: 'easy' | 'medium' | 'hard';
  createdAt: number;
  userAnswer?: string;
  isCorrect?: boolean;
}

export interface ExerciseSession {
  id: string;
  exercises: Exercise[];
  score: number;
  totalQuestions: number;
  completedAt?: number;
  startedAt: number;
  bookId?: string;
}

export interface AIAnalysis {
  id: string;
  selectedText: string;
  language: SupportedLanguage;
  translation?: string;
  grammar?: string;
  culturalNotes?: string;
  pronunciation?: string;
  relatedWords?: string[];
  examples?: string[];
  bookId: string;
  pageNumber?: number;
  createdAt: number;
}

export interface ReadingProgress {
  bookId: string;
  currentPage: number;
  currentCfi?: string;
  percentage: number;
  lastReadAt: number;
}

export interface AppSettings {
  theme: 'light' | 'dark' | 'sepia';
  fontSize: number;
  fontFamily: string;
  lineSpacing: number;
  uiLanguage: SupportedLanguage;
  openAIKey?: string;
  ttsEnabled: boolean;
  ttsSpeed: number;
  autoAddToVocabulary: boolean;
  showFurigana: boolean;
  showPinyin: boolean;
}

export interface TextSelection {
  text: string;
  startIndex?: number;
  endIndex?: number;
  pageNumber?: number;
  cfi?: string;
}
