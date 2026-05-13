// ============================================================
// AI Service - OpenAI Integration for Language Learning
// ============================================================

import { SupportedLanguage, VocabularyWord, Exercise } from '../types';

const LANGUAGE_NAMES: Record<SupportedLanguage, string> = {
  en: 'English',
  ja: 'Japanese',
  ko: 'Korean',
  zh: 'Chinese (Mandarin)',
};

const LANGUAGE_CODES: Record<SupportedLanguage, string> = {
  en: 'en-US',
  ja: 'ja-JP',
  ko: 'ko-KR',
  zh: 'zh-CN',
};

interface AIServiceConfig {
  apiKey: string;
  model?: string;
  baseUrl?: string;
}

class AIService {
  private apiKey: string = '';
  private model: string = 'gpt-4.1-mini';
  private baseUrl: string = 'https://api.openai.com/v1';

  configure(config: AIServiceConfig) {
    this.apiKey = config.apiKey;
    if (config.model) this.model = config.model;
    if (config.baseUrl) this.baseUrl = config.baseUrl;
  }

  private async callAPI(messages: Array<{ role: string; content: string }>, maxTokens = 1500): Promise<string> {
    if (!this.apiKey) {
      throw new Error('请先在设置中配置 OpenAI API Key');
    }

    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        messages,
        max_tokens: maxTokens,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error?.message || `API 请求失败: ${response.status}`);
    }

    const data = await response.json();
    return data.choices[0]?.message?.content || '';
  }

  // ============================================================
  // Deep Text Analysis
  // ============================================================
  async analyzeText(text: string, language: SupportedLanguage, context?: string): Promise<{
    translation: string;
    grammar: string;
    culturalNotes: string;
    pronunciation: string;
    relatedWords: string[];
    examples: string[];
    difficulty: string;
  }> {
    const langName = LANGUAGE_NAMES[language];
    const prompt = `You are an expert ${langName} language teacher. Analyze the following ${langName} text deeply.

Text: "${text}"
${context ? `Context: "${context}"` : ''}

Provide a comprehensive analysis in Chinese (Simplified) with the following sections. Return as JSON:
{
  "translation": "Chinese translation",
  "grammar": "Detailed grammar explanation including sentence structure, particles, conjugations, etc.",
  "culturalNotes": "Cultural context, nuances, usage scenarios, formality level",
  "pronunciation": "Pronunciation guide (IPA for English, Romaji for Japanese, Romanization for Korean, Pinyin for Chinese)",
  "relatedWords": ["related word 1", "related word 2", "related word 3", "related word 4", "related word 5"],
  "examples": ["Example sentence 1 with translation", "Example sentence 2 with translation", "Example sentence 3 with translation"],
  "difficulty": "beginner/intermediate/advanced"
}`;

    const result = await this.callAPI([
      { role: 'system', content: `You are an expert ${langName} language teacher specializing in deep linguistic analysis. Always respond with valid JSON.` },
      { role: 'user', content: prompt },
    ], 2000);

    try {
      const jsonMatch = result.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch (e) {}

    return {
      translation: result,
      grammar: '',
      culturalNotes: '',
      pronunciation: '',
      relatedWords: [],
      examples: [],
      difficulty: 'intermediate',
    };
  }

  // ============================================================
  // Vocabulary Definition
  // ============================================================
  async getWordDefinition(word: string, language: SupportedLanguage, context?: string): Promise<{
    definition: string;
    reading?: string;
    partOfSpeech: string;
    examples: string[];
    synonyms: string[];
    formality: string;
  }> {
    const langName = LANGUAGE_NAMES[language];
    const prompt = `Define the ${langName} word/phrase: "${word}"
${context ? `Context: "${context}"` : ''}

Return JSON in Chinese:
{
  "definition": "Clear Chinese definition",
  "reading": "${language === 'ja' ? 'Hiragana reading' : language === 'zh' ? 'Pinyin' : language === 'ko' ? 'Romanization' : 'IPA pronunciation'}",
  "partOfSpeech": "词性 (noun/verb/adjective/etc.)",
  "examples": ["Example 1 with Chinese translation", "Example 2 with Chinese translation"],
  "synonyms": ["synonym1", "synonym2", "synonym3"],
  "formality": "正式/非正式/中性"
}`;

    const result = await this.callAPI([
      { role: 'system', content: `You are a ${langName} dictionary expert. Always respond with valid JSON in Chinese.` },
      { role: 'user', content: prompt },
    ], 800);

    try {
      const jsonMatch = result.match(/\{[\s\S]*\}/);
      if (jsonMatch) return JSON.parse(jsonMatch[0]);
    } catch (e) {}

    return {
      definition: result,
      partOfSpeech: '未知',
      examples: [],
      synonyms: [],
      formality: '中性',
    };
  }

  // ============================================================
  // Exercise Generation
  // ============================================================
  async generateExercises(
    vocabulary: VocabularyWord[],
    language: SupportedLanguage,
    count: number = 10
  ): Promise<Exercise[]> {
    if (vocabulary.length === 0) return [];

    const langName = LANGUAGE_NAMES[language];
    const wordList = vocabulary.slice(0, 20).map(v => ({
      word: v.word,
      definition: v.definition,
      context: v.context,
    }));

    const prompt = `Create ${count} language learning exercises for ${langName} vocabulary.

Words: ${JSON.stringify(wordList)}

Generate a mix of:
1. Multiple choice questions (选择题)
2. Fill-in-the-blank (填空题)  
3. Context usage (语境运用 - use the word in a new sentence)
4. Translation (翻译)

Return JSON array:
[
  {
    "type": "multiple_choice",
    "question": "Question text in Chinese",
    "options": ["A. option1", "B. option2", "C. option3", "D. option4"],
    "correctAnswer": "A. option1",
    "explanation": "Explanation in Chinese why this is correct",
    "targetWord": "the vocabulary word being tested",
    "difficulty": "easy/medium/hard"
  },
  {
    "type": "fill_blank",
    "question": "Sentence with _____ for the blank, in Chinese instructions",
    "correctAnswer": "the word that fills the blank",
    "explanation": "Explanation in Chinese",
    "targetWord": "the vocabulary word",
    "difficulty": "easy/medium/hard"
  },
  {
    "type": "context_usage",
    "question": "请用 '${vocabulary[0]?.word || 'word'}' 造一个句子，表达以下含义：[meaning description]",
    "correctAnswer": "A sample correct sentence",
    "explanation": "Grammar and usage notes in Chinese",
    "targetWord": "the vocabulary word",
    "difficulty": "medium/hard"
  }
]`;

    const result = await this.callAPI([
      { role: 'system', content: `You are a ${langName} language teacher creating exercises. Always respond with valid JSON array.` },
      { role: 'user', content: prompt },
    ], 3000);

    try {
      const jsonMatch = result.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        const exercises = JSON.parse(jsonMatch[0]);
        return exercises.map((ex: any, idx: number) => ({
          id: `ex_${Date.now()}_${idx}`,
          type: ex.type || 'multiple_choice',
          question: ex.question,
          options: ex.options,
          correctAnswer: ex.correctAnswer,
          explanation: ex.explanation,
          language,
          difficulty: ex.difficulty || 'medium',
          createdAt: Date.now(),
        }));
      }
    } catch (e) {
      console.error('Exercise parsing error:', e);
    }

    return [];
  }

  // ============================================================
  // Generate exercises from book passage
  // ============================================================
  async generateExercisesFromPassage(
    passage: string,
    language: SupportedLanguage,
    count: number = 5
  ): Promise<Exercise[]> {
    const langName = LANGUAGE_NAMES[language];
    const prompt = `Based on this ${langName} passage, create ${count} comprehension and language exercises:

"${passage.substring(0, 1000)}"

Create exercises testing:
- Vocabulary understanding
- Grammar patterns
- Reading comprehension
- Translation skills

Return JSON array with same format as before.`;

    const result = await this.callAPI([
      { role: 'system', content: `You are a ${langName} language teacher. Always respond with valid JSON array.` },
      { role: 'user', content: prompt },
    ], 2500);

    try {
      const jsonMatch = result.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        const exercises = JSON.parse(jsonMatch[0]);
        return exercises.map((ex: any, idx: number) => ({
          id: `ex_passage_${Date.now()}_${idx}`,
          type: ex.type || 'multiple_choice',
          question: ex.question,
          options: ex.options,
          correctAnswer: ex.correctAnswer,
          explanation: ex.explanation,
          language,
          difficulty: ex.difficulty || 'medium',
          createdAt: Date.now(),
        }));
      }
    } catch (e) {}

    return [];
  }

  // ============================================================
  // Check exercise answer
  // ============================================================
  async checkContextAnswer(
    question: string,
    userAnswer: string,
    correctAnswer: string,
    language: SupportedLanguage
  ): Promise<{ isCorrect: boolean; score: number; feedback: string }> {
    const langName = LANGUAGE_NAMES[language];
    const prompt = `Evaluate this ${langName} language exercise answer:

Question: ${question}
User's answer: "${userAnswer}"
Reference answer: "${correctAnswer}"

For context usage exercises, accept answers that are grammatically correct and use the word appropriately, even if different from the reference.

Return JSON:
{
  "isCorrect": true/false,
  "score": 0-100,
  "feedback": "Detailed feedback in Chinese explaining what's correct/incorrect and how to improve"
}`;

    const result = await this.callAPI([
      { role: 'system', content: `You are a ${langName} language teacher evaluating student answers. Always respond with valid JSON.` },
      { role: 'user', content: prompt },
    ], 500);

    try {
      const jsonMatch = result.match(/\{[\s\S]*\}/);
      if (jsonMatch) return JSON.parse(jsonMatch[0]);
    } catch (e) {}

    return { isCorrect: false, score: 0, feedback: '无法评估答案，请重试。' };
  }

  // ============================================================
  // Translate text
  // ============================================================
  async translateText(text: string, fromLanguage: SupportedLanguage, toLanguage: SupportedLanguage = 'zh'): Promise<string> {
    const fromName = LANGUAGE_NAMES[fromLanguage];
    const toName = LANGUAGE_NAMES[toLanguage];

    const result = await this.callAPI([
      { role: 'system', content: `You are a professional ${fromName} to ${toName} translator. Provide natural, accurate translations.` },
      { role: 'user', content: `Translate this ${fromName} text to ${toName}:\n\n"${text}"` },
    ], 1000);

    return result.trim();
  }
}

export const aiService = new AIService();
export default aiService;
