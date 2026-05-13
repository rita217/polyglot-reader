import React, { useRef, useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  ScrollView, Animated, PanResponder, Dimensions,
  KeyboardAvoidingView, Platform, Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { Themes, Colors } from '../constants/colors';
import { Note } from '../types';

const { width, height } = Dimensions.get('window');
const PANEL_WIDTH = Math.min(340, width * 0.85);
const PANEL_HEIGHT = height * 0.55;
const BUTTON_SIZE = 52;

// Initial position: right side, 1/3 from top
const INITIAL_X = width - BUTTON_SIZE - 12;
const INITIAL_Y = height * 0.28;

export default function FloatingPanel() {
  const {
    settings, draft, updateDraft, notes, addNote, removeNote, updateNote,
    isFloatingPanelOpen, toggleFloatingPanel, floatingPanelTab, setFloatingPanelTab,
  } = useAppStore();
  const theme = Themes[settings.theme];

  const pan = useRef(new Animated.ValueXY({ x: INITIAL_X, y: INITIAL_Y })).current;
  const [isDragging, setIsDragging] = useState(false);
  const [panelPosition, setPanelPosition] = useState({ x: INITIAL_X, y: INITIAL_Y });
  const lastPosition = useRef({ x: INITIAL_X, y: INITIAL_Y });

  const [newNoteTitle, setNewNoteTitle] = useState('');
  const [newNoteContent, setNewNoteContent] = useState('');
  const [showNewNote, setShowNewNote] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);

  // Drag handler for the floating button
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gs) =>
        Math.abs(gs.dx) > 3 || Math.abs(gs.dy) > 3,

      onPanResponderGrant: () => {
        setIsDragging(false);
        pan.setOffset({ x: lastPosition.current.x, y: lastPosition.current.y });
        pan.setValue({ x: 0, y: 0 });
      },

      onPanResponderMove: (_, gs) => {
        if (Math.abs(gs.dx) > 5 || Math.abs(gs.dy) > 5) {
          setIsDragging(true);
        }
        Animated.event([null, { dx: pan.x, dy: pan.y }], {
          useNativeDriver: false,
        })(_, gs);
      },

      onPanResponderRelease: (_, gs) => {
        pan.flattenOffset();
        const newX = Math.max(8, Math.min(width - BUTTON_SIZE - 8, lastPosition.current.x + gs.dx));
        const newY = Math.max(60, Math.min(height - BUTTON_SIZE - 80, lastPosition.current.y + gs.dy));
        lastPosition.current = { x: newX, y: newY };
        setPanelPosition({ x: newX, y: newY });
        pan.setValue({ x: newX, y: newY });
      },
    })
  ).current;

  const handleButtonPress = useCallback(() => {
    if (!isDragging) {
      toggleFloatingPanel();
    }
    setIsDragging(false);
  }, [isDragging, toggleFloatingPanel]);

  const handleSaveNote = useCallback(async () => {
    if (!newNoteContent.trim()) return;
    const newNote: Note = {
      id: `note_${Date.now()}`,
      title: newNoteTitle || '快速笔记',
      content: newNoteContent,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      color: Colors.primary,
      tags: [],
    };
    await addNote(newNote);
    setNewNoteTitle('');
    setNewNoteContent('');
    setShowNewNote(false);
  }, [newNoteTitle, newNoteContent]);

  const handleUpdateNote = useCallback(async () => {
    if (!editingNote) return;
    await updateNote(editingNote.id, {
      title: editingNote.title,
      content: editingNote.content,
    });
    setEditingNote(null);
  }, [editingNote]);

  // Panel position relative to button
  const getPanelStyle = () => {
    const btnX = panelPosition.x;
    const btnY = panelPosition.y;
    let panelX = btnX - PANEL_WIDTH - 8;
    let panelY = btnY;

    // Keep panel within screen bounds
    if (panelX < 8) panelX = btnX + BUTTON_SIZE + 8;
    if (panelY + PANEL_HEIGHT > height - 80) panelY = height - PANEL_HEIGHT - 80;
    if (panelY < 60) panelY = 60;

    return { left: panelX, top: panelY };
  };

  return (
    <>
      {/* Floating Button */}
      <Animated.View
        style={[
          styles.floatingButton,
          { transform: [{ translateX: pan.x }, { translateY: pan.y }] },
        ]}
        {...panResponder.panHandlers}
      >
        <TouchableOpacity
          style={[
            styles.buttonInner,
            { backgroundColor: isFloatingPanelOpen ? Colors.primary : Colors.floatingBg },
          ]}
          onPress={handleButtonPress}
          activeOpacity={0.85}
        >
          <Ionicons
            name={isFloatingPanelOpen ? 'close' : floatingPanelTab === 'draft' ? 'pencil' : 'document-text'}
            size={22}
            color="white"
          />
        </TouchableOpacity>
      </Animated.View>

      {/* Floating Panel */}
      {isFloatingPanelOpen && (
        <View
          style={[
            styles.panel,
            getPanelStyle(),
            {
              backgroundColor: Colors.floatingBg,
              borderColor: Colors.floatingBorder,
            },
          ]}
        >
          {/* Panel Header - Tabs */}
          <View style={styles.panelHeader}>
            <TouchableOpacity
              style={[styles.tab, floatingPanelTab === 'draft' && styles.activeTab]}
              onPress={() => setFloatingPanelTab('draft')}
            >
              <Ionicons name="pencil" size={14} color={floatingPanelTab === 'draft' ? Colors.primary : '#94A3B8'} />
              <Text style={[styles.tabText, floatingPanelTab === 'draft' && styles.activeTabText]}>草稿</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, floatingPanelTab === 'notes' && styles.activeTab]}
              onPress={() => setFloatingPanelTab('notes')}
            >
              <Ionicons name="document-text" size={14} color={floatingPanelTab === 'notes' ? Colors.primary : '#94A3B8'} />
              <Text style={[styles.tabText, floatingPanelTab === 'notes' && styles.activeTabText]}>
                笔记 {notes.length > 0 ? `(${notes.length})` : ''}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={toggleFloatingPanel} style={styles.closeBtn}>
              <Ionicons name="chevron-down" size={18} color="#94A3B8" />
            </TouchableOpacity>
          </View>

          {/* Draft Tab */}
          {floatingPanelTab === 'draft' && (
            <View style={styles.panelContent}>
              <View style={styles.draftHeader}>
                <Text style={styles.draftLabel}>草稿本</Text>
                <Text style={styles.draftSaved}>
                  {draft.updatedAt ? `已保存 ${new Date(draft.updatedAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}` : ''}
                </Text>
              </View>
              <TextInput
                style={styles.draftInput}
                placeholder="在这里快速记录想法、笔记、翻译..."
                placeholderTextColor="#475569"
                multiline
                value={draft.content}
                onChangeText={updateDraft}
                textAlignVertical="top"
                autoCorrect={false}
                spellCheck={false}
              />
              <View style={styles.draftActions}>
                <TouchableOpacity
                  style={styles.draftActionBtn}
                  onPress={() => updateDraft('')}
                >
                  <Ionicons name="trash-outline" size={14} color="#94A3B8" />
                  <Text style={styles.draftActionText}>清空</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.draftActionBtn, { backgroundColor: 'rgba(79,70,229,0.2)' }]}
                  onPress={async () => {
                    if (draft.content.trim()) {
                      const note: Note = {
                        id: `note_draft_${Date.now()}`,
                        title: '草稿转笔记',
                        content: draft.content,
                        createdAt: Date.now(),
                        updatedAt: Date.now(),
                        color: Colors.primary,
                        tags: ['草稿'],
                      };
                      await addNote(note);
                      await updateDraft('');
                    }
                  }}
                >
                  <Ionicons name="save-outline" size={14} color={Colors.primaryLight} />
                  <Text style={[styles.draftActionText, { color: Colors.primaryLight }]}>转为笔记</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Notes Tab */}
          {floatingPanelTab === 'notes' && (
            <View style={styles.panelContent}>
              {/* New Note Button */}
              {!showNewNote ? (
                <TouchableOpacity
                  style={styles.newNoteBtn}
                  onPress={() => setShowNewNote(true)}
                >
                  <Ionicons name="add-circle" size={16} color={Colors.primary} />
                  <Text style={styles.newNoteBtnText}>新建笔记</Text>
                </TouchableOpacity>
              ) : (
                <View style={styles.newNoteForm}>
                  <TextInput
                    style={styles.newNoteTitleInput}
                    placeholder="笔记标题..."
                    placeholderTextColor="#475569"
                    value={newNoteTitle}
                    onChangeText={setNewNoteTitle}
                  />
                  <TextInput
                    style={styles.newNoteContentInput}
                    placeholder="笔记内容..."
                    placeholderTextColor="#475569"
                    multiline
                    value={newNoteContent}
                    onChangeText={setNewNoteContent}
                    autoFocus
                  />
                  <View style={styles.newNoteActions}>
                    <TouchableOpacity onPress={() => setShowNewNote(false)} style={styles.cancelBtn}>
                      <Text style={styles.cancelBtnText}>取消</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={handleSaveNote} style={styles.saveBtn}>
                      <Text style={styles.saveBtnText}>保存</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {/* Notes List */}
              <ScrollView style={styles.notesList} showsVerticalScrollIndicator={false}>
                {notes.length === 0 ? (
                  <Text style={styles.emptyNotesText}>还没有笔记，点击上方添加</Text>
                ) : (
                  notes.slice().reverse().map(note => (
                    <View key={note.id} style={styles.noteCard}>
                      {editingNote?.id === note.id ? (
                        <View>
                          <TextInput
                            style={styles.editTitleInput}
                            value={editingNote.title}
                            onChangeText={t => setEditingNote({ ...editingNote, title: t })}
                          />
                          <TextInput
                            style={styles.editContentInput}
                            value={editingNote.content}
                            onChangeText={c => setEditingNote({ ...editingNote, content: c })}
                            multiline
                          />
                          <View style={styles.editActions}>
                            <TouchableOpacity onPress={() => setEditingNote(null)}>
                              <Text style={styles.cancelBtnText}>取消</Text>
                            </TouchableOpacity>
                            <TouchableOpacity onPress={handleUpdateNote}>
                              <Text style={styles.saveBtnText}>保存</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      ) : (
                        <View>
                          <View style={styles.noteCardHeader}>
                            <Text style={styles.noteCardTitle} numberOfLines={1}>{note.title}</Text>
                            <View style={styles.noteCardActions}>
                              <TouchableOpacity onPress={() => setEditingNote(note)}>
                                <Ionicons name="pencil" size={14} color="#94A3B8" />
                              </TouchableOpacity>
                              <TouchableOpacity onPress={() => removeNote(note.id)}>
                                <Ionicons name="trash" size={14} color="#EF4444" />
                              </TouchableOpacity>
                            </View>
                          </View>
                          <Text style={styles.noteCardContent} numberOfLines={3}>{note.content}</Text>
                          {note.bookTitle && (
                            <Text style={styles.noteCardBook}>📖 {note.bookTitle}</Text>
                          )}
                        </View>
                      )}
                    </View>
                  ))
                )}
              </ScrollView>
            </View>
          )}
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  floatingButton: {
    position: 'absolute',
    zIndex: 1000,
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
  },
  buttonInner: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  panel: {
    position: 'absolute',
    width: PANEL_WIDTH,
    height: PANEL_HEIGHT,
    borderRadius: 16,
    borderWidth: 1,
    zIndex: 999,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 16,
    overflow: 'hidden',
  },
  panelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginRight: 4,
  },
  activeTab: { backgroundColor: 'rgba(79,70,229,0.2)' },
  tabText: { fontSize: 13, color: '#94A3B8', fontWeight: '500' },
  activeTabText: { color: Colors.primaryLight },
  closeBtn: { marginLeft: 'auto', padding: 4 },
  panelContent: { flex: 1, padding: 12 },
  draftHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  draftLabel: { fontSize: 12, color: '#94A3B8', fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  draftSaved: { fontSize: 10, color: '#475569' },
  draftInput: {
    flex: 1,
    color: '#F1F5F9',
    fontSize: 14,
    lineHeight: 22,
    textAlignVertical: 'top',
    paddingBottom: 8,
  },
  draftActions: { flexDirection: 'row', gap: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)' },
  draftActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  draftActionText: { fontSize: 12, color: '#94A3B8' },
  newNoteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: 'rgba(79,70,229,0.15)',
    marginBottom: 10,
  },
  newNoteBtnText: { color: Colors.primaryLight, fontSize: 13, fontWeight: '600' },
  newNoteForm: { marginBottom: 10 },
  newNoteTitleInput: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 8,
    padding: 8,
    color: '#F1F5F9',
    fontSize: 13,
    marginBottom: 6,
  },
  newNoteContentInput: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 8,
    padding: 8,
    color: '#F1F5F9',
    fontSize: 13,
    minHeight: 60,
    textAlignVertical: 'top',
    marginBottom: 6,
  },
  newNoteActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
  cancelBtn: { paddingHorizontal: 12, paddingVertical: 6 },
  cancelBtnText: { color: '#94A3B8', fontSize: 13 },
  saveBtn: { backgroundColor: Colors.primary, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 8 },
  saveBtnText: { color: 'white', fontSize: 13, fontWeight: '600' },
  notesList: { flex: 1 },
  emptyNotesText: { color: '#475569', fontSize: 13, textAlign: 'center', marginTop: 20 },
  noteCard: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
  },
  noteCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  noteCardTitle: { color: '#F1F5F9', fontSize: 13, fontWeight: '600', flex: 1 },
  noteCardActions: { flexDirection: 'row', gap: 10 },
  noteCardContent: { color: '#94A3B8', fontSize: 12, lineHeight: 18 },
  noteCardBook: { color: '#475569', fontSize: 11, marginTop: 4 },
  editTitleInput: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 6,
    padding: 6,
    color: '#F1F5F9',
    fontSize: 13,
    marginBottom: 4,
  },
  editContentInput: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 6,
    padding: 6,
    color: '#F1F5F9',
    fontSize: 12,
    minHeight: 50,
    textAlignVertical: 'top',
    marginBottom: 4,
  },
  editActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
});
