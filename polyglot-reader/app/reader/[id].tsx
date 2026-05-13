import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Modal,
  ScrollView, TextInput, ActivityIndicator, Alert,
  Dimensions, Platform, Animated, PanResponder,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as Speech from 'expo-speech';
import { useAppStore } from '../../src/store/useAppStore';
import { Themes, Colors } from '../../src/constants/colors';
import { getEpubHtml, getPdfHtml } from '../../src/utils/epubTemplate';
import aiService from '../../src/services/aiService';
import { VocabularyWord, Note, AIAnalysis, TextSelection } from '../../src/types';
import FloatingPanel from '../../src/components/FloatingPanel';
import AIAnalysisModal from '../../src/components/AIAnalysisModal';
import VocabularyModal from '../../src/components/VocabularyModal';

const { width, height } = Dimensions.get('window');

export default function ReaderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { books, updateBook, addVocabularyWord, addNote, addAnalysis, settings } = useAppStore();
  const theme = Themes[settings.theme];

  const book = books.find(b => b.id === id);
  const webViewRef = useRef<WebView>(null);

  const [htmlContent, setHtmlContent] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(book?.currentPage || 1);
  const [totalPages, setTotalPages] = useState(0);
  const [selectedText, setSelectedText] = useState('');
  const [showAIModal, setShowAIModal] = useState(false);
  const [showVocabModal, setShowVocabModal] = useState(false);
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<Partial<AIAnalysis> | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [noteContent, setNoteContent] = useState('');
  const [showTOC, setShowTOC] = useState(false);
  const [toc, setToc] = useState<Array<{ label: string; href: string }>>([]);
  const [wordDefinition, setWordDefinition] = useState<any>(null);
  const [showWordPopup, setShowWordPopup] = useState(false);
  const [tappedWord, setTappedWord] = useState('');
  const [wordContext, setWordContext] = useState('');
  const [showControls, setShowControls] = useState(true);
  const controlsTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load book content
  useEffect(() => {
    if (!book) return;
    loadBookContent();
    return () => {
      if (controlsTimer.current) clearTimeout(controlsTimer.current);
    };
  }, [book?.id]);

  const loadBookContent = async () => {
    if (!book) return;
    setIsLoading(true);

    try {
      const fileInfo = await FileSystem.getInfoAsync(book.filePath);
      if (!fileInfo.exists) {
        Alert.alert('文件不存在', '书籍文件已被删除，请重新导入。');
        router.back();
        return;
      }

      // Read file as base64 for WebView
      const base64 = await FileSystem.readAsStringAsync(book.filePath, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const commonParams = {
        fontSize: settings.fontSize,
        theme: settings.theme,
        language: book.language,
      };

      let html: string;
      if (book.fileType === 'epub') {
        html = getEpubHtml({
          ...commonParams,
          fontFamily: settings.fontFamily,
          lineSpacing: settings.lineSpacing,
          showFurigana: settings.showFurigana,
          showPinyin: settings.showPinyin,
        });
        setHtmlContent(html);
        // Will send init message after WebView loads
      } else {
        html = getPdfHtml({
          ...commonParams,
          initialPage: book.currentPage,
        });
        setHtmlContent(html);
      }
    } catch (error) {
      console.error('Load book error:', error);
      Alert.alert('加载失败', '无法加载书籍，请重试。');
    } finally {
      setIsLoading(false);
    }
  };

  // Send init message to WebView after load
  const handleWebViewLoad = useCallback(async () => {
    if (!book) return;

    try {
      const base64 = await FileSystem.readAsStringAsync(book.filePath, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const mimeType = book.fileType === 'epub' ? 'application/epub+zip' : 'application/pdf';
      const dataUri = `data:${mimeType};base64,${base64}`;

      const initMsg = JSON.stringify({
        type: 'init',
        source: dataUri,
        savedCfi: book.currentCfi,
        savedPage: book.currentPage,
      });

      webViewRef.current?.injectJavaScript(`
        window.dispatchEvent(new MessageEvent('message', { data: ${JSON.stringify(initMsg)} }));
        true;
      `);
    } catch (error) {
      console.error('WebView init error:', error);
    }
  }, [book]);

  // Handle messages from WebView
  const handleWebViewMessage = useCallback(async (event: any) => {
    try {
      const msg = JSON.parse(event.nativeEvent.data);

      switch (msg.type) {
        case 'locationChanged':
          setCurrentPage(msg.page || currentPage);
          if (book) {
            await updateBook(book.id, {
              currentCfi: msg.cfi,
              currentPage: msg.page || currentPage,
              lastOpened: Date.now(),
            });
          }
          break;

        case 'pageChanged':
          setCurrentPage(msg.page);
          setTotalPages(msg.totalPages);
          if (book) {
            await updateBook(book.id, {
              currentPage: msg.page,
              totalPages: msg.totalPages,
              lastOpened: Date.now(),
            });
          }
          break;

        case 'pdfLoaded':
          setTotalPages(msg.totalPages);
          if (book) {
            await updateBook(book.id, { totalPages: msg.totalPages });
          }
          break;

        case 'toc':
          setToc(msg.toc || []);
          break;

        case 'metadata':
          if (book && msg.title) {
            await updateBook(book.id, { title: msg.title, author: msg.author });
          }
          break;

        case 'textSelected':
          setSelectedText(msg.text);
          break;

        case 'wordTapped':
          handleWordTap(msg.word, msg.context || '', msg.pageNumber);
          break;

        case 'toolbarAction':
          handleToolbarAction(msg.action, msg.text, msg.pageNumber);
          break;

        case 'error':
          console.error('WebView error:', msg.message);
          break;
      }
    } catch (e) {
      console.error('Message parse error:', e);
    }
  }, [book, currentPage]);

  // Word tap - show quick definition popup
  const handleWordTap = useCallback(async (word: string, context: string, pageNumber?: number) => {
    if (!word || !book) return;
    setTappedWord(word);
    setWordContext(context);
    setShowWordPopup(true);

    // Quick TTS
    if (settings.ttsEnabled) {
      Speech.speak(word, {
        language: book.language === 'en' ? 'en-US' :
                  book.language === 'ja' ? 'ja-JP' :
                  book.language === 'ko' ? 'ko-KR' : 'zh-CN',
        rate: settings.ttsSpeed,
      });
    }

    // Fetch definition in background
    try {
      if (settings.openAIKey) {
        const def = await aiService.getWordDefinition(word, book.language, context);
        setWordDefinition(def);
      }
    } catch (e) {
      console.error('Word definition error:', e);
    }
  }, [book, settings]);

  // Toolbar actions
  const handleToolbarAction = useCallback(async (action: string, text: string, pageNumber?: number) => {
    if (!book) return;

    switch (action) {
      case 'tts':
        Speech.speak(text, {
          language: book.language === 'en' ? 'en-US' :
                    book.language === 'ja' ? 'ja-JP' :
                    book.language === 'ko' ? 'ko-KR' : 'zh-CN',
          rate: settings.ttsSpeed,
        });
        break;

      case 'analyze':
        setSelectedText(text);
        setShowAIModal(true);
        handleAIAnalysis(text, pageNumber);
        break;

      case 'vocabulary':
        setSelectedText(text);
        setShowVocabModal(true);
        break;

      case 'note':
        setSelectedText(text);
        setNoteContent('');
        setShowNoteModal(true);
        break;

      case 'copy':
        // Clipboard copy
        break;
    }
  }, [book, settings]);

  // AI Analysis
  const handleAIAnalysis = useCallback(async (text: string, pageNumber?: number) => {
    if (!book || !settings.openAIKey) {
      if (!settings.openAIKey) {
        Alert.alert('需要 API Key', '请在设置中配置 OpenAI API Key 以使用 AI 功能。');
      }
      return;
    }

    setIsAnalyzing(true);
    try {
      const analysis = await aiService.analyzeText(text, book.language);
      const newAnalysis: AIAnalysis = {
        id: `analysis_${Date.now()}`,
        selectedText: text,
        language: book.language,
        ...analysis,
        bookId: book.id,
        pageNumber,
        createdAt: Date.now(),
      };
      setAiAnalysis(newAnalysis);
      await addAnalysis(newAnalysis);
    } catch (error: any) {
      Alert.alert('AI 分析失败', error.message || '请检查网络连接和 API Key。');
    } finally {
      setIsAnalyzing(false);
    }
  }, [book, settings.openAIKey]);

  // Save vocabulary word
  const handleSaveVocabulary = useCallback(async (word: string, definition: string) => {
    if (!book) return;
    const newWord: VocabularyWord = {
      id: `vocab_${Date.now()}`,
      word,
      definition,
      context: selectedText,
      language: book.language,
      bookId: book.id,
      bookTitle: book.title,
      pageNumber: currentPage,
      addedAt: Date.now(),
      reviewCount: 0,
      masteryLevel: 0,
    };
    await addVocabularyWord(newWord);
    setShowVocabModal(false);
    Alert.alert('已收录', `"${word}" 已添加到生词本！`);
  }, [book, selectedText, currentPage]);

  // Save note
  const handleSaveNote = useCallback(async () => {
    if (!book || !noteContent.trim()) return;
    const newNote: Note = {
      id: `note_${Date.now()}`,
      title: selectedText.substring(0, 50) || '阅读笔记',
      content: noteContent,
      bookId: book.id,
      bookTitle: book.title,
      pageNumber: currentPage,
      selectedText,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      color: '#4F46E5',
      tags: [],
    };
    await addNote(newNote);
    setShowNoteModal(false);
    setNoteContent('');
    Alert.alert('已保存', '笔记已保存！');
  }, [book, noteContent, selectedText, currentPage]);

  // Auto-hide controls
  const resetControlsTimer = () => {
    setShowControls(true);
    if (controlsTimer.current) clearTimeout(controlsTimer.current);
    controlsTimer.current = setTimeout(() => setShowControls(false), 4000);
  };

  if (!book) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <Text style={{ color: theme.text }}>书籍不存在</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Top Bar */}
      {showControls && (
        <SafeAreaView edges={['top']} style={[styles.topBar, { backgroundColor: theme.background + 'F0' }]}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="chevron-back" size={24} color={theme.text} />
          </TouchableOpacity>
          <Text style={[styles.bookTitleBar, { color: theme.text }]} numberOfLines={1}>
            {book.title}
          </Text>
          <View style={styles.topActions}>
            {toc.length > 0 && (
              <TouchableOpacity onPress={() => setShowTOC(true)} style={styles.iconBtn}>
                <Ionicons name="list" size={22} color={theme.text} />
              </TouchableOpacity>
            )}
          </View>
        </SafeAreaView>
      )}

      {/* WebView Reader */}
      <TouchableOpacity
        activeOpacity={1}
        style={styles.webViewContainer}
        onPress={resetControlsTimer}
      >
        {htmlContent ? (
          <WebView
            ref={webViewRef}
            source={{ html: htmlContent }}
            style={styles.webView}
            onLoad={handleWebViewLoad}
            onMessage={handleWebViewMessage}
            javaScriptEnabled
            domStorageEnabled
            allowFileAccess
            allowUniversalAccessFromFileURLs
            mixedContentMode="always"
            originWhitelist={['*']}
            scrollEnabled
            bounces={false}
            showsVerticalScrollIndicator={false}
            onLoadStart={() => setIsLoading(true)}
            onLoadEnd={() => setIsLoading(false)}
            cacheEnabled
            cacheMode="LOAD_CACHE_ELSE_NETWORK"
          />
        ) : (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={[styles.loadingText, { color: theme.textSecondary }]}>正在加载书籍...</Text>
          </View>
        )}
      </TouchableOpacity>

      {/* Floating Panel (Draft + Notes) */}
      <FloatingPanel />

      {/* Word Tap Popup */}
      {showWordPopup && (
        <Modal
          transparent
          animationType="slide"
          visible={showWordPopup}
          onRequestClose={() => setShowWordPopup(false)}
        >
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setShowWordPopup(false)}
          >
            <View style={[styles.wordPopup, { backgroundColor: theme.card }]}>
              <View style={styles.wordPopupHeader}>
                <Text style={[styles.wordPopupWord, { color: theme.text }]}>{tappedWord}</Text>
                <View style={styles.wordPopupActions}>
                  <TouchableOpacity
                    onPress={() => {
                      Speech.speak(tappedWord, {
                        language: book.language === 'en' ? 'en-US' :
                                  book.language === 'ja' ? 'ja-JP' :
                                  book.language === 'ko' ? 'ko-KR' : 'zh-CN',
                      });
                    }}
                    style={styles.wordActionBtn}
                  >
                    <Ionicons name="volume-high" size={20} color={Colors.primary} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => {
                      setSelectedText(tappedWord);
                      setShowWordPopup(false);
                      setShowAIModal(true);
                      handleAIAnalysis(tappedWord);
                    }}
                    style={styles.wordActionBtn}
                  >
                    <Ionicons name="sparkles" size={20} color={Colors.primary} />
                  </TouchableOpacity>
                </View>
              </View>

              {wordDefinition ? (
                <View>
                  {wordDefinition.reading && (
                    <Text style={[styles.wordReading, { color: Colors.primary }]}>
                      {wordDefinition.reading}
                    </Text>
                  )}
                  <Text style={[styles.wordPartOfSpeech, { color: theme.textSecondary }]}>
                    {wordDefinition.partOfSpeech}
                  </Text>
                  <Text style={[styles.wordDefinition, { color: theme.text }]}>
                    {wordDefinition.definition}
                  </Text>
                  {wordDefinition.examples?.[0] && (
                    <Text style={[styles.wordExample, { color: theme.textSecondary }]}>
                      例：{wordDefinition.examples[0]}
                    </Text>
                  )}
                  <TouchableOpacity
                    style={[styles.saveVocabBtn, { backgroundColor: Colors.primary }]}
                    onPress={() => {
                      handleSaveVocabulary(tappedWord, wordDefinition.definition);
                      setShowWordPopup(false);
                    }}
                  >
                    <Ionicons name="bookmark" size={16} color="white" />
                    <Text style={styles.saveVocabBtnText}>收录到生词本</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.wordLoadingRow}>
                  <ActivityIndicator size="small" color={Colors.primary} />
                  <Text style={[styles.wordLoadingText, { color: theme.textSecondary }]}>
                    {settings.openAIKey ? '正在查询释义...' : '点击 🤖 使用 AI 深度解读'}
                  </Text>
                </View>
              )}

              <Text style={[styles.wordContext, { color: theme.textSecondary }]} numberOfLines={2}>
                语境：{wordContext}
              </Text>
            </View>
          </TouchableOpacity>
        </Modal>
      )}

      {/* AI Analysis Modal */}
      <AIAnalysisModal
        visible={showAIModal}
        onClose={() => setShowAIModal(false)}
        selectedText={selectedText}
        analysis={aiAnalysis}
        isLoading={isAnalyzing}
        language={book.language}
        onSaveVocabulary={handleSaveVocabulary}
      />

      {/* Vocabulary Modal */}
      <VocabularyModal
        visible={showVocabModal}
        onClose={() => setShowVocabModal(false)}
        selectedText={selectedText}
        language={book.language}
        onSave={handleSaveVocabulary}
      />

      {/* Note Modal */}
      <Modal
        visible={showNoteModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowNoteModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.noteModal, { backgroundColor: theme.card }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>添加笔记</Text>
            {selectedText ? (
              <View style={[styles.selectedTextBox, { backgroundColor: theme.surface }]}>
                <Text style={[styles.selectedTextLabel, { color: theme.textSecondary }]}>选中文本：</Text>
                <Text style={[styles.selectedTextContent, { color: theme.text }]} numberOfLines={3}>
                  {selectedText}
                </Text>
              </View>
            ) : null}
            <TextInput
              style={[styles.noteInput, { backgroundColor: theme.surface, color: theme.text, borderColor: theme.border }]}
              placeholder="写下你的笔记..."
              placeholderTextColor={theme.textSecondary}
              multiline
              value={noteContent}
              onChangeText={setNoteContent}
              autoFocus
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: theme.surface }]}
                onPress={() => setShowNoteModal(false)}
              >
                <Text style={{ color: theme.textSecondary }}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: Colors.primary }]}
                onPress={handleSaveNote}
              >
                <Text style={{ color: 'white', fontWeight: '600' }}>保存笔记</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* TOC Modal */}
      <Modal
        visible={showTOC}
        animationType="slide"
        transparent
        onRequestClose={() => setShowTOC(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.tocModal, { backgroundColor: theme.card }]}>
            <View style={styles.tocHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>目录</Text>
              <TouchableOpacity onPress={() => setShowTOC(false)}>
                <Ionicons name="close" size={24} color={theme.text} />
              </TouchableOpacity>
            </View>
            <ScrollView>
              {toc.map((item, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={[styles.tocItem, { borderBottomColor: theme.border }]}
                  onPress={() => {
                    webViewRef.current?.injectJavaScript(`
                      if (rendition) rendition.display('${item.href}');
                      true;
                    `);
                    setShowTOC(false);
                  }}
                >
                  <Text style={[styles.tocItemText, { color: theme.text }]}>{item.label}</Text>
                  <Ionicons name="chevron-forward" size={16} color={theme.textSecondary} />
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(128,128,128,0.2)',
  },
  backBtn: { padding: 4, marginRight: 8 },
  bookTitleBar: { flex: 1, fontSize: 16, fontWeight: '600' },
  topActions: { flexDirection: 'row', gap: 8 },
  iconBtn: { padding: 8 },
  webViewContainer: { flex: 1 },
  webView: { flex: 1, backgroundColor: 'transparent' },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { fontSize: 14 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  wordPopup: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: height * 0.5,
  },
  wordPopupHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  wordPopupWord: { fontSize: 24, fontWeight: '700' },
  wordPopupActions: { flexDirection: 'row', gap: 12 },
  wordActionBtn: { padding: 8 },
  wordReading: { fontSize: 16, marginBottom: 4 },
  wordPartOfSpeech: { fontSize: 12, marginBottom: 8, fontStyle: 'italic' },
  wordDefinition: { fontSize: 16, lineHeight: 24, marginBottom: 8 },
  wordExample: { fontSize: 13, lineHeight: 20, marginBottom: 12, fontStyle: 'italic' },
  wordLoadingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 12 },
  wordLoadingText: { fontSize: 14 },
  wordContext: { fontSize: 12, marginTop: 8, fontStyle: 'italic', borderTopWidth: 1, borderTopColor: 'rgba(128,128,128,0.2)', paddingTop: 8 },
  saveVocabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    alignSelf: 'flex-start',
    marginTop: 8,
  },
  saveVocabBtnText: { color: 'white', fontWeight: '600', fontSize: 14 },
  noteModal: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: height * 0.7,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: 16 },
  selectedTextBox: { padding: 12, borderRadius: 10, marginBottom: 12 },
  selectedTextLabel: { fontSize: 12, marginBottom: 4 },
  selectedTextContent: { fontSize: 14, lineHeight: 20 },
  noteInput: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    fontSize: 15,
    minHeight: 120,
    textAlignVertical: 'top',
    marginBottom: 16,
  },
  modalActions: { flexDirection: 'row', gap: 12 },
  modalBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  tocModal: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: height * 0.7,
    padding: 20,
  },
  tocHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  tocItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tocItemText: { fontSize: 15, flex: 1 },
});
