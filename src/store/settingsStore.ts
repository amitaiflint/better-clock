import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// הגדרות כלליות של האפליקציה (לא של שעון מסוים). נשמרות בזיכרון הטלפון.
const STORAGE_KEY = 'betterclock.settings.v1';

export interface SettingsState {
  loaded: boolean;
  // התראה על שעון שפוספס (למשל כשהטלפון היה כבוי בזמן הצלצול). דולקת כברירת מחדל.
  missedAlarmNotification: boolean;
  // פופאפים שמופיעים בשמירת שעון מושתק: אחד לשעון שרק רוטט, ואחד לשעון שלא משמיע כלום (בלי צליל ובלי רטט). דולקים כברירת מחדל.
  showVibrateOnlyWarning: boolean;
  showSilentWarning: boolean;
}

let state: SettingsState = { loaded: false, missedAlarmNotification: true, showVibrateOnlyWarning: true, showSilentWarning: true };
const listeners = new Set<() => void>();
let persistEnabled = true;

function setState(patch: Partial<SettingsState>) {
  state = { ...state, ...patch };
  listeners.forEach(l => l());
}

function persist() {
  if (!persistEnabled) return;
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({
    version: 1,
    missedAlarmNotification: state.missedAlarmNotification,
    showVibrateOnlyWarning: state.showVibrateOnlyWarning,
    showSilentWarning: state.showSilentWarning,
  })).catch(e => { console.warn('Failed to save settings', e); });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function getState() {
  return state;
}

export function useSettings(): SettingsState {
  return useSyncExternalStore(subscribe, getState, getState);
}

export function getSettings(): SettingsState {
  return state;
}

export function setMissedAlarmNotification(value: boolean) {
  setState({ missedAlarmNotification: value });
  persist();
}

export function setShowVibrateOnlyWarning(value: boolean) {
  setState({ showVibrateOnlyWarning: value });
  persist();
}

export function setShowSilentWarning(value: boolean) {
  setState({ showSilentWarning: value });
  persist();
}

async function load() {
  try {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    if (stored) {
      const data = JSON.parse(stored);
      setState({
        loaded: true,
        missedAlarmNotification: typeof data.missedAlarmNotification === 'boolean' ? data.missedAlarmNotification : true,
        // (בגרסה קודמת הייתה הגדרה אחת לשני הפופאפים)
        showVibrateOnlyWarning: typeof data.showVibrateOnlyWarning === 'boolean' ? data.showVibrateOnlyWarning : (typeof data.showMuteWarning === 'boolean' ? data.showMuteWarning : true),
        showSilentWarning: typeof data.showSilentWarning === 'boolean' ? data.showSilentWarning : (typeof data.showMuteWarning === 'boolean' ? data.showMuteWarning : true),
      });
      return;
    }
  } catch (e) {
    console.warn('Failed to read settings', e);
    persistEnabled = false;
  }
  setState({ loaded: true });
}

void load();
