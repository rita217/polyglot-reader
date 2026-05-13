import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Book,
  VocabularyWord,
  Note,
  DraftEntry,
  Exercise,
  ExerciseSession,
  AIAnalysis,
  AppSettings,
  TextSelection,
} from '../types';

// ============================================================
// Storage Keys
// ============================================================
const STORAGE_KEYS = {
  BOOKS: 'polyglot_books',
  VOCABULARY: 'polyglot_vocabulary',
  NOTES: 'polyglot_notes',
  DRAFT: 'polyglot_draft',
  EXERCISES: 'polyglot_exercises',
  SETTINGS: 'polyglot_settings',
  ANALYSES: 'polyglot_analyses',
};

// ============================================================
// Default Settings
// ============================================================
const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  fontSize: 18,
  fontFamily: 'System',
  lineSpacing: 1.6,
  uiLanguage: 'zh',
  ttsEnabled: true,
  ttsSpeed: 0.9,
  autoAddToVocabulary: false,
  showFurigana: true,
  showPinyin: true,
};

// ============================================================
// Store Interface
// ============================================================
interface AppState {
  // Data
  books: Book[];
  vocabulary: VocabularyWord[];
  notes: Note[];
  draft: DraftEntry;
  exercises: Exercise[];
  exerciseSessions: ExerciseSession[];
  analyses: AIAnalysis[];
  settings: AppSettings;

  // UI State
  currentBook: Book | null;
  selectedText: TextSelection | null;
  isFloatingPanelOpen: boolean;
  floatingPanelTab: 'draft' | 'notes';
  isLoading: boolean;
  loadingMessage: string;

  // Actions - Books
  addBook: (book: Book) => Promise<void>;
  removeBook: (bookId: string) => Promise<void>;
  updateBook: (bookId: string, updates: Partial<Book>) => Promise<void>;
  setCurrentBook: (book: Book | null) => void;

  // Actions - Vocabulary
  addVocabularyWord: (word: VocabularyWord) => Promise<void>;
  removeVocabularyWord: (wordId: string) => Promise<void>;
  updateVocabularyWord: (wordId: string, updates: Partial<VocabularyWord>) => Promise<void>;

  // Actions - Notes
  addNote: (note: Note) => Promise<void>;
  removeNote: (noteId: string) => Promise<void>;
  updateNote: (noteId: string, updates: Partial<Note>) => Promise<void>;

  // Actions - Draft
  updateDraft: (content: string) => Promise<void>;

  // Actions - Exercises
  addExercises: (exercises: Exercise[]) => Promise<void>;
  saveExerciseSession: (session: ExerciseSession) => Promise<void>;

  // Actions - Analyses
  addAnalysis: (analysis: AIAnalysis) => Promise<void>;

  // Actions - Settings
  updateSettings: (updates: Partial<AppSettings>) => Promise<void>;

  // Actions - UI
  setSelectedText: (selection: TextSelection | null) => void;
  toggleFloatingPanel: () => void;
  setFloatingPanelTab: (tab: 'draft' | 'notes') => void;
  setLoading: (loading: boolean, message?: string) => void;

  // Actions - Persistence
  loadAllData: () => Promise<void>;
}

