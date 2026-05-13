// ============================================================
// Color Palette for PolyglotReader
// ============================================================

export const Colors = {
  // Primary brand colors
  primary: '#4F46E5',       // Indigo
  primaryLight: '#818CF8',
  primaryDark: '#3730A3',

  // Secondary accent
  secondary: '#10B981',     // Emerald
  secondaryLight: '#6EE7B7',

  // Language-specific accent colors
  english: '#3B82F6',       // Blue
  japanese: '#EF4444',      // Red
  korean: '#8B5CF6',        // Purple
  chinese: '#F59E0B',       // Amber

  // Semantic colors
  success: '#22C55E',
  warning: '#F59E0B',
  error: '#EF4444',
  info: '#3B82F6',

  // Neutral palette
  white: '#FFFFFF',
  black: '#000000',
  gray50: '#F9FAFB',
  gray100: '#F3F4F6',
  gray200: '#E5E7EB',
  gray300: '#D1D5DB',
  gray400: '#9CA3AF',
  gray500: '#6B7280',
  gray600: '#4B5563',
  gray700: '#374151',
  gray800: '#1F2937',
  gray900: '#111827',

  // Theme backgrounds
  lightBg: '#FFFFFF',
  darkBg: '#0F172A',
  sepiaBg: '#F5F0E8',

  // Floating panel
  floatingBg: 'rgba(15, 23, 42, 0.95)',
  floatingBorder: 'rgba(79, 70, 229, 0.4)',

  // Highlight colors for text selection
  highlightYellow: 'rgba(253, 224, 71, 0.4)',
  highlightBlue: 'rgba(96, 165, 250, 0.4)',
  highlightGreen: 'rgba(74, 222, 128, 0.4)',
  highlightPink: 'rgba(249, 168, 212, 0.4)',
};

export const Themes = {
  light: {
    background: Colors.lightBg,
    surface: Colors.gray50,
    text: Colors.gray900,
    textSecondary: Colors.gray600,
    border: Colors.gray200,
    card: Colors.white,
    icon: Colors.gray700,
  },
  dark: {
    background: Colors.darkBg,
    surface: '#1E293B',
    text: '#F1F5F9',
    textSecondary: '#94A3B8',
    border: '#334155',
    card: '#1E293B',
    icon: '#CBD5E1',
  },
  sepia: {
    background: Colors.sepiaBg,
    surface: '#EDE8DF',
    text: '#3D2B1F',
    textSecondary: '#7C5C4A',
    border: '#D4C5B2',
    card: '#F5F0E8',
    icon: '#5C4033',
  },
};
