import { useAppStore } from '../store/useAppStore';
import { Themes } from '../constants/colors';

export function useTheme() {
  const settings = useAppStore((s) => s.settings);
  const theme = Themes[settings.theme];
  return { theme, themeName: settings.theme };
}
