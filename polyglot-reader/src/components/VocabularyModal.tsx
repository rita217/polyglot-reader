import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, Modal, TextInput,
  TouchableOpacity, ActivityIndicator, Dimensions,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { Colors } from '../constants/colors';
import { SupportedLanguage } from '../types';
import aiService from '../services/aiService';

const { height } = Dimensions.get('window');

interface Props {
  visible: boolean;
  onClose: () => void;
  selectedText: string;
  language: SupportedLanguage;
  onSave: (word: string, definition: string) => void;
}

export default function VocabularyModal({ visible, onClose, selectedText, language, onSave }: Props) {
  const settings = useAppStore((s) => s.settings);
  const [word, setWord] = useState('');
  const [definition, setDefinition] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [aiDefinition, setAiDefinition] = useState<any>(null);

  useEffect(() => {
    if (visible && selectedText) {
      setWord(selectedText.trim().substring(0, 50));
      setDefinition('');
      setAiDefinition(null);
      if (settings.openAIKey) {
        fetchDefinition(selectedText.trim());
      }
    }
  }, [visible, selectedText]);

  const fetchDefinition = async (text: string) => {
    setIsLoading(true);
    try {
      const def = await aiService.getWordDefinition(text, language);
      setAiDefinition(def);
      setDefinition(def.definition);
    } catch (e) {
      console.error('Definition fetch error:', e);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.title}>📚 收录生词</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={22} color="#94A3B8" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Word Input */}
            <Text style={styles.label}>词汇 / 短语</Text>
            <TextInput
              style={styles.input}
              value={word}
              onChangeText={setWord}
              placeholder="输入词汇..."
              placeholderTextColor="#475569"
            />

            {/* AI Definition */}
            {isLoading ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator size="small" color={Colors.primary} />
                <Text style={styles.loadingText}>AI 正在查询释义...</Text>
              </View>
            ) : aiDefinition ? (
              <View style={styles.aiDefBox}>
                {aiDefinition.reading && (
                  <Text style={styles.reading}>{aiDefinition.reading}</Text>
                )}
                <Text style={styles.partOfSpeech}>{aiDefinition.partOfSpeech}</Text>
                {aiDefinition.examples?.map((ex: string, i: number) => (
                  <Text key={i} style={styles.example}>• {ex}</Text>
                ))}
              </View>
            ) : null}

            {/* Definition Input */}
            <Text style={styles.label}>释义</Text>
            <TextInput
              style={[styles.input, styles.definitionInput]}
              value={definition}
              onChangeText={setDefinition}
              placeholder="输入释义..."
              placeholderTextColor="#475569"
              multiline
            />

            {/* Context */}
            <Text style={styles.label}>原文语境</Text>
            <View style={styles.contextBox}>
              <Text style={styles.contextText} numberOfLines={4}>{selectedText}</Text>
            </View>
          </ScrollView>

          {/* Actions */}
          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelText}>取消</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.saveBtn, (!word || !definition) && styles.saveBtnDisabled]}
              onPress={() => word && definition && onSave(word, definition)}
              disabled={!word || !definition}
            >
              <Ionicons name="bookmark" size={16} color="white" />
              <Text style={styles.saveText}>收录到生词本</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  container: {
    backgroundColor: '#0F172A',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: height * 0.75,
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
  title: { fontSize: 18, fontWeight: '700', color: '#F1F5F9' },
  content: { padding: 20 },
  label: { fontSize: 12, color: '#818CF8', fontWeight: '600', marginBottom: 6, textTransform: 'uppercase' },
  input: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 10,
    padding: 12,
    color: '#F1F5F9',
    fontSize: 15,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  definitionInput: { minHeight: 80, textAlignVertical: 'top' },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  loadingText: { color: '#94A3B8', fontSize: 13 },
  aiDefBox: {
    backgroundColor: 'rgba(79,70,229,0.1)',
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(79,70,229,0.2)',
  },
  reading: { color: Colors.primaryLight, fontSize: 16, fontWeight: '600', marginBottom: 4 },
  partOfSpeech: { color: '#94A3B8', fontSize: 12, fontStyle: 'italic', marginBottom: 8 },
  example: { color: '#CBD5E1', fontSize: 13, lineHeight: 20, marginBottom: 4 },
  contextBox: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 10,
    padding: 12,
    marginBottom: 20,
  },
  contextText: { color: '#94A3B8', fontSize: 13, lineHeight: 20 },
  actions: {
    flexDirection: 'row',
    gap: 12,
    padding: 20,
    paddingTop: 0,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  cancelText: { color: '#94A3B8', fontWeight: '600' },
  saveBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: Colors.primary,
  },
  saveBtnDisabled: { opacity: 0.5 },
  saveText: { color: 'white', fontWeight: '600', fontSize: 15 },
});
