import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  TextInput, Modal, Alert, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../../src/store/useAppStore';
import { Themes, Colors } from '../../src/constants/colors';
import { Note } from '../../src/types';

const { height } = Dimensions.get('window');

const NOTE_COLORS = [
  Colors.primary, '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899',
];

export default function NotesScreen() {
  const { notes, addNote, removeNote, updateNote, settings } = useAppStore();
  const theme = Themes[settings.theme];

  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteColor, setNoteColor] = useState(Colors.primary);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (!search) return notes.slice().reverse();
    const q = search.toLowerCase();
    return notes.filter(n =>
      n.title.toLowerCase().includes(q) ||
      n.content.toLowerCase().includes(q)
    ).reverse();
  }, [notes, search]);

  const openNewNote = () => {
    setEditingNote(null);
    setNoteTitle('');
    setNoteContent('');
    setNoteColor(Colors.primary);
    setShowModal(true);
  };

  const openEditNote = (note: Note) => {
    setEditingNote(note);
    setNoteTitle(note.title);
    setNoteContent(note.content);
    setNoteColor(note.color);
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!noteContent.trim()) return;
    if (editingNote) {
      await updateNote(editingNote.id, {
        title: noteTitle || '无标题',
        content: noteContent,
        color: noteColor,
      });
    } else {
      const newNote: Note = {
        id: `note_${Date.now()}`,
        title: noteTitle || '无标题',
        content: noteContent,
        color: noteColor,
        tags: [],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      await addNote(newNote);
    }
    setShowModal(false);
  };

  const renderNote = ({ item }: { item: Note }) => {
    const isExpanded = expandedId === item.id;
    return (
      <TouchableOpacity
        style={[styles.noteCard, { backgroundColor: theme.card, borderColor: theme.border }]}
        onPress={() => setExpandedId(isExpanded ? null : item.id)}
        activeOpacity={0.85}
      >
        <View style={[styles.noteColorBar, { backgroundColor: item.color }]} />
        <View style={styles.noteBody}>
          <View style={styles.noteHeader}>
            <Text style={[styles.noteTitle, { color: theme.text }]} numberOfLines={1}>
              {item.title}
            </Text>
            <View style={styles.noteActions}>
              <TouchableOpacity onPress={() => openEditNote(item)} style={styles.noteActionBtn}>
                <Ionicons name="pencil" size={16} color={theme.textSecondary} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => Alert.alert('删除笔记', '确定删除这条笔记？', [
                  { text: '取消', style: 'cancel' },
                  { text: '删除', style: 'destructive', onPress: () => removeNote(item.id) },
                ])}
                style={styles.noteActionBtn}
              >
                <Ionicons name="trash" size={16} color="#EF4444" />
              </TouchableOpacity>
            </View>
          </View>

          <Text
            style={[styles.noteContent, { color: theme.textSecondary }]}
            numberOfLines={isExpanded ? undefined : 2}
          >
            {item.content}
          </Text>

          {isExpanded && item.selectedText && (
            <View style={[styles.quoteBox, { backgroundColor: theme.surface, borderLeftColor: item.color }]}>
              <Text style={[styles.quoteText, { color: theme.textSecondary }]} numberOfLines={3}>
                {item.selectedText}
              </Text>
            </View>
          )}

          <View style={styles.noteMeta}>
            {item.bookTitle && (
              <Text style={[styles.noteBook, { color: theme.textSecondary }]}>
                📖 {item.bookTitle}
              </Text>
            )}
            <Text style={[styles.noteDate, { color: theme.textSecondary }]}>
              {new Date(item.updatedAt).toLocaleDateString('zh-CN')}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <Text style={[styles.title, { color: theme.text }]}>笔记本</Text>
        <TouchableOpacity
          style={[styles.addBtn, { backgroundColor: Colors.primary }]}
          onPress={openNewNote}
        >
          <Ionicons name="add" size={20} color="white" />
          <Text style={styles.addBtnText}>新建</Text>
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View style={[styles.searchBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Ionicons name="search" size={18} color={theme.textSecondary} />
        <TextInput
          style={[styles.searchInput, { color: theme.text }]}
          placeholder="搜索笔记..."
          placeholderTextColor={theme.textSecondary}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {/* Notes List */}
      {filtered.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyEmoji}>📝</Text>
          <Text style={[styles.emptyTitle, { color: theme.text }]}>
            {notes.length === 0 ? '还没有笔记' : '没有找到匹配的笔记'}
          </Text>
          <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
            {notes.length === 0 ? '在阅读时长按选择文本，或点击右上角新建笔记' : '尝试修改搜索条件'}
          </Text>
          {notes.length === 0 && (
            <TouchableOpacity
              style={[styles.emptyAddBtn, { backgroundColor: Colors.primary }]}
              onPress={openNewNote}
            >
              <Ionicons name="add" size={18} color="white" />
              <Text style={styles.addBtnText}>新建笔记</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <FlatList
          data={filtered}
          renderItem={renderNote}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Note Edit Modal */}
      <Modal visible={showModal} animationType="slide" transparent onRequestClose={() => setShowModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modal, { backgroundColor: theme.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                {editingNote ? '编辑笔记' : '新建笔记'}
              </Text>
              <TouchableOpacity onPress={() => setShowModal(false)}>
                <Ionicons name="close" size={22} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Color Picker */}
            <View style={styles.colorPicker}>
              {NOTE_COLORS.map(color => (
                <TouchableOpacity
                  key={color}
                  style={[styles.colorDot, { backgroundColor: color }, noteColor === color && styles.colorDotSelected]}
                  onPress={() => setNoteColor(color)}
                />
              ))}
            </View>

            <TextInput
              style={[styles.titleInput, { backgroundColor: theme.surface, color: theme.text, borderColor: theme.border }]}
              placeholder="笔记标题（可选）"
              placeholderTextColor={theme.textSecondary}
              value={noteTitle}
              onChangeText={setNoteTitle}
            />
            <TextInput
              style={[styles.contentInput, { backgroundColor: theme.surface, color: theme.text, borderColor: theme.border }]}
              placeholder="写下你的笔记..."
              placeholderTextColor={theme.textSecondary}
              multiline
              value={noteContent}
              onChangeText={setNoteContent}
              autoFocus={!editingNote}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalCancelBtn, { backgroundColor: theme.surface }]}
                onPress={() => setShowModal(false)}
              >
                <Text style={{ color: theme.textSecondary }}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalSaveBtn, { backgroundColor: noteColor }]}
                onPress={handleSave}
              >
                <Text style={{ color: 'white', fontWeight: '600' }}>保存笔记</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
  },
  title: { fontSize: 24, fontWeight: '700' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  addBtnText: { color: 'white', fontWeight: '600', fontSize: 14 },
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
  list: { padding: 16, paddingBottom: 100 },
  noteCard: {
    flexDirection: 'row',
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10,
    overflow: 'hidden',
  },
  noteColorBar: { width: 4 },
  noteBody: { flex: 1, padding: 14 },
  noteHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 },
  noteTitle: { fontSize: 15, fontWeight: '700', flex: 1 },
  noteActions: { flexDirection: 'row', gap: 10 },
  noteActionBtn: { padding: 4 },
  noteContent: { fontSize: 14, lineHeight: 20 },
  quoteBox: {
    marginTop: 10,
    padding: 10,
    borderRadius: 8,
    borderLeftWidth: 3,
  },
  quoteText: { fontSize: 13, lineHeight: 20, fontStyle: 'italic' },
  noteMeta: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  noteBook: { fontSize: 11 },
  noteDate: { fontSize: 11 },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  emptyEmoji: { fontSize: 56, marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: '700', marginBottom: 8 },
  emptySubtitle: { fontSize: 14, textAlign: 'center', lineHeight: 22, marginBottom: 24 },
  emptyAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modal: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: height * 0.8,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 18, fontWeight: '700' },
  colorPicker: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  colorDot: { width: 28, height: 28, borderRadius: 14 },
  colorDotSelected: { borderWidth: 3, borderColor: 'white', transform: [{ scale: 1.2 }] },
  titleInput: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    marginBottom: 10,
  },
  contentInput: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    minHeight: 150,
    textAlignVertical: 'top',
    marginBottom: 16,
  },
  modalActions: { flexDirection: 'row', gap: 12 },
  modalCancelBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  modalSaveBtn: { flex: 2, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
});
