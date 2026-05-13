import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Switch, Alert, Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../../src/store/useAppStore';
import { Themes, Colors } from '../../src/constants/colors';
import aiService from '../../src/services/aiService';

export default function SettingsScreen() {
  const { settings, updateSettings } = useAppStore();
  const theme = Themes[settings.theme];
  const [apiKeyInput, setApiKeyInput] = useState(settings.openAIKey || '');
  const [showApiKey, setShowApiKey] = useState(false);
  const [testingKey, setTestingKey] = useState(false);

  const handleSaveApiKey = async () => {
    await updateSettings({ openAIKey: apiKeyInput });
    aiService.configure({ apiKey: apiKeyInput });
    Alert.alert('已保存', 'API Key 已保存成功！');
  };

  const handleTestApiKey = async () => {
    if (!apiKeyInput) {
      Alert.alert('请先输入 API Key');
      return;
    }
    setTestingKey(true);
    try {
      aiService.configure({ apiKey: apiKeyInput });
      const result = await aiService.translateText('Hello', 'en', 'zh');
      Alert.alert('连接成功 ✅', `API Key 有效！\n测试翻译：${result}`);
    } catch (error: any) {
      Alert.alert('连接失败 ❌', error.message || '请检查 API Key 是否正确。');
    } finally {
      setTestingKey(false);
    }
  };

  const Section = ({ title }: { title: string }) => (
    <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>{title}</Text>
  );

  const SettingRow = ({
    icon, label, value, onPress, rightElement,
  }: {
    icon: string; label: string; value?: string; onPress?: () => void; rightElement?: React.ReactNode;
  }) => (
    <TouchableOpacity
      style={[styles.settingRow, { backgroundColor: theme.card, borderColor: theme.border }]}
      onPress={onPress}
      disabled={!onPress && !rightElement}
      activeOpacity={onPress ? 0.7 : 1}
    >
      <View style={[styles.settingIcon, { backgroundColor: Colors.primary + '15' }]}>
        <Ionicons name={icon as any} size={18} color={Colors.primary} />
      </View>
      <Text style={[styles.settingLabel, { color: theme.text }]}>{label}</Text>
      <View style={styles.settingRight}>
        {value && <Text style={[styles.settingValue, { color: theme.textSecondary }]}>{value}</Text>}
        {rightElement}
        {onPress && <Ionicons name="chevron-forward" size={16} color={theme.textSecondary} />}
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: theme.text }]}>设置</Text>

        {/* AI Configuration */}
        <Section title="AI 功能配置" />
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>
            🤖 OpenAI API Key
          </Text>
          <Text style={[styles.cardDesc, { color: theme.textSecondary }]}>
            配置 API Key 以启用 AI 深度解读、生词释义和练习题生成功能。
          </Text>
          <View style={[styles.apiKeyInput, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <TextInput
              style={[styles.apiKeyText, { color: theme.text }]}
              value={apiKeyInput}
              onChangeText={setApiKeyInput}
              placeholder="sk-..."
              placeholderTextColor={theme.textSecondary}
              secureTextEntry={!showApiKey}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <TouchableOpacity onPress={() => setShowApiKey(!showApiKey)}>
              <Ionicons name={showApiKey ? 'eye-off' : 'eye'} size={18} color={theme.textSecondary} />
            </TouchableOpacity>
          </View>
          <View style={styles.apiKeyActions}>
            <TouchableOpacity
              style={[styles.testBtn, { borderColor: Colors.primary }]}
              onPress={handleTestApiKey}
              disabled={testingKey}
            >
              <Text style={[styles.testBtnText, { color: Colors.primary }]}>
                {testingKey ? '测试中...' : '测试连接'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.saveBtn, { backgroundColor: Colors.primary }]}
              onPress={handleSaveApiKey}
            >
              <Text style={styles.saveBtnText}>保存</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity onPress={() => Linking.openURL('https://platform.openai.com/api-keys')}>
            <Text style={[styles.linkText, { color: Colors.primary }]}>
              → 获取 OpenAI API Key
            </Text>
          </TouchableOpacity>
        </View>

        {/* Appearance */}
        <Section title="外观设置" />
        <SettingRow
          icon="color-palette"
          label="主题"
          value={settings.theme === 'light' ? '浅色' : settings.theme === 'dark' ? '深色' : '护眼'}
          onPress={() => {
            const themes = ['light', 'dark', 'sepia'] as const;
            const next = themes[(themes.indexOf(settings.theme) + 1) % themes.length];
            updateSettings({ theme: next });
          }}
        />
        <SettingRow
          icon="text"
          label="字体大小"
          value={`${settings.fontSize}px`}
          rightElement={
            <View style={styles.stepperRow}>
              <TouchableOpacity
                style={styles.stepperBtn}
                onPress={() => updateSettings({ fontSize: Math.max(12, settings.fontSize - 1) })}
              >
                <Text style={styles.stepperText}>−</Text>
              </TouchableOpacity>
              <Text style={[styles.stepperValue, { color: theme.text }]}>{settings.fontSize}</Text>
              <TouchableOpacity
                style={styles.stepperBtn}
                onPress={() => updateSettings({ fontSize: Math.min(28, settings.fontSize + 1) })}
              >
                <Text style={styles.stepperText}>+</Text>
              </TouchableOpacity>
            </View>
          }
        />

        {/* Reading */}
        <Section title="阅读设置" />
        <SettingRow
          icon="volume-high"
          label="朗读功能"
          rightElement={
            <Switch
              value={settings.ttsEnabled}
              onValueChange={(v) => updateSettings({ ttsEnabled: v })}
              trackColor={{ true: Colors.primary }}
            />
          }
        />
        <SettingRow
          icon="speedometer"
          label="朗读速度"
          value={`${settings.ttsSpeed}x`}
          rightElement={
            <View style={styles.stepperRow}>
              <TouchableOpacity
                style={styles.stepperBtn}
                onPress={() => updateSettings({ ttsSpeed: Math.max(0.5, parseFloat((settings.ttsSpeed - 0.1).toFixed(1))) })}
              >
                <Text style={styles.stepperText}>−</Text>
              </TouchableOpacity>
              <Text style={[styles.stepperValue, { color: theme.text }]}>{settings.ttsSpeed}x</Text>
              <TouchableOpacity
                style={styles.stepperBtn}
                onPress={() => updateSettings({ ttsSpeed: Math.min(2.0, parseFloat((settings.ttsSpeed + 0.1).toFixed(1))) })}
              >
                <Text style={styles.stepperText}>+</Text>
              </TouchableOpacity>
            </View>
          }
        />

        {/* Language Features */}
        <Section title="语言功能" />
        <SettingRow
          icon="language"
          label="显示日语假名注音"
          rightElement={
            <Switch
              value={settings.showFurigana}
              onValueChange={(v) => updateSettings({ showFurigana: v })}
              trackColor={{ true: Colors.japanese }}
            />
          }
        />
        <SettingRow
          icon="language"
          label="显示中文拼音"
          rightElement={
            <Switch
              value={settings.showPinyin}
              onValueChange={(v) => updateSettings({ showPinyin: v })}
              trackColor={{ true: Colors.chinese }}
            />
          }
        />

        {/* About */}
        <Section title="关于" />
        <SettingRow
          icon="information-circle"
          label="版本"
          value="1.0.0"
        />
        <SettingRow
          icon="logo-github"
          label="开源代码"
          onPress={() => Linking.openURL('https://github.com/yourusername/polyglot-reader')}
        />
        <SettingRow
          icon="document-text"
          label="使用说明"
          onPress={() => Linking.openURL('https://github.com/yourusername/polyglot-reader#readme')}
        />

        {/* Supported Languages */}
        <View style={[styles.langSupportCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>🌐 支持的语言</Text>
          <View style={styles.langGrid}>
            {[
              { flag: '🇬🇧', name: 'English', color: Colors.english },
              { flag: '🇯🇵', name: '日本語', color: Colors.japanese },
              { flag: '🇰🇷', name: '한국어', color: Colors.korean },
              { flag: '🇨🇳', name: '中文', color: Colors.chinese },
            ].map((lang) => (
              <View key={lang.name} style={[styles.langChip, { backgroundColor: lang.color + '15', borderColor: lang.color + '40' }]}>
                <Text style={styles.langFlag}>{lang.flag}</Text>
                <Text style={[styles.langName, { color: lang.color }]}>{lang.name}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20 },
  title: { fontSize: 24, fontWeight: '700', marginBottom: 20 },
  sectionTitle: { fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8, marginTop: 20 },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    marginBottom: 8,
  },
  cardTitle: { fontSize: 16, fontWeight: '700', marginBottom: 6 },
  cardDesc: { fontSize: 13, lineHeight: 20, marginBottom: 12 },
  apiKeyInput: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
    gap: 8,
  },
  apiKeyText: { flex: 1, fontSize: 14 },
  apiKeyActions: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  testBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  testBtnText: { fontWeight: '600', fontSize: 14 },
  saveBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  saveBtnText: { color: 'white', fontWeight: '600', fontSize: 14 },
  linkText: { fontSize: 13, marginTop: 4 },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 6,
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingLabel: { flex: 1, fontSize: 15 },
  settingRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  settingValue: { fontSize: 14 },
  stepperRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepperBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.primary + '20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperText: { color: Colors.primary, fontSize: 18, fontWeight: '600', lineHeight: 22 },
  stepperValue: { fontSize: 14, minWidth: 40, textAlign: 'center' },
  langSupportCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    marginTop: 8,
  },
  langGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  langChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  langFlag: { fontSize: 16 },
  langName: { fontSize: 13, fontWeight: '600' },
});