// ============================================================
// Store Implementation
// ============================================================
export const useAppStore = create<AppState>((set, get) => ({
  // Initial state
  books: [],
  vocabulary: [],
  notes: [],
  draft: { id: 'main', content: '', createdAt: Date.now(), updatedAt: Date.now() },
  exercises: [],
  exerciseSessions: [],
  analyses: [],
  settings: DEFAULT_SETTINGS,
  currentBook: null,
  selectedText: null,
  isFloatingPanelOpen: false,
  floatingPanelTab: 'draft',
  isLoading: false,
  loadingMessage: '',

  // ---- Books ----
  addBook: async (book) => {
    const books = [...get().books, book];
    set({ books });
    await AsyncStorage.setItem(STORAGE_KEYS.BOOKS, JSON.stringify(books));
  },

  removeBook: async (bookId) => {
    const books = get().books.filter((b) => b.id !== bookId);
    set({ books });
    await AsyncStorage.setItem(STORAGE_KEYS.BOOKS, JSON.stringify(books));
  },

  updateBook: async (bookId, updates) => {
    const books = get().books.map((b) => (b.id === bookId ? { ...b, ...updates } : b));
    set({ books });
    await AsyncStorage.setItem(STORAGE_KEYS.BOOKS, JSON.stringify(books));
  },

  setCurrentBook: (book) => set({ currentBook: book }),

  // ---- Vocabulary ----
  addVocabularyWord: async (word) => {
    const vocabulary = [...get().vocabulary, word];
    set({ vocabulary });
    await AsyncStorage.setItem(STORAGE_KEYS.VOCABULARY, JSON.stringify(vocabulary));
  },

  removeVocabularyWord: async (wordId) => {
    const vocabulary = get().vocabulary.filter((w) => w.id !== wordId);
    set({ vocabulary });
    await AsyncStorage.setItem(STORAGE_KEYS.VOCABULARY, JSON.stringify(vocabulary));
  },

  updateVocabularyWord: async (wordId, updates) => {
    const vocabulary = get().vocabulary.map((w) =>
      w.id === wordId ? { ...w, ...updates } : w
    );
    set({ vocabulary });
    await AsyncStorage.setItem(STORAGE_KEYS.VOCABULARY, JSON.stringify(vocabulary));
  },

  // ---- Notes ----
  addNote: async (note) => {
    const notes = [...get().notes, note];
    set({ notes });
    await AsyncStorage.setItem(STORAGE_KEYS.NOTES, JSON.stringify(notes));
  },

  removeNote: async (noteId) => {
    const notes = get().notes.filter((n) => n.id !== noteId);
    set({ notes });
    await AsyncStorage.setItem(STORAGE_KEYS.NOTES, JSON.stringify(notes));
  },

  updateNote: async (noteId, updates) => {
    const notes = get().notes.map((n) =>
      n.id === noteId ? { ...n, ...updates, updatedAt: Date.now() } : n
    );
    set({ notes });
    await AsyncStorage.setItem(STORAGE_KEYS.NOTES, JSON.stringify(notes));
  },

  // ---- Draft ----
  updateDraft: async (content) => {
    const draft = { ...get().draft, content, updatedAt: Date.now() };
    set({ draft });
    await AsyncStorage.setItem(STORAGE_KEYS.DRAFT, JSON.stringify(draft));
  },

  // ---- Exercises ----
  addExercises: async (newExercises) => {
    const exercises = [...get().exercises, ...newExercises];
    set({ exercises });
    await AsyncStorage.setItem(STORAGE_KEYS.EXERCISES, JSON.stringify(exercises));
  },

  saveExerciseSession: async (session) => {
    const sessions = [...get().exerciseSessions, session];
    set({ exerciseSessions: sessions });
  },

  // ---- Analyses ----
  addAnalysis: async (analysis) => {
    const analyses = [...get().analyses, analysis];
    set({ analyses });
    await AsyncStorage.setItem(STORAGE_KEYS.ANALYSES, JSON.stringify(analyses));
  },

  // ---- Settings ----
  updateSettings: async (updates) => {
    const settings = { ...get().settings, ...updates };
    set({ settings });
    await AsyncStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  },

  // ---- UI ----
  setSelectedText: (selection) => set({ selectedText: selection }),

  toggleFloatingPanel: () =>
    set((state) => ({ isFloatingPanelOpen: !state.isFloatingPanelOpen })),

  setFloatingPanelTab: (tab) => set({ floatingPanelTab: tab }),

  setLoading: (loading, message = '') =>
    set({ isLoading: loading, loadingMessage: message }),

  // ---- Load All Data ----
  loadAllData: async () => {
    try {
      const [booksData, vocabData, notesData, draftData, exercisesData, settingsData, analysesData] =
        await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.BOOKS),
          AsyncStorage.getItem(STORAGE_KEYS.VOCABULARY),
          AsyncStorage.getItem(STORAGE_KEYS.NOTES),
          AsyncStorage.getItem(STORAGE_KEYS.DRAFT),
          AsyncStorage.getItem(STORAGE_KEYS.EXERCISES),
          AsyncStorage.getItem(STORAGE_KEYS.SETTINGS),
          AsyncStorage.getItem(STORAGE_KEYS.ANALYSES),
        ]);

      set({
        books: booksData ? JSON.parse(booksData) : [],
        vocabulary: vocabData ? JSON.parse(vocabData) : [],
        notes: notesData ? JSON.parse(notesData) : [],
        draft: draftData
          ? JSON.parse(draftData)
          : { id: 'main', content: '', createdAt: Date.now(), updatedAt: Date.now() },
        exercises: exercisesData ? JSON.parse(exercisesData) : [],
        settings: settingsData
          ? { ...DEFAULT_SETTINGS, ...JSON.parse(settingsData) }
          : DEFAULT_SETTINGS,
        analyses: analysesData ? JSON.parse(analysesData) : [],
      });
    } catch (error) {
      console.error('Failed to load data:', error);
    }
  },
}));
