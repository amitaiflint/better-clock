import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LanguagePref, deviceLanguage, setLanguage } from '../constants/translations';

// בחירת השפה של המשתמש: לפי המערכת (ברירת מחדל), אנגלית או עברית. נשמרת בזיכרון הטלפון.
const STORAGE_KEY = 'betterclock.language.v1';

interface LanguageState {
  loaded: boolean;
  pref: LanguagePref;
}

let state: LanguageState = { loaded: false, pref: 'system' };
const listeners = new Set<() => void>();

function apply() {
  setLanguage(state.pref === 'system' ? deviceLanguage : state.pref);
}

function setState(patch: Partial<LanguageState>) {
  state = { ...state, ...patch };
  apply();
  listeners.forEach(l => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function getState() {
  return state;
}

export function useLanguagePref(): LanguageState {
  return useSyncExternalStore(subscribe, getState, getState);
}

export function setLanguagePref(pref: LanguagePref) {
  setState({ pref });
  AsyncStorage.setItem(STORAGE_KEY, pref).catch(e => { console.warn('Failed to save language', e); });
}

async function load() {
  try {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    if (stored === 'system' || stored === 'he' || stored === 'en') {
      setState({ loaded: true, pref: stored });
      return;
    }
  } catch (e) {
    console.warn('Failed to read language', e);
  }
  setState({ loaded: true });
}

void load();
