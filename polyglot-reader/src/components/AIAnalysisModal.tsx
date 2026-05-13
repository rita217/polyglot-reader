import React, { useState } from 'react';
import {
  View, Text, StyleSheet, Modal, ScrollView,
  TouchableOpacity, ActivityIndicator, Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { Themes, Colors } from '../constants/colors';
import { AIAnalysis, SupportedLanguage } from '../types';

const { height } = Dimensions.get('window');

interface Props {
  visible: boolean;
  onClose: () => void;
  selectedText: string;
  analysis: Partial<AIAnalysis> | null;
  isLoading: boolean;
  language: SupportedLanguage;
  onSaveVocabulary?: (word: string, definition: string) => void;
}

const SECTION_ICONS: Record<string, string> = {
  translation: '🌐',
  grammar: '📐',
  culturalNotes: '🏮',
  pronunciation: '🔊',
  relatedWords: '🔗',
  examples: '💡',
};

const SECTION_LABELS: Record<string, string> = {
  translation: '翻译',
  grammar: '语法解析',
  culturalNotes: '文化背景',
  pronunciation: '发音指南',
  relatedWords: '相关词汇',
  examples: '例句',
};

export default function AIAnalysisModal({
  visible, onClose, selectedText, analysis, isLoading, language, onSaveVocabulary,
}: Props) {
  const settings = useAppStore((s) => s.settings);
  const theme = Themes[settings.theme];
  const [expandedSections, setExpandedSections] = useState<Set<string>>(
    new Set(['translation', 'grammar'])
  );

  const toggleSection = (section: string) => {
    setExpandedSections(prev => {
      const next = new Set(prev);
      if (next.has(section)) next.delete(section);
      else next.add(section);
      return next;
    });
  };

  const renderSection = (key: string, content: string | string[] | undefined) => {
    if (!content || (Array.isArray(content) && content.length === 0)) return null;
    const isExpanded = expandedSections.has(key);

    return (
      <View key={key} style={styles.section}>
        <TouchableOpacity
          style={styles.sectionHeader}
          onPress={() => toggleSection(key)}
        >
          <Text style={styles.sectionIcon}>{SECTION_ICONS[key]}</Text>
          <Text style={[styles.sectionTitle, { color: '#F1F5F9' }]}>
            {SECTION_LABELS[key]}
          </Text>
          <Ionicons
            name={isExpanded ? 'chevron-up' : 'chevron-down'}
            size={16}
            color="#94A3B8"
          />
        </TouchableOpacity>

        {isExpanded && (
          <View style={styles.sectionContent}>
            {Array.isArray(content) ? (
              content.map((item, idx) => (
                <View key={idx} style={styles.listItem}>
                  <Text style={styles.listBullet}>•</Text>
                  <Text style={[styles.listItemText, { color: '#CBD5E1' }]}>{item}</Text>
                </View>
              ))
            ) : (
              <Text style={[styles.sectionText, { color: '#CBD5E1' }]}>{content}</Text>
            )}
          </View>
        )}
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Text style={styles.headerIcon}>🤖</Text>
              <Text style={styles.headerTitle}>AI 深度解读</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color="#94A3B8" />
            </TouchableOpacity>
          </View>

          {/* Selected Text */}
          <View style={styles.selectedTextBox}>
            <Text style={styles.selectedTextLabel}>分析内容</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <Text style={styles.selectedText} numberOfLines={3}>{selectedText}</Text>
            </ScrollView>
          </View>

          {/* Content */}
          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {isLoading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={Colors.primary} />
                <Text style={styles.loadingText}>AI 正在深度分析中...</Text>
                <Text style={styles.loadingSubtext}>解析语法、文化背景、发音...</Text>
              </View>
            ) : analysis ? (
              <View>
                {/* Difficulty Badge */}
                {(analysis as any).difficulty && (
                  <View style={styles.difficultyRow}>
                    <View style={[
                      styles.difficultyBadge,
                      {
                        backgroundColor:
                          (analysis as any).difficulty === 'beginner' ? '#22C55E20' :
                          (analysis as any).difficulty === 'intermediate' ? '#F59E0B20' : '#EF444420'
                      }
                    ]}>
                      <Text style={[
                        styles.difficultyText,
                        {
                          color:
                            (analysis as any).difficulty === 'beginner' ? '#22C55E' :
                            (analysis as any).difficulty === 'intermediate' ? '#F59E0B' : '#EF4444'
                        }
                      ]}>
                        {(analysis as any).difficulty === 'beginner' ? '初级' :
                         (analysis as any).difficulty === 'intermediate' ? '中级' : '高级'}
                      </Text>
                    </View>
                    <Text style={styles.languageBadge}>
                      {language === 'en' ? '🇬🇧 English' :
                       language === 'ja' ? '🇯🇵 日本語' :
                       language === 'ko' ? '🇰🇷 한국어' : '🇨🇳 中文'}
                    </Text>
                  </View>
                )}

                {renderSection('translation', analysis.translation)}
                {renderSection('grammar', analysis.grammar)}
                {renderSection('pronunciation', analysis.pronunciation)}
                {renderSection('culturalNotes', analysis.culturalNotes)}
                {renderSection('relatedWords', analysis.relatedWords)}
                {renderSection('examples', analysis.examples)}

                {/* Save as Vocabulary */}
                {onSaveVocabulary && selectedText && analysis.translation && (
                  <TouchableOpacity
                    style={styles.saveVocabBtn}
                    onPress={() => {
                      onSaveVocabulary(selectedText, analysis.translation || '');
                      onClose();
                    }}
                  >
                    <Ionicons name="bookmark" size={16} color="white" />
                    <Text style={styles.saveVocabText}>收录到生词本</Text>
                  </TouchableOpacity>
                )}
              </View>
            ) : (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>选择文本后点击「AI解读」开始分析</Text>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: '#0F172A',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: height * 0.85,
    borderWidth: 1,
    borderColor: 'rgba(79,70,229,0.3)',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerIcon: { fontSize: 22 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#F1F5F9' },
  closeBtn: { padding: 4 },
  selectedTextBox: {
    margin: 16,
    padding: 12,
    backgroundColor: 'rgba(79,70,229,0.1)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(79,70,229,0.2)',
  },
  selectedTextLabel: { fontSize: 11, color: '#818CF8', fontWeight: '600', marginBottom: 4, textTransform: 'uppercase' },
  selectedText: { fontSize: 15, color: '#F1F5F9', lineHeight: 22 },
  content: { paddingHorizontal: 16, paddingBottom: 40 },
  loadingContainer: { alignItems: 'center', paddingVertical: 40, gap: 12 },
  loadingText: { color: '#F1F5F9', fontSize: 16, fontWeight: '600' },
  loadingSubtext: { color: '#94A3B8', fontSize: 13 },
  section: {
    marginBottom: 8,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 12,
    overflow: 'hidden',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 8,
  },
  sectionIcon: { fontSize: 16 },
  sectionTitle: { flex: 1, fontSize: 14, fontWeight: '600' },
  sectionContent: { paddingHorizontal: 14, paddingBottom: 14 },
  sectionText: { fontSize: 14, lineHeight: 22 },
  listItem: { flexDirection: 'row', gap: 6, marginBottom: 6 },
  listBullet: { color: Colors.primaryLight, fontSize: 14, marginTop: 2 },
  listItemText: { flex: 1, fontSize: 14, lineHeight: 20 },
  difficultyRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  difficultyBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  difficultyText: { fontSize: 12, fontWeight: '600' },
  languageBadge: { fontSize: 13, color: '#94A3B8' },
  saveVocabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    padding: 14,
    borderRadius: 12,
    marginTop: 16,
    marginBottom: 32,
  },
  saveVocabText: { color: 'white', fontWeight: '600', fontSize: 15 },
  emptyContainer: { alignItems: 'center', paddingVertical: 40 },
  emptyText: { color: '#94A3B8', fontSize: 14 },
});
