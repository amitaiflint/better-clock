import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { tArray } from '../constants/translations';
import { Alarm, AlarmData } from '../utils/alarmFormat';

// ה-store של רשימת ההתראות: הנתונים נשמרים בזיכרון הטלפון (AsyncStorage) וחוזרים בהפעלה הבאה.
// כל השמירה והקריאה עוברות דרך הקובץ הזה, ולכן אם בהמשך נחליף את שכבת האחסון, רק כאן משנים.

const STORAGE_KEY = 'betterclock.alarms.v1';

export interface AlarmStoreState {
  loaded: boolean;
  alarms: Alarm[];
  groups: string[];
  nextId: number;
  // לכל קבוצה שכובתה: אילו שעונים היו דולקים ברגע הכיבוי. הדלקה מחדש מדליקה רק אותם
  groupOffMemory: Record<string, string[]>;
}

let state: AlarmStoreState = {
  loaded: false,
  alarms: [],
  groups: [],
  nextId: 1,
  groupOffMemory: {},
};

const listeners = new Set<() => void>();

function setState(patch: Partial<AlarmStoreState>) {
  state = { ...state, ...patch };
  listeners.forEach(l => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function getState() {
  return state;
}

export function useAlarmStore(): AlarmStoreState {
  return useSyncExternalStore(subscribe, getState, getState);
}

// ---------- שמירה ----------

// אם קריאת הנתונים נכשלה, לא כותבים כלום בהפעלה הזו, כדי לא לדרוס נתונים תקינים בנתונים ריקים
let persistEnabled = true;
let writeChain: Promise<void> = Promise.resolve();

function persist() {
  if (!state.loaded || !persistEnabled) return;
  const snapshot = JSON.stringify({
    version: 1,
    alarms: state.alarms,
    groups: state.groups,
    nextId: state.nextId,
    groupOffMemory: state.groupOffMemory,
  });
  // כתיבות בתור, כדי שכתיבה ישנה לא תדרוס כתיבה חדשה
  writeChain = writeChain
    .then(() => AsyncStorage.setItem(STORAGE_KEY, snapshot))
    .catch(e => { console.warn('Failed to save alarms', e); });
}

// ---------- שרשראות ----------

// שרשרת = שעון ראשון (עם שעה קבועה) ושעונים אחריו, שכל אחד מהם מוגדר כ"X דקות אחרי הקודם".
// השעה, הימים, התאריך, הקבוצה, הנודניק ו"מחק אחרי הפעלה" של השעונים שאחרי הראשון נגזרים ממנו, ומחושבים מחדש בכל שינוי.
export interface AlarmEntry {
  alarm: Alarm;       // השעון הראשון (או שעון רגיל)
  followers: Alarm[]; // השעונים שאחריו, לפי הסדר
}

function stripChain(a: Alarm): Alarm {
  const copy = { ...a };
  delete copy.chainParentId;
  delete copy.chainOffset;
  return copy;
}

function shiftDate(date: { year: number; month: number; day: number }, days: number) {
  const d = new Date(date.year, date.month - 1, date.day + days);
  return { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() };
}

function buildChildMap(alarms: Alarm[]) {
  const childOf = new Map<string, Alarm>();
  for (const a of alarms) {
    if (a.chainParentId && !childOf.has(a.chainParentId)) childOf.set(a.chainParentId, a);
  }
  return childOf;
}

// השעונים שאחרי השעון הראשון, לפי הסדר
export function getChainFollowers(alarms: Alarm[], headId: string): Alarm[] {
  const childOf = buildChildMap(alarms);
  const followers: Alarm[] = [];
  const seen = new Set<string>([headId]);
  let child = childOf.get(headId);
  while (child && !seen.has(child.id)) {
    seen.add(child.id);
    followers.push(child);
    child = childOf.get(child.id);
  }
  return followers;
}

// כל השעונים הראשיים (רגילים ושעונים ראשונים בשרשרת) עם השעונים שאחריהם
export function buildEntries(alarms: Alarm[]): AlarmEntry[] {
  return alarms
    .filter(a => !a.chainParentId)
    .map(a => ({ alarm: a, followers: getChainFollowers(alarms, a.id) }));
}

// מחשב מחדש את הנתונים הנגזרים של כל השעונים שאחרי הראשון בשרשראות
function recomputeChains(list: Alarm[]): Alarm[] {
  const ids = new Set(list.map(a => a.id));
  // שעון שהקודם לו לא קיים (נמחק) הופך לשעון ראשון
  const working = list.map(a => (a.chainParentId && !ids.has(a.chainParentId) ? stripChain(a) : a));
  const childOf = buildChildMap(working);
  const derived = new Map<string, Alarm>();

  for (const head of working) {
    if (head.chainParentId) continue;
    const headMinutes = head.hour * 60 + head.minute;
    let cumulative = 0;
    const seen = new Set<string>([head.id]);
    let child = childOf.get(head.id);
    while (child && !seen.has(child.id)) {
      seen.add(child.id);
      cumulative += child.chainOffset ?? 0;
      const total = headMinutes + cumulative;
      const dayShift = Math.floor(total / 1440); // אם השרשרת חוצה חצות, היא עוברת ליום הבא
      const minutesOfDay = total % 1440;
      const next: Alarm = {
        ...child,
        hour: Math.floor(minutesOfDay / 60),
        minute: minutesOfDay % 60,
        repeatDays: head.repeatDays.map(d => (d + dayShift) % 7),
        isOneTime: head.isOneTime,
        group: head.group,
        snooze: head.snooze,
      };
      delete next.interval;
      if (head.date) next.date = shiftDate(head.date, dayShift);
      else delete next.date;
      derived.set(child.id, next);
      child = childOf.get(child.id);
    }
  }
  // שעון עם הפניה לשרשרת שלא הגיעו אליו (מעגל) הופך לשעון ראשון
  return working.map(a => {
    if (!a.chainParentId) return a;
    return derived.get(a.id) ?? stripChain(a);
  });
}

// מוחק שעון אחד מהרשימה. השעון שאחריו בשרשרת מתחבר לשעון שלפניו (והשעה שלו לא משתנה),
// ואם נמחק השעון הראשון, השעון הבא הופך לראשון
function removeOne(list: Alarm[], id: string): Alarm[] {
  const removed = list.find(a => a.id === id);
  if (!removed) return list;
  return list
    .filter(a => a.id !== id)
    .map(a => {
      if (a.chainParentId !== id) return a;
      if (removed.chainParentId) return { ...a, chainParentId: removed.chainParentId, chainOffset: (a.chainOffset ?? 0) + (removed.chainOffset ?? 0) };
      return stripChain(a);
    });
}

// ---------- תאריכים שעברו ----------

// שעון עם תאריך מסוים שהתאריך שלו עבר:
//  - "מחק אחרי הפעלה" דלוק: השעון נמחק (כמו אחרי צלצול)
//  - אחרת: הופך לשעון רגיל, כבוי, בלי תאריך
// בשרשרת ההחלטה היא לכל השרשרת יחד, ולפי הצלצול האחרון בה
function normalizeExpired(alarms: Alarm[], now: Date = new Date()): Alarm[] {
  const byId = new Map(alarms.map(a => [a.id, a]));
  const rootOf = (a: Alarm): string => {
    let cur = a;
    const seen = new Set<string>();
    while (cur.chainParentId && byId.has(cur.chainParentId) && !seen.has(cur.id)) {
      seen.add(cur.id);
      cur = byId.get(cur.chainParentId)!;
    }
    return cur.id;
  };
  const whenOf = (a: Alarm) => new Date(a.date!.year, a.date!.month - 1, a.date!.day, a.hour, a.minute).getTime();

  const lastRing = new Map<string, number>();
  for (const a of alarms) {
    if (!a.date) continue;
    const root = rootOf(a);
    lastRing.set(root, Math.max(lastRing.get(root) ?? 0, whenOf(a)));
  }

  let changed = false;
  const result: Alarm[] = [];
  for (const a of alarms) {
    if (a.date && (lastRing.get(rootOf(a)) ?? 0) <= now.getTime()) {
      changed = true;
      if (a.isOneTime) continue;
      const regular: Alarm = { ...a, isEnabled: false };
      delete regular.date;
      result.push(regular);
      continue;
    }
    result.push(a);
  }
  return changed ? recomputeChains(result) : alarms;
}

export function refreshExpired() {
  if (!state.loaded) return;
  const next = normalizeExpired(state.alarms);
  if (next !== state.alarms) {
    setState({ alarms: next });
    persist();
  }
}

// ---------- טעינה ----------

async function load() {
  let stored: string | null = null;
  try {
    stored = await AsyncStorage.getItem(STORAGE_KEY);
  } catch (e) {
    console.warn('Failed to read alarms', e);
    persistEnabled = false;
  }

  if (stored) {
    try {
      const data = JSON.parse(stored);
      const alarms: Alarm[] = Array.isArray(data.alarms) ? data.alarms : [];
      const groups: string[] = Array.isArray(data.groups) ? data.groups : [];
      const mem = data.groupOffMemory;
      const groupOffMemory: Record<string, string[]> = mem && typeof mem === 'object' && !Array.isArray(mem) ? mem : {};
      const maxId = alarms.reduce((max, a) => Math.max(max, Number(a.id) || 0), 0);
      const nextId = Math.max(Number(data.nextId) || 1, maxId + 1);
      const normalized = normalizeExpired(alarms);
      setState({ loaded: true, alarms: recomputeChains(normalized), groups, nextId, groupOffMemory });
      if (normalized !== alarms) persist();
      return;
    } catch (e) {
      console.warn('Stored alarms are corrupted, starting fresh', e);
    }
  }

  // הפעלה ראשונה: הקבוצות הראשוניות בשפת האפליקציה
  setState({ loaded: true, alarms: [], groups: tArray('defaultGroups'), nextId: 1, groupOffMemory: {} });
  persist();
}

// ---------- פעולות ----------

function withGroup(groups: string[], group?: string) {
  return group && !groups.includes(group) ? [...groups, group] : groups;
}

export function addAlarm(data: AlarmData) {
  const alarm: Alarm = { ...data, id: String(state.nextId), isEnabled: true };
  setState({
    alarms: [...state.alarms, alarm],
    groups: withGroup(state.groups, data.group),
    nextId: state.nextId + 1,
  });
  persist();
}

// שעון חדש בסוף השרשרת של שעון ראשון: offsetMinutes דקות אחרי השעון האחרון בשרשרת
export function addChainAlarm(headId: string, data: AlarmData, offsetMinutes: number) {
  const head = state.alarms.find(a => a.id === headId);
  if (!head) return;
  const followers = getChainFollowers(state.alarms, headId);
  const last = followers.length > 0 ? followers[followers.length - 1] : head;
  const alarm: Alarm = { ...data, id: String(state.nextId), isEnabled: true, chainParentId: last.id, chainOffset: offsetMinutes };
  setState({
    alarms: recomputeChains([...state.alarms, alarm]),
    nextId: state.nextId + 1,
  });
  persist();
}

// שמירה של עריכה מחליפה את כל הנתונים, ומדליקה את השעון.
// בשעון בשרשרת אפשר גם לעדכן את ההפרש מהשעון הקודם (offsetMinutes)
export function updateAlarm(id: string, data: AlarmData, offsetMinutes?: number) {
  const existing = state.alarms.find(a => a.id === id);
  if (!existing) return;
  const replaced: Alarm = { ...data, id, isEnabled: true };
  if (existing.chainParentId) {
    replaced.chainParentId = existing.chainParentId;
    replaced.chainOffset = offsetMinutes ?? existing.chainOffset;
  } else {
    delete replaced.chainParentId;
    delete replaced.chainOffset;
  }
  setState({
    alarms: recomputeChains(state.alarms.map(a => (a.id === id ? replaced : a))),
    groups: withGroup(state.groups, data.group),
  });
  persist();
}

// המתג של שעון ראשון בשרשרת מכבה ומדליק את כל השרשרת. המתג של שעון אחר בשרשרת שולט רק בו
export function toggleAlarm(id: string) {
  const alarm = state.alarms.find(a => a.id === id);
  if (!alarm) return;
  const next = !alarm.isEnabled;
  const affected = new Set<string>([id]);
  if (!alarm.chainParentId) {
    for (const f of getChainFollowers(state.alarms, id)) affected.add(f.id);
  }
  setState({ alarms: state.alarms.map(a => (affected.has(a.id) ? { ...a, isEnabled: next } : a)) });
  persist();
}

export function deleteAlarms(ids: string[]) {
  if (ids.length === 0) return;
  let list = state.alarms;
  for (const id of ids) list = removeOne(list, id);
  setState({ alarms: recomputeChains(list) });
  persist();
}

// ---------- דלקה/כיבוי של קבוצה ----------

// קבוצה "דולקת" אם לפחות שעון אחד בה דולק (אם כולם כבויים, גם ידנית, היא כבויה)
export function isGroupOn(alarms: Alarm[], group: string): boolean {
  return alarms.some(a => a.group === group && a.isEnabled);
}

// קבוצה דולקת: מכבה את המתגים של כל השעונים שלה, ושומר אילו היו דולקים.
// קבוצה כבויה: מדליקה רק את מה ששמור (שעונים שהיו כבויים קודם נשארים כבויים).
// אם אין מה ששמור (כל השעונים כובו ידנית), מדליקה את כולם, כדי שהכפתור לא יהיה "מת".
export function toggleGroup(group: string) {
  const inGroup = state.alarms.filter(a => a.group === group);
  if (inGroup.length === 0) return;
  const memory = { ...state.groupOffMemory };

  if (inGroup.some(a => a.isEnabled)) {
    const onIds = inGroup.filter(a => a.isEnabled).map(a => a.id);
    memory[group] = onIds;
    const off = new Set(onIds);
    setState({
      alarms: state.alarms.map(a => (off.has(a.id) ? { ...a, isEnabled: false } : a)),
      groupOffMemory: memory,
    });
  } else {
    const groupIds = new Set(inGroup.map(a => a.id));
    const remembered = (memory[group] ?? []).filter(id => groupIds.has(id));
    const on = new Set(remembered.length > 0 ? remembered : [...groupIds]);
    delete memory[group];
    setState({
      alarms: state.alarms.map(a => (on.has(a.id) ? { ...a, isEnabled: true } : a)),
      groupOffMemory: memory,
    });
  }
  persist();
}

// ---------- עזרים לתצוגה ----------

// מיון לפי שעת השעון, מוקדם למעלה
export function sortByTime(list: Alarm[]): Alarm[] {
  return [...list].sort(
    (a, b) => (a.hour * 60 + a.minute) - (b.hour * 60 + b.minute) || (Number(a.id) || 0) - (Number(b.id) || 0),
  );
}

// כל הרשומות ממוינות לפי שעת השעון הראשי, מוקדם למעלה
export function sortEntries(entries: AlarmEntry[]): AlarmEntry[] {
  return [...entries].sort(
    (a, b) => (a.alarm.hour * 60 + a.alarm.minute) - (b.alarm.hour * 60 + b.alarm.minute) || (Number(a.alarm.id) || 0) - (Number(b.alarm.id) || 0),
  );
}

AppState.addEventListener('change', status => {
  if (status === 'active') refreshExpired();
});

void load();
