import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  TextInput, Alert, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../../src/store/useAppStore';
import { Themes, Colors } from '../../src/constants/colors';
import { VocabularyWord, SupportedLanguage } from '../../src/types';

const MASTERY_COLORS = ['#EF4444', '#F97316', '#F59E0B', '#22C55E', '#10B981', '#3B82F6'];
const MASTERY_LABELS = ['新词', '初识', '熟悉', '掌握', '精通', '完全掌握'];

const LANG_OPTIONS: { value: SupportedLanguage | 'all'; label: string; flag: string }[] = [
  { value: 'all', label: '全部', flag: '🌐' },
  { value: 'en', label: 'English', flag: '🇬🇧' },
  { value: 'ja', label: '日本語', flag: '🇯🇵' },
  { value: 'ko', label: '한국어', flag: '🇰🇷' },
  { value: 'zh', label: '中文', flag: '🇨🇳' },
];

export default function VocabularyScreen() {
  const { vocabulary, removeVocabularyWord, updateVocabularyWord, settings } = useAppStore();
  const theme = Themes[settings.theme];
  const [search, setSearch] = useState('');
  const [filterLang, setFilterLang] = useState<SupportedLanguage | 'all'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'date' | 'mastery' | 'alpha'>('date');

  const filtered = useMemo(() => {
    let list = [...vocabulary];
    if (filterLang !== 'all') list = list.filter(w => w.language === filterLang);
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(w =>
        w.word.toLowerCase().includes(q) ||
        w.definition.toLowerCase().includes(q)
      );
    }
    switch (sortBy) {
      case 'date': list.sort((a, b) => b.addedAt - a.addedAt); break;
      case 'mastery': list.sort((a, b) => a.masteryLevel - b.masteryLevel); break;
      case 'alpha': list.sort((a, b) => a.word.localeCompare(b.word)); break;
    }
    return list;
  }, [vocabulary, filterLang, search, sortBy]);

  const handleMasteryUpdate = async (word: VocabularyWord, delta: number) => {
    const newLevel = Math.max(0, Math.min(5, word.masteryLevel + delta)) as 0|1|2|3|4|5;
    await updateVocabularyWord(word.id, { masteryLevel: newLevel, reviewCount: word.reviewCount + 1 });
  };

  const stats = useMemo(() => ({
    total: vocabulary.length,
    mastered: vocabulary.filter(w => w.masteryLevel >= 4).length,
    reviewing: vocabulary.filter(w => w.masteryLevel < 4).length,
  }), [vocabulary]);

  const renderWord = ({ item }: { item: VocabularyWord }) => {
    const isExpanded = expandedId === item.id;
    const langFlag = LANG_OPTIONS.find(l => l.value === item.language)?.flag || '📖';

    return (
      <TouchableOpacity
        style={[styles.wordCard, { backgroundColor: theme.card, borderColor: theme.border }]}
        onPress={() => setExpandedId(isExpanded ? null : item.id)}
        activeOpacity={0.85}
      >
        <View style={styles.wordHeader}>
          <View style={styles.wordLeft}>
            <Text style={styles.langFlag}>{langFlag}</Text>
            <View>
              <Text style={[styles.wordText, { color: theme.text }]}>{item.word}</Text>
              {item.reading && (
                <Text style={[styles.readingText, { color: Colors.primary }]}>{item.reading}</Text>
              )}
            </View>
          </View>
          <View style={styles.wordRight}>
            <View style={[styles.masteryBadge, { backgroundColor: MASTERY_COLORS[item.masteryLevel] + '20' }]}>
              <Text style={[styles.masteryText, { color: MASTERY_COLORS[item.masteryLevel] }]}>
                {MASTERY_LABELS[item.masteryLevel]}
              </Text>
            </View>
            <Ionicons
              name={isExpanded ? 'chevron-up' : 'chevron-down'}
              size={16}
              color={theme.textSecondary}
            />
          </View>
        </View>

        <Text style={[styles.definitionPreview, { color: theme.textSecondary }]} numberOfLines={isExpanded ? undefined : 1}>
          {item.definition}
        </Text>

        {isExpanded && (
          <View style={styles.expandedContent}>
            {item.context && (
              <View style={[styles.contextBox, { backgroundColor: theme.surface }]}>
                <Text style={[styles.contextLabel, { color: theme.textSecondary }]}>原文语境</Text>
                <Text style={[styles.contextText, { color: theme.text }]}>{item.context}</Text>
              </View>
            )}

            {item.bookTitle && (
              <Text style={[styles.bookRef, { color: theme.textSecondary }]}>
                📖 {item.bookTitle} {item.pageNumber ? `第 ${item.pageNumber} 页` : ''}
              </Text>
            )}

            {/* Mastery Controls */}
            <View style={styles.masteryControls}>
              <Text style={[styles.masteryLabel, { color: theme.textSecondary }]}>掌握程度</Text>
              <View style={styles.masteryButtons}>
                <TouchableOpacity
                  style={[styles.masteryBtn, { backgroundColor: '#EF444420' }]}
                  onPress={() => handleMasteryUpdate(item, -1)}
                  disabled={item.masteryLevel === 0}
                >
                  <Text style={{ color: '#EF4444', fontSize: 16 }}>−</Text>
                </TouchableOpacity>
                <View style={styles.masteryDots}>
                  {[0,1,2,3,4,5].map(level => (
                    <View
                      key={level}
                      style={[
                        styles.masteryDot,
                        {
                          backgroundColor: level <= item.masteryLevel
                            ? MASTERY_COLORS[item.masteryLevel]
                            : theme.border,
                          width: level === item.masteryLevel ? 12 : 8,
                          height: level === item.masteryLevel ? 12 : 8,
                        }
                      ]}
                    />
                  ))}
                </View>
                <TouchableOpacity
                  style={[styles.masteryBtn, { backgroundColor: '#22C55E20' }]}
                  onPress={() => handleMasteryUpdate(item, 1)}
                  disabled={item.masteryLevel === 5}
                >
                  <Text style={{ color: '#22C55E', fontSize: 16 }}>+</Text>
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity
              style={styles.deleteBtn}
              onPress={() => {
                Alert.alert('删除生词', `确定删除 "${item.word}"？`, [
                  { text: '取消', style: 'cancel' },
                  { text: '删除', style: 'destructive', onPress: () => removeVocabularyWord(item.id) },
                ]);
              }}
            >
              <Ionicons name="trash-outline" size={14} color="#EF4444" />
              <Text style={styles.deleteBtnText}>删除</Text>
            </TouchableOpacity>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <Text style={[styles.title, { color: theme.text }]}>生词本</Text>
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={[styles.statNum, { color: Colors.primary }]}>{stats.total}</Text>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>总词汇</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statNum, { color: '#22C55E' }]}>{stats.mastered}</Text>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>已掌握</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statNum, { color: '#F59E0B' }]}>{stats.reviewing}</Text>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>待复习</Text>
          </View>
        </View>
      </View>

      {/* Search */}
      <View style={[styles.searchBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Ionicons name="search" size={18} color={theme.textSecondary} />
        <TextInput
          style={[styles.searchInput, { color: theme.text }]}
          placeholder="搜索词汇..."
          placeholderTextColor={theme.textSecondary}
          value={search}
          onChangeText={setSearch}
        />
        {search ? (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={18} color={theme.textSecondary} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Language Filter */}
      <View style={styles.filterRow}>
        {LANG_OPTIONS.map(lang => (
          <TouchableOpacity
            key={lang.value}
            style={[
              styles.filterChip,
              filterLang === lang.value && { backgroundColor: Colors.primary },
              { borderColor: theme.border },
            ]}
            onPress={() => setFilterLang(lang.value as any)}
          >
            <Text style={styles.filterEmoji}>{lang.flag}</Text>
            <Text style={[styles.filterText, filterLang === lang.value && { color: 'white' }, { color: theme.textSecondary }]}>
              {lang.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Sort */}
      <View style={styles.sortRow}>
        <Text style={[styles.sortLabel, { color: theme.textSecondary }]}>排序：</Text>
        {(['date', 'mastery', 'alpha'] as const).map(s => (
          <TouchableOpacity
            key={s}
            style={[styles.sortBtn, sortBy === s && { backgroundColor: Colors.primary + '20' }]}
            onPress={() => setSortBy(s)}
          >
            <Text style={[styles.sortBtnText, { color: sortBy === s ? Colors.primary : theme.textSecondary }]}>
              {s === 'date' ? '时间' : s === 'mastery' ? '掌握度' : '字母'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Word List */}
      {filtered.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyEmoji}>📖</Text>
          <Text style={[styles.emptyTitle, { color: theme.text }]}>
            {vocabulary.length === 0 ? '生词本还是空的' : '没有找到匹配的词汇'}
          </Text>
          <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
            {vocabulary.length === 0 ? '在阅读时点击词汇或长按选择文本来收录生词' : '尝试修改搜索条件'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          renderItem={renderWord}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { padding: 20, borderBottomWidth: 1 },
  title: { fontSize: 24, fontWeight: '700', marginBottom: 12 },
  statsRow: { flexDirection: 'row', gap: 24 },
  statItem: { alignItems: 'center' },
  statNum: { fontSize: 20, fontWeight: '700' },
  statLabel: { fontSize: 11, marginTop: 2 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    margin: 16,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontSize: 15 },
  filterRow: { flexDirection: 'row', paddingHorizontal: 16, gap: 8, flexWrap: 'wrap', marginBottom: 8 },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    borderWidth: 1,
  },
  filterEmoji: { fontSize: 13 },
  filterText: { fontSize: 12, fontWeight: '500' },
  sortRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, marginBottom: 8, gap: 6 },
  sortLabel: { fontSize: 12 },
  sortBtn: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  sortBtnText: { fontSize: 12, fontWeight: '500' },
  list: { padding: 16, paddingBottom: 100 },
  wordCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
  },
  wordHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 },
  wordLeft: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, flex: 1 },
  langFlag: { fontSize: 20, marginTop: 2 },
  wordText: { fontSize: 18, fontWeight: '700' },
  readingText: { fontSize: 13, marginTop: 2 },
  wordRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  masteryBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  masteryText: { fontSize: 11, fontWeight: '600' },
  definitionPreview: { fontSize: 14, lineHeight: 20 },
  expandedContent: { marginTop: 12, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(128,128,128,0.2)' },
  contextBox: { padding: 10, borderRadius: 8, marginBottom: 8 },
  contextLabel: { fontSize: 11, marginBottom: 4, fontWeight: '600' },
  contextText: { fontSize: 13, lineHeight: 20 },
  bookRef: { fontSize: 12, marginBottom: 12 },
  masteryControls: { marginBottom: 12 },
  masteryLabel: { fontSize: 12, marginBottom: 8 },
  masteryButtons: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  masteryBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  masteryDots: { flexDirection: 'row', gap: 4, alignItems: 'center' },
  masteryDot: { borderRadius: 6 },
  deleteBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-end' },
  deleteBtnText: { color: '#EF4444', fontSize: 12 },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  emptyEmoji: { fontSize: 56, marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: '700', marginBottom: 8 },
  emptySubtitle: { fontSize: 14, textAlign: 'center', lineHeight: 22 },
});
