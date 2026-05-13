import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Alert, ActivityIndicator, Dimensions, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { useRouter } from 'expo-router';
import { useAppStore } from '../../src/store/useAppStore';
import { Themes, Colors } from '../../src/constants/colors';
import { Book, SupportedLanguage } from '../../src/types';

const { width } = Dimensions.get('window');
const isTablet = width >= 768;
const CARD_WIDTH = isTablet ? (width - 80) / 3 : (width - 48) / 2;

const LANGUAGE_OPTIONS: { value: SupportedLanguage; label: string; flag: string; color: string }[] = [
  { value: 'en', label: 'English', flag: '🇬🇧', color: Colors.english },
  { value: 'ja', label: '日本語', flag: '🇯🇵', color: Colors.japanese },
  { value: 'ko', label: '한국어', flag: '🇰🇷', color: Colors.korean },
  { value: 'zh', label: '中文', flag: '🇨🇳', color: Colors.chinese },
];

export default function LibraryScreen() {
  const router = useRouter();
  const { books, addBook, removeBook, settings } = useAppStore();
  const theme = Themes[settings.theme];
  const [importing, setImporting] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState<SupportedLanguage | null>(null);
  const [filterLanguage, setFilterLanguage] = useState<SupportedLanguage | null>(null);

  const handleImportBook = useCallback(async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'application/epub+zip', 'application/epub'],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled || !result.assets?.[0]) return;

      const asset = result.assets[0];
      const fileType = asset.name.toLowerCase().endsWith('.epub') ? 'epub' : 'pdf';

      // Ask for language
      Alert.alert(
        '选择书籍语言',
        '请选择这本书的主要语言：',
        LANGUAGE_OPTIONS.map(lang => ({
          text: `${lang.flag} ${lang.label}`,
          onPress: () => importBook(asset, fileType, lang.value),
        })).concat([{ text: '取消', style: 'cancel' } as any]),
      );
    } catch (error) {
      Alert.alert('导入失败', '无法读取文件，请重试。');
    }
  }, []);

  const importBook = async (
    asset: DocumentPicker.DocumentPickerAsset,
    fileType: 'pdf' | 'epub',
    language: SupportedLanguage
  ) => {
    setImporting(true);
    try {
      // Copy file to app's document directory for persistence
      const destDir = `${FileSystem.documentDirectory}books/`;
      await FileSystem.makeDirectoryAsync(destDir, { intermediates: true });

      const bookId = `book_${Date.now()}`;
      const destPath = `${destDir}${bookId}.${fileType}`;

      await FileSystem.copyAsync({ from: asset.uri, to: destPath });

      const fileInfo = await FileSystem.getInfoAsync(destPath);

      const newBook: Book = {
        id: bookId,
        title: asset.name.replace(/\.(pdf|epub)$/i, ''),
        filePath: destPath,
        fileType,
        language,
        currentPage: 1,
        lastOpened: Date.now(),
        addedAt: Date.now(),
        fileSize: fileInfo.exists ? (fileInfo as any).size || 0 : 0,
      };

      await addBook(newBook);
      Alert.alert('导入成功', `《${newBook.title}》已添加到书架！`);
    } catch (error) {
      Alert.alert('导入失败', '文件处理失败，请重试。');
    } finally {
      setImporting(false);
    }
  };

  const handleOpenBook = (book: Book) => {
    router.push(`/reader/${book.id}`);
  };

  const handleDeleteBook = (book: Book) => {
    Alert.alert(
      '删除书籍',
      `确定要删除《${book.title}》吗？`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '删除',
          style: 'destructive',
          onPress: async () => {
            await FileSystem.deleteAsync(book.filePath, { idempotent: true });
            await removeBook(book.id);
          },
        },
      ]
    );
  };

  const filteredBooks = filterLanguage
    ? books.filter(b => b.language === filterLanguage)
    : books;

  const getLangColor = (lang: SupportedLanguage) =>
    LANGUAGE_OPTIONS.find(l => l.value === lang)?.color || Colors.primary;

  const getLangFlag = (lang: SupportedLanguage) =>
    LANGUAGE_OPTIONS.find(l => l.value === lang)?.flag || '📖';

  const renderBook = ({ item }: { item: Book }) => (
    <TouchableOpacity
      style={[styles.bookCard, { backgroundColor: theme.card, borderColor: theme.border, width: CARD_WIDTH }]}
      onPress={() => handleOpenBook(item)}
      onLongPress={() => handleDeleteBook(item)}
      activeOpacity={0.85}
    >
      {/* Book Cover */}
      <View style={[styles.bookCover, { backgroundColor: getLangColor(item.language) + '20' }]}>
        <Text style={styles.bookEmoji}>{getLangFlag(item.language)}</Text>
        <View style={[styles.langBadge, { backgroundColor: getLangColor(item.language) }]}>
          <Text style={styles.langBadgeText}>{item.language.toUpperCase()}</Text>
        </View>
      </View>

      {/* Book Info */}
      <View style={styles.bookInfo}>
        <Text style={[styles.bookTitle, { color: theme.text }]} numberOfLines={2}>
          {item.title}
        </Text>
        {item.author && (
          <Text style={[styles.bookAuthor, { color: theme.textSecondary }]} numberOfLines={1}>
            {item.author}
          </Text>
        )}
        <View style={styles.bookMeta}>
          <View style={[styles.fileTypeBadge, { backgroundColor: item.fileType === 'pdf' ? '#EF4444' + '20' : '#10B981' + '20' }]}>
            <Text style={[styles.fileTypeText, { color: item.fileType === 'pdf' ? '#EF4444' : '#10B981' }]}>
              {item.fileType.toUpperCase()}
            </Text>
          </View>
          {item.currentPage > 1 && (
            <Text style={[styles.pageText, { color: theme.textSecondary }]}>
              第 {item.currentPage} 页
            </Text>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <View>
          <Text style={[styles.headerTitle, { color: theme.text }]}>我的书架</Text>
          <Text style={[styles.headerSubtitle, { color: theme.textSecondary }]}>
            {books.length} 本书籍
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.importBtn, { backgroundColor: Colors.primary }]}
          onPress={handleImportBook}
          disabled={importing}
        >
          {importing ? (
            <ActivityIndicator color="white" size="small" />
          ) : (
            <>
              <Ionicons name="add" size={20} color="white" />
              <Text style={styles.importBtnText}>导入书籍</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Language Filter */}
      <View style={styles.filterRow}>
        <TouchableOpacity
          style={[styles.filterChip, !filterLanguage && { backgroundColor: Colors.primary }]}
          onPress={() => setFilterLanguage(null)}
        >
          <Text style={[styles.filterChipText, !filterLanguage && { color: 'white' }]}>全部</Text>
        </TouchableOpacity>
        {LANGUAGE_OPTIONS.map(lang => (
          <TouchableOpacity
            key={lang.value}
            style={[styles.filterChip, filterLanguage === lang.value && { backgroundColor: lang.color }]}
            onPress={() => setFilterLanguage(filterLanguage === lang.value ? null : lang.value)}
          >
            <Text style={styles.filterChipEmoji}>{lang.flag}</Text>
            <Text style={[styles.filterChipText, filterLanguage === lang.value && { color: 'white' }]}>
              {lang.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Book Grid */}
      {filteredBooks.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyEmoji}>📚</Text>
          <Text style={[styles.emptyTitle, { color: theme.text }]}>书架还是空的</Text>
          <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
            点击「导入书籍」上传 PDF 或 EPUB 文件{'\n'}开始你的语言学习之旅
          </Text>
          <TouchableOpacity
            style={[styles.emptyImportBtn, { backgroundColor: Colors.primary }]}
            onPress={handleImportBook}
          >
            <Ionicons name="cloud-upload-outline" size={20} color="white" />
            <Text style={styles.importBtnText}>导入第一本书</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredBooks}
          renderItem={renderBook}
          keyExtractor={(item) => item.id}
          numColumns={isTablet ? 3 : 2}
          contentContainerStyle={styles.bookGrid}
          showsVerticalScrollIndicator={false}
          columnWrapperStyle={styles.row}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 24, fontWeight: '700' },
  headerSubtitle: { fontSize: 13, marginTop: 2 },
  importBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  importBtnText: { color: 'white', fontWeight: '600', fontSize: 14 },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
    flexWrap: 'wrap',
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: 'rgba(128,128,128,0.1)',
  },
  filterChipEmoji: { fontSize: 14 },
  filterChipText: { fontSize: 13, fontWeight: '500' },
  bookGrid: { padding: 16, paddingBottom: 100 },
  row: { gap: 12, marginBottom: 12 },
  bookCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  bookCover: {
    height: 140,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bookEmoji: { fontSize: 48 },
  langBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  langBadgeText: { color: 'white', fontSize: 10, fontWeight: '700' },
  bookInfo: { padding: 12 },
  bookTitle: { fontSize: 14, fontWeight: '600', lineHeight: 20 },
  bookAuthor: { fontSize: 12, marginTop: 4 },
  bookMeta: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  fileTypeBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  fileTypeText: { fontSize: 10, fontWeight: '700' },
  pageText: { fontSize: 11 },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyEmoji: { fontSize: 64, marginBottom: 16 },
  emptyTitle: { fontSize: 20, fontWeight: '700', marginBottom: 8 },
  emptySubtitle: { fontSize: 14, textAlign: 'center', lineHeight: 22, marginBottom: 24 },
  emptyImportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 14,
  },
});
