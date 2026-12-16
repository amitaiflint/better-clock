import { useSyncExternalStore } from 'react';
import { Appearance, useColorScheme } from 'react-native';

// צבעי האפליקציה במקום אחד, ל-light mode ול-dark mode
export interface AppColors {
  background: string;      // רקע המסך הראשי (רשימת ההתראות)
  sheet: string;           // רקע מסך הוספת התראה
  surface: string;         // כרטיסים, בלוקים ופופאפים
  surfaceDisabled: string; // רקע של שורה לא פעילה
  sheetSurface: string;    // רקע ההגדרות והפופאפים בתוך מסך הוספת התראה (בהיר יותר מהרקע שלו, כדי שיהיה הבדל גם ב-dark)
  sheetDivider: string;    // קווים מפרידים על sheetSurface
  selectedBg: string;      // רקע כרטיס שעון שנבחר (בלחיצה ארוכה): אפור-שחור
  selectedBorder: string;  // מסגרת כרטיס שנבחר
  text: string;
  textSecondary: string;
  divider: string;
  dividerStrong: string;
  accent: string;
  danger: string;          // מחיקה
  dangerSoft: string;      // הודעות שגיאה (עדין יותר)
  switchOff: string;
  switchDisabled: string;
  segmentBorder: string;
  chrome: string;          // כותרת עליונה ותפריט הטאבים
  chromeBorder: string;
  tabInactive: string;
}

const lightColors: AppColors = {
  background: '#F2F2F7',
  sheet: '#F2F2F7',
  surface: '#FFFFFF',
  surfaceDisabled: '#E8E8ED',
  sheetSurface: '#FFFFFF',
  sheetDivider: '#E5E5EA',
  selectedBg: '#DCDCE0',
  selectedBorder: '#5A5A5F',
  text: '#000000',
  textSecondary: '#8E8E93',
  divider: '#E5E5EA',
  dividerStrong: '#C6C6C8',
  accent: '#007AFF',
  danger: '#FF3B30',
  dangerSoft: '#C4605A',
  switchOff: '#E5E5EA',
  switchDisabled: '#D1D1D6',
  segmentBorder: '#D1D1D6',
  chrome: '#FFFFFF',
  chromeBorder: '#E0E0E0',
  tabInactive: '#666666',
};

const darkColors: AppColors = {
  background: '#000000',
  sheet: '#121212',
  surface: '#1C1C1E',
  surfaceDisabled: '#151517',
  sheetSurface: '#2C2C2E',
  sheetDivider: '#48484A',
  selectedBg: '#2E2E31',
  selectedBorder: '#A1A1A6',
  text: '#FFFFFF',
  textSecondary: '#8E8E93',
  divider: '#333333',
  dividerStrong: '#444444',
  accent: '#007AFF',
  danger: '#FF3B30',
  dangerSoft: '#E8928A',
  switchOff: '#39393D',
  switchDisabled: '#2C2C2E',
  segmentBorder: '#3A3A3C',
  chrome: '#121212',
  chromeBorder: '#333333',
  tabInactive: '#888888',
};

export type ThemeMode = 'system' | 'light' | 'dark';

// בחירת המשתמש (לפי המכשיר / בהיר / כהה). כרגע היא לא נשמרת בין הפעלות של האפליקציה.
// כשתוסיף שמירה (למשל AsyncStorage), טען את הערך בהפעלה וקרא ל-setThemeMode.
let currentMode: ThemeMode = 'system';
const listeners = new Set<() => void>();

export function getThemeMode(): ThemeMode {
  return currentMode;
}

export function setThemeMode(mode: ThemeMode) {
  if (mode === currentMode) return;
  currentMode = mode;
  // גורם ל-useColorScheme בכל האפליקציה (כולל רכיבים מקוריים) להחזיר את הבחירה
  Appearance.setColorScheme(mode === 'system' ? 'auto' : mode);
  listeners.forEach(l => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function useThemeMode(): ThemeMode {
  return useSyncExternalStore(subscribe, getThemeMode, getThemeMode);
}

export function useAppTheme() {
  const scheme = useColorScheme();
  const mode = useThemeMode();
  const isDark = scheme === 'dark';
  return { isDark, mode, colors: isDark ? darkColors : lightColors };
}
