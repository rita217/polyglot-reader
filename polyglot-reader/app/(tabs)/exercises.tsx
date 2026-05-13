import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  ActivityIndicator, Alert, TextInput, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../../src/store/useAppStore';
import { Themes, Colors } from '../../src/constants/colors';
import { Exercise, SupportedLanguage } from '../../src/types';
import aiService from '../../src/services/aiService';

const { width } = Dimensions.get('window');

type ExerciseMode = 'home' | 'quiz' | 'result';

export default function ExercisesScreen() {
  const { vocabulary, exercises, addExercises, saveExerciseSession, settings } = useAppStore();
  const theme = Themes[settings.theme];

  const [mode, setMode] = useState<ExerciseMode>('home');
  const [currentExercises, setCurrentExercises] = useState<Exercise[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [showExplanation, setShowExplanation] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [fillAnswer, setFillAnswer] = useState('');
  const [contextAnswer, setContextAnswer] = useState('');
  const [isCheckingAnswer, setIsCheckingAnswer] = useState(false);
  const [aiScore, setAiScore] = useState<{ score: number; feedback: string } | null>(null);
  const [filterLang, setFilterLang] = useState<SupportedLanguage>('en');

  const currentExercise = currentExercises[currentIndex];
  const progress = currentExercises.length > 0 ? (currentIndex / currentExercises.length) * 100 : 0;

  const handleGenerateExercises = useCallback(async () => {
    if (!settings.openAIKey) {
      Alert.alert('需要 API Key', '请在设置中配置 OpenAI API Key 以生成练习题。');
      return;
    }

    const langVocab = vocabulary.filter(v => v.language === filterLang);
    if (langVocab.length < 2) {
      Alert.alert('词汇不足', `请先收录至少 2 个${filterLang === 'en' ? '英语' : filterLang === 'ja' ? '日语' : filterLang === 'ko' ? '韩语' : '中文'}生词。`);
      return;
    }

    setIsGenerating(true);
    try {
      const newExercises = await aiService.generateExercises(langVocab, filterLang, 10);
      if (newExercises.length === 0) {
        Alert.alert('生成失败', '无法生成练习题，请重试。');
        return;
      }
      await addExercises(newExercises);
      setCurrentExercises(newExercises);
      setCurrentIndex(0);
      setUserAnswers({});
      setMode('quiz');
    } catch (error: any) {
      Alert.alert('生成失败', error.message || '请检查网络连接。');
    } finally {
      setIsGenerating(false);
    }
  }, [vocabulary, filterLang, settings.openAIKey]);

  const handleSelectAnswer = useCallback((answer: string) => {
    if (userAnswers[currentExercise.id]) return;
    setUserAnswers(prev => ({ ...prev, [currentExercise.id]: answer }));
    setShowExplanation(true);
  }, [currentExercise, userAnswers]);

  const handleCheckFillAnswer = useCallback(async () => {
    if (!fillAnswer.trim()) return;
    setUserAnswers(prev => ({ ...prev, [currentExercise.id]: fillAnswer }));
    setShowExplanation(true);

    if (currentExercise.type === 'context_usage' && settings.openAIKey) {
      setIsCheckingAnswer(true);
      try {
        const result = await aiService.checkContextAnswer(
          currentExercise.question,
          fillAnswer,
          currentExercise.correctAnswer,
          currentExercise.language
        );
        setAiScore(result);
      } catch (e) {}
      finally { setIsCheckingAnswer(false); }
    }
  }, [fillAnswer, contextAnswer, currentExercise, settings.openAIKey]);

  const handleNext = useCallback(() => {
    setShowExplanation(false);
    setFillAnswer('');
    setContextAnswer('');
    setAiScore(null);

    if (currentIndex + 1 >= currentExercises.length) {
      // Calculate score
      const score = currentExercises.reduce((acc, ex) => {
        const userAns = userAnswers[ex.id];
        if (!userAns) return acc;
        if (ex.type === 'multiple_choice' || ex.type === 'fill_blank') {
          return acc + (userAns.toLowerCase().trim() === ex.correctAnswer.toLowerCase().trim() ? 1 : 0);
        }
        return acc + 0.5; // Partial credit for context usage
      }, 0);

      saveExerciseSession({
        id: `session_${Date.now()}`,
        exercises: currentExercises,
        score,
        totalQuestions: currentExercises.length,
        completedAt: Date.now(),
        startedAt: Date.now(),
      });
      setMode('result');
    } else {
      setCurrentIndex(prev => prev + 1);
    }
  }, [currentIndex, currentExercises, userAnswers]);

  const getOptionStyle = (option: string) => {
    const userAnswer = userAnswers[currentExercise?.id];
    if (!userAnswer) return [styles.option, { backgroundColor: theme.surface, borderColor: theme.border }];
    const isCorrect = option.toLowerCase().trim() === currentExercise.correctAnswer.toLowerCase().trim();
    const isSelected = option === userAnswer;
    if (isCorrect) return [styles.option, styles.optionCorrect];
    if (isSelected && !isCorrect) return [styles.option, styles.optionWrong];
    return [styles.option, { backgroundColor: theme.surface, borderColor: theme.border, opacity: 0.5 }];
  };

  const getScore = () => {
    const answered = Object.keys(userAnswers).length;
    const correct = currentExercises.filter(ex => {
      const ans = userAnswers[ex.id];
      return ans && ans.toLowerCase().trim() === ex.correctAnswer.toLowerCase().trim();
    }).length;
    return { correct, total: currentExercises.length, percentage: Math.round((correct / currentExercises.length) * 100) };
  };

  // Home Screen
  if (mode === 'home') {
    const langVocabCounts = {
      en: vocabulary.filter(v => v.language === 'en').length,
      ja: vocabulary.filter(v => v.language === 'ja').length,
      ko: vocabulary.filter(v => v.language === 'ko').length,
      zh: vocabulary.filter(v => v.language === 'zh').length,
    };

    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
        <ScrollView contentContainerStyle={styles.homeContent}>
          <Text style={[styles.homeTitle, { color: theme.text }]}>练习中心</Text>
          <Text style={[styles.homeSubtitle, { color: theme.textSecondary }]}>
            基于你的生词本，AI 为你生成个性化练习题
          </Text>

          {/* Language Selection */}
          <Text style={[styles.sectionTitle, { color: theme.text }]}>选择练习语言</Text>
          <View style={styles.langGrid}>
            {([
              { value: 'en', label: 'English', flag: '🇬🇧', color: Colors.english },
              { value: 'ja', label: '日本語', flag: '🇯🇵', color: Colors.japanese },
              { value: 'ko', label: '한국어', flag: '🇰🇷', color: Colors.korean },
              { value: 'zh', label: '中文', flag: '🇨🇳', color: Colors.chinese },
            ] as const).map(lang => (
              <TouchableOpacity
                key={lang.value}
                style={[
                  styles.langCard,
                  { backgroundColor: theme.card, borderColor: filterLang === lang.value ? lang.color : theme.border },
                  filterLang === lang.value && { borderWidth: 2 },
                ]}
                onPress={() => setFilterLang(lang.value)}
              >
                <Text style={styles.langCardFlag}>{lang.flag}</Text>
                <Text style={[styles.langCardName, { color: theme.text }]}>{lang.label}</Text>
                <Text style={[styles.langCardCount, { color: lang.color }]}>
                  {langVocabCounts[lang.value]} 个生词
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Exercise Types Info */}
          <Text style={[styles.sectionTitle, { color: theme.text }]}>练习题类型</Text>
          {[
            { icon: '🔤', title: '选择题', desc: '从四个选项中选出正确答案' },
            { icon: '✏️', title: '填空题', desc: '根据语境填入正确的词汇' },
            { icon: '💬', title: '语境运用', desc: '用指定词汇造句，AI 智能评分' },
            { icon: '🔄', title: '翻译练习', desc: '双向翻译，加深理解' },
          ].map((type, idx) => (
            <View key={idx} style={[styles.typeCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={styles.typeIcon}>{type.icon}</Text>
              <View>
                <Text style={[styles.typeTitle, { color: theme.text }]}>{type.title}</Text>
                <Text style={[styles.typeDesc, { color: theme.textSecondary }]}>{type.desc}</Text>
              </View>
            </View>
          ))}

          {/* Generate Button */}
          <TouchableOpacity
            style={[styles.generateBtn, isGenerating && styles.generateBtnDisabled]}
            onPress={handleGenerateExercises}
            disabled={isGenerating}
          >
            {isGenerating ? (
              <>
                <ActivityIndicator color="white" size="small" />
                <Text style={styles.generateBtnText}>AI 正在生成练习题...</Text>
              </>
            ) : (
              <>
                <Ionicons name="sparkles" size={20} color="white" />
                <Text style={styles.generateBtnText}>生成练习题 (10题)</Text>
              </>
            )}
          </TouchableOpacity>

          {exercises.length > 0 && (
            <TouchableOpacity
              style={[styles.continueBtn, { borderColor: Colors.primary }]}
              onPress={() => {
                const recent = exercises.slice(-10);
                setCurrentExercises(recent);
                setCurrentIndex(0);
                setUserAnswers({});
                setMode('quiz');
              }}
            >
              <Ionicons name="refresh" size={18} color={Colors.primary} />
              <Text style={[styles.continueBtnText, { color: Colors.primary }]}>重做上次练习</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  // Result Screen
  if (mode === 'result') {
    const score = getScore();
    const emoji = score.percentage >= 80 ? '🎉' : score.percentage >= 60 ? '👍' : '💪';

    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.resultContainer}>
          <Text style={styles.resultEmoji}>{emoji}</Text>
          <Text style={[styles.resultTitle, { color: theme.text }]}>练习完成！</Text>
          <View style={[styles.scoreCircle, { borderColor: score.percentage >= 60 ? Colors.secondary : Colors.error }]}>
            <Text style={[styles.scorePercent, { color: score.percentage >= 60 ? Colors.secondary : Colors.error }]}>
              {score.percentage}%
            </Text>
            <Text style={[styles.scoreDetail, { color: theme.textSecondary }]}>
              {score.correct}/{score.total}
            </Text>
          </View>
          <Text style={[styles.resultMessage, { color: theme.textSecondary }]}>
            {score.percentage >= 80 ? '太棒了！你已经很好地掌握了这些词汇！' :
             score.percentage >= 60 ? '不错！继续加油，多复习几次就能完全掌握！' :
             '继续努力！多阅读多练习，你会进步的！'}
          </Text>
          <TouchableOpacity
            style={[styles.generateBtn, { marginTop: 24 }]}
            onPress={() => {
              setMode('home');
              setCurrentExercises([]);
              setCurrentIndex(0);
              setUserAnswers({});
            }}
          >
            <Ionicons name="home" size={18} color="white" />
            <Text style={styles.generateBtnText}>返回练习中心</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.continueBtn, { borderColor: Colors.primary, marginTop: 12 }]}
            onPress={handleGenerateExercises}
          >
            <Ionicons name="sparkles" size={18} color={Colors.primary} />
            <Text style={[styles.continueBtnText, { color: Colors.primary }]}>再来一组</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // Quiz Screen
  if (!currentExercise) return null;
  const userAnswer = userAnswers[currentExercise.id];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Progress Bar */}
      <View style={[styles.progressContainer, { backgroundColor: theme.surface }]}>
        <View style={[styles.progressBar, { width: `${progress}%`, backgroundColor: Colors.primary }]} />
      </View>

      {/* Header */}
      <View style={styles.quizHeader}>
        <TouchableOpacity onPress={() => setMode('home')}>
          <Ionicons name="close" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.quizProgress, { color: theme.textSecondary }]}>
          {currentIndex + 1} / {currentExercises.length}
        </Text>
        <View style={[styles.typeBadge, { backgroundColor: Colors.primary + '20' }]}>
          <Text style={[styles.typeBadgeText, { color: Colors.primary }]}>
            {currentExercise.type === 'multiple_choice' ? '选择题' :
             currentExercise.type === 'fill_blank' ? '填空题' :
             currentExercise.type === 'context_usage' ? '语境运用' : '翻译'}
          </Text>
        </View>
      </View>

      <ScrollView style={styles.quizContent} showsVerticalScrollIndicator={false}>
        {/* Question */}
        <Text style={[styles.question, { color: theme.text }]}>{currentExercise.question}</Text>

        {/* Multiple Choice */}
        {currentExercise.type === 'multiple_choice' && currentExercise.options && (
          <View style={styles.options}>
            {currentExercise.options.map((option, idx) => (
              <TouchableOpacity
                key={idx}
                style={getOptionStyle(option)}
                onPress={() => handleSelectAnswer(option)}
                disabled={!!userAnswer}
              >
                <Text style={[
                  styles.optionText,
                  { color: theme.text },
                  userAnswer && option === currentExercise.correctAnswer && styles.optionCorrectText,
                  userAnswer && option === userAnswer && option !== currentExercise.correctAnswer && styles.optionWrongText,
                ]}>
                  {option}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Fill Blank */}
        {(currentExercise.type === 'fill_blank' || currentExercise.type === 'translation') && (
          <View style={styles.fillContainer}>
            <TextInput
              style={[styles.fillInput, { backgroundColor: theme.surface, color: theme.text, borderColor: theme.border }]}
              placeholder={currentExercise.type === 'fill_blank' ? '填入答案...' : '输入翻译...'}
              placeholderTextColor={theme.textSecondary}
              value={fillAnswer}
              onChangeText={setFillAnswer}
              editable={!userAnswer}
              autoCapitalize="none"
            />
            {!userAnswer && (
              <TouchableOpacity
                style={[styles.checkBtn, { backgroundColor: Colors.primary }]}
                onPress={handleCheckFillAnswer}
                disabled={!fillAnswer.trim()}
              >
                <Text style={styles.checkBtnText}>确认答案</Text>
              </TouchableOpacity>
            )}
            {userAnswer && (
              <View style={[
                styles.answerResult,
                { backgroundColor: fillAnswer.toLowerCase().trim() === currentExercise.correctAnswer.toLowerCase().trim()
                  ? '#22C55E20' : '#EF444420' }
              ]}>
                <Ionicons
                  name={fillAnswer.toLowerCase().trim() === currentExercise.correctAnswer.toLowerCase().trim() ? 'checkmark-circle' : 'close-circle'}
                  size={18}
                  color={fillAnswer.toLowerCase().trim() === currentExercise.correctAnswer.toLowerCase().trim() ? '#22C55E' : '#EF4444'}
                />
                <Text style={{ color: fillAnswer.toLowerCase().trim() === currentExercise.correctAnswer.toLowerCase().trim() ? '#22C55E' : '#EF4444' }}>
                  正确答案：{currentExercise.correctAnswer}
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Context Usage */}
        {currentExercise.type === 'context_usage' && (
          <View style={styles.fillContainer}>
            <TextInput
              style={[styles.fillInput, styles.contextInput, { backgroundColor: theme.surface, color: theme.text, borderColor: theme.border }]}
              placeholder="用指定词汇造一个句子..."
              placeholderTextColor={theme.textSecondary}
              value={contextAnswer || fillAnswer}
              onChangeText={setFillAnswer}
              multiline
              editable={!userAnswer}
            />
            {!userAnswer && (
              <TouchableOpacity
                style={[styles.checkBtn, { backgroundColor: Colors.primary }]}
                onPress={handleCheckFillAnswer}
                disabled={!fillAnswer.trim()}
              >
                {isCheckingAnswer ? (
                  <ActivityIndicator color="white" size="small" />
                ) : (
                  <Text style={styles.checkBtnText}>AI 评分</Text>
                )}
              </TouchableOpacity>
            )}
            {aiScore && (
              <View style={[styles.aiScoreBox, { backgroundColor: theme.surface }]}>
                <Text style={[styles.aiScoreTitle, { color: theme.text }]}>
                  AI 评分：{aiScore.score}/100
                </Text>
                <Text style={[styles.aiScoreFeedback, { color: theme.textSecondary }]}>
                  {aiScore.feedback}
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Explanation */}
        {showExplanation && (
          <View style={[styles.explanation, { backgroundColor: Colors.primary + '15', borderColor: Colors.primary + '30' }]}>
            <Text style={[styles.explanationTitle, { color: Colors.primary }]}>💡 解析</Text>
            <Text style={[styles.explanationText, { color: theme.text }]}>{currentExercise.explanation}</Text>
          </View>
        )}
      </ScrollView>

      {/* Next Button */}
      {(userAnswer || showExplanation) && (
        <View style={[styles.nextContainer, { backgroundColor: theme.background }]}>
          <TouchableOpacity style={[styles.nextBtn, { backgroundColor: Colors.primary }]} onPress={handleNext}>
            <Text style={styles.nextBtnText}>
              {currentIndex + 1 >= currentExercises.length ? '查看结果' : '下一题'}
            </Text>
            <Ionicons name="arrow-forward" size={18} color="white" />
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  homeContent: { padding: 20, paddingBottom: 100 },
  homeTitle: { fontSize: 26, fontWeight: '700', marginBottom: 8 },
  homeSubtitle: { fontSize: 14, lineHeight: 22, marginBottom: 24 },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 12, marginTop: 8 },
  langGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 24 },
  langCard: {
    width: (width - 56) / 2,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
  },
  langCardFlag: { fontSize: 32, marginBottom: 8 },
  langCardName: { fontSize: 14, fontWeight: '600', marginBottom: 4 },
  langCardCount: { fontSize: 12 },
  typeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  typeIcon: { fontSize: 24 },
  typeTitle: { fontSize: 14, fontWeight: '600', marginBottom: 2 },
  typeDesc: { fontSize: 12 },
  generateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    padding: 16,
    borderRadius: 14,
    marginTop: 24,
  },
  generateBtnDisabled: { opacity: 0.6 },
  generateBtnText: { color: 'white', fontWeight: '700', fontSize: 16 },
  continueBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1.5,
    padding: 14,
    borderRadius: 14,
    marginTop: 12,
  },
  continueBtnText: { fontWeight: '600', fontSize: 15 },
  progressContainer: { height: 4, width: '100%' },
  progressBar: { height: 4, borderRadius: 2 },
  quizHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  quizProgress: { fontSize: 14, fontWeight: '600' },
  typeBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  typeBadgeText: { fontSize: 12, fontWeight: '600' },
  quizContent: { flex: 1, padding: 20 },
  question: { fontSize: 18, fontWeight: '600', lineHeight: 28, marginBottom: 24 },
  options: { gap: 10 },
  option: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  optionCorrect: { backgroundColor: '#22C55E20', borderColor: '#22C55E' },
  optionWrong: { backgroundColor: '#EF444420', borderColor: '#EF4444' },
  optionText: { fontSize: 15, lineHeight: 22 },
  optionCorrectText: { color: '#22C55E', fontWeight: '600' },
  optionWrongText: { color: '#EF4444' },
  fillContainer: { gap: 12 },
  fillInput: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
  },
  contextInput: { minHeight: 100, textAlignVertical: 'top' },
  checkBtn: {
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  checkBtnText: { color: 'white', fontWeight: '600', fontSize: 15 },
  answerResult: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 10,
  },
  aiScoreBox: { padding: 14, borderRadius: 12 },
  aiScoreTitle: { fontSize: 15, fontWeight: '700', marginBottom: 6 },
  aiScoreFeedback: { fontSize: 13, lineHeight: 20 },
  explanation: {
    marginTop: 16,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  explanationTitle: { fontSize: 14, fontWeight: '700', marginBottom: 6 },
  explanationText: { fontSize: 14, lineHeight: 22 },
  nextContainer: { padding: 16, paddingBottom: 24 },
  nextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
    borderRadius: 14,
  },
  nextBtnText: { color: 'white', fontWeight: '700', fontSize: 16 },
  resultContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  resultEmoji: { fontSize: 64, marginBottom: 16 },
  resultTitle: { fontSize: 26, fontWeight: '700', marginBottom: 24 },
  scoreCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  scorePercent: { fontSize: 36, fontWeight: '700' },
  scoreDetail: { fontSize: 16 },
  resultMessage: { fontSize: 15, textAlign: 'center', lineHeight: 24, marginBottom: 8 },
});
