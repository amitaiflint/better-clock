import { t, uses24HourClock } from '../constants/translations';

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
  // תאריך מסוים (חודש 1-12)
  date?: { year: number; month: number; day: number };
  // חזרה לפי שעה: ההתחלה היא hour / minute של ההתראה
  interval?: { endHour: number; endMinute: number; stepSeconds: number };
}

export interface Alarm extends AlarmData {
  id: string;
  isEnabled: boolean;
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
