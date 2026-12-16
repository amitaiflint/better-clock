import { t, uses24HourClock } from '../constants/translations';

// דחייה אוטומטית: אם לא עוצרים את השעון, הוא מצלצל שוב אחרי intervalMinutes דקות.
// count = כמה פעמים לצלצל שוב (null = בלי הגבלה, עד שעוצרים אותו)
export interface SnoozeSettings {
  intervalMinutes: number;
  count: number | null;
}

// הנתונים שמסך הוספת ההתראה מחזיר. הזמן נשמר כשדות מובנים, והעיצוב (24/12 שעות) נעשה רק בתצוגה.
export interface AlarmData {
  hour: number;       // 0-23
  minute: number;     // 0-59
  label: string;
  repeatDays: number[];
  group?: string;
  isOneTime: boolean;
  isVibrate: boolean;
  ringtone: string;   // מזהה הצלצול (למשל 'radar')
  soundEnabled: boolean; // כבוי = השעון לא משמיע צלצול (רק רטט, אם הוא דלוק)
  // תאריך מסוים (חודש 1-12)
  date?: { year: number; month: number; day: number };
  // חזרה לפי שעה: ההתחלה היא hour / minute של ההתראה
  interval?: { endHour: number; endMinute: number; stepSeconds: number };
  // דחייה אוטומטית. אם לא מוגדר - אין דחייה אוטומטית
  snooze?: SnoozeSettings;
  // שעון בשרשרת: מזהה השעון הקודם בשרשרת, וכמה דקות אחריו הוא מצלצל.
  // השעה, הימים, התאריך, הקבוצה, הנודניק ו"מחק אחרי הפעלה" של שעון כזה נגזרים מהשעון הראשון (store/alarmStore.ts)
  chainParentId?: string;
  chainOffset?: number;
}

export interface Alarm extends AlarmData {
  id: string;
  isEnabled: boolean;
}

// ההקשר של מסך הוספה/עריכה של שעון בשרשרת
export interface ChainContext {
  head: Alarm;              // השעון הראשון בשרשרת
  previous: Alarm;          // השעון שלפניו בשרשרת
  position: number;         // המקום שלו בשרשרת (הראשון = 1)
  previousCumulative: number; // כמה דקות עברו מהשעון הראשון עד השעון הקודם
}

export const pad2 = (n: number) => n.toString().padStart(2, '0');

// 5400 -> "1h 30m"
export function formatDuration(totalSec: number): string {
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${h ? h + " " + t('hoursShort') : ''} ${m ? m + " " + t('minutesShort') : ''} ${s ? s + " " + t('secondsShort') : ''}`.trim();
}

// שעה לפי הגדרת השעון בטלפון: 24 שעות (08:00) או 12 שעות עם AM/PM (8:00 AM)
export function formatClock(h: number, m: number, is24Hour: boolean = uses24HourClock): string {
  if (is24Hour) return `${pad2(h)}:${pad2(m)}`;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${pad2(m)} ${h < 12 ? 'AM' : 'PM'}`;
}

// שעה לתצוגה בכרטיס: השעה עצמה, ו-AM/PM בנפרד (ריק במצב 24 שעות) כדי שאפשר יהיה להקטין אותו
export function formatClockParts(h: number, m: number, is24Hour: boolean = uses24HourClock): { time: string; suffix: string } {
  if (is24Hour) return { time: `${pad2(h)}:${pad2(m)}`, suffix: '' };
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return { time: `${h12}:${pad2(m)}`, suffix: h < 12 ? 'AM' : 'PM' };
}

// הטקסט הגדול בכרטיס ההתראה
export function formatAlarmTime(a: Pick<AlarmData, 'hour' | 'minute' | 'date' | 'interval'>): string {
  const start = formatClock(a.hour, a.minute);
  if (a.date) {
    return `${pad2(a.date.day)}/${pad2(a.date.month)}/${a.date.year} ${start}`;
  }
  if (a.interval) {
    const end = formatClock(a.interval.endHour, a.interval.endMinute);
    return `${start} - ${end} (${formatDuration(a.interval.stepSeconds)})`;
  }
  return start;
}
