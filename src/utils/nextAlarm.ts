import { t } from '../constants/translations';
import { Alarm, formatClock } from './alarmFormat';

// הרגע הבא שבו השעון מצלצל (או null אם אין כזה)
export function getNextRing(alarm: Alarm, now: Date): Date | null {
  const nowMs = now.getTime();
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();
  // חצות של "היום + dayOffset", ועוד דקות ושניות (גלישה לשעות ולימים נעשית אוטומטית)
  const at = (dayOffset: number, minutes: number, seconds = 0) => new Date(y, m, d + dayOffset, 0, minutes, seconds);
  const startMinutes = alarm.hour * 60 + alarm.minute;

  // תאריך מסוים
  if (alarm.date) {
    const when = new Date(alarm.date.year, alarm.date.month - 1, alarm.date.day, alarm.hour, alarm.minute);
    return when.getTime() > nowMs ? when : null;
  }

  // חזרה לפי שעה: מתחילה בשעת השעון, ומצלצלת כל stepSeconds עד שעת הסיום
  if (alarm.interval) {
    const windowMs = ((alarm.interval.endHour * 60 + alarm.interval.endMinute - startMinutes + 1440) % 1440) * 60000;
    const stepMs = Math.max(1, alarm.interval.stepSeconds) * 1000;
    let best: number | null = null;
    for (const offset of [-1, 0, 1]) {
      const base = at(offset, startMinutes).getTime();
      if (base + windowMs <= nowMs) continue; // החלון הזה כבר נגמר
      const k = nowMs < base ? 0 : Math.floor((nowMs - base) / stepMs) + 1;
      const ring = base + k * stepMs;
      if (ring <= base + windowMs && (best === null || ring < best)) best = ring;
    }
    return best === null ? null : new Date(best);
  }

  // ימים קבועים בשבוע
  if (alarm.repeatDays.length > 0) {
    for (let offset = 0; offset <= 7; offset++) {
      const when = at(offset, startMinutes);
      if (when.getTime() > nowMs && alarm.repeatDays.includes(when.getDay())) return when;
    }
    return null;
  }

  // פעם אחת: היום אם השעה עוד לא עברה, אחרת מחר
  for (let offset = 0; offset <= 1; offset++) {
    const when = at(offset, startMinutes);
    if (when.getTime() > nowMs) return when;
  }
  return null;
}

const UNIT_KEYS = {
  day: ['dayOne', 'dayTwo', 'dayMany'],
  hour: ['hourOne', 'hourTwo', 'hourMany'],
  minute: ['minuteOne', 'minuteTwo', 'minuteMany'],
} as const;

function unitText(unit: keyof typeof UNIT_KEYS, n: number): string {
  const [one, two, many] = UNIT_KEYS[unit];
  if (n === 1) return t(one);
  if (n === 2) return t(two);
  return t(many).replace('{n}', String(n));
}

// "3 שעות ו-20 דקות". מעל יממה: ימים ושעות
function describeDuration(totalMinutes: number): string {
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;

  const parts: string[] = [];
  if (days > 0) {
    parts.push(unitText('day', days));
    if (hours > 0) parts.push(unitText('hour', hours));
  } else if (hours > 0) {
    parts.push(unitText('hour', hours));
    if (minutes > 0) parts.push(unitText('minute', minutes));
  } else {
    parts.push(unitText('minute', minutes));
  }

  if (parts.length === 1) return parts[0];
  const joiner = /^\d/.test(parts[1]) ? t('joinAndNum') : t('joinAnd');
  return `${parts[0]} ${joiner}${parts[1]}`;
}

// הטקסט על השעון הבא: שורה ראשונה "השעון הבא הוא בשעה X", ושנייה "בעוד X שעות ו-Y דקות"
export function describeNextAlarm(alarms: Alarm[], now: Date): { title: string; subtitle: string | null } {
  let best: Date | null = null;
  for (const a of alarms) {
    if (!a.isEnabled) continue;
    const ring = getNextRing(a, now);
    if (ring && (best === null || ring.getTime() < best.getTime())) best = ring;
  }
  if (!best) return { title: t('noActiveAlarms'), subtitle: null };

  // מעגלים כלפי מעלה, כך שלא מוצג "0 דקות"
  const totalMinutes = Math.max(1, Math.ceil((best.getTime() - now.getTime()) / 60000));
  return {
    title: t('nextAlarmAt').replace('{time}', formatClock(best.getHours(), best.getMinutes())),
    subtitle: t('nextAlarmIn').replace('{parts}', describeDuration(totalMinutes)),
  };
}
