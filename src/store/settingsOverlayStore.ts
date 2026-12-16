import { useSyncExternalStore } from 'react';

// האם מסך ההגדרות פתוח. המסך הוא שכבה שמחליקה מעל כל האפליקציה (ראו components/settings/SettingsOverlay.tsx),
// ולא מסך בניווט, כדי שכל המסך (כותרת ותוכן) יזוז ויסגר כמקשה אחת
let open = false;
const listeners = new Set<() => void>();

function setOpen(value: boolean) {
  if (open === value) return;
  open = value;
  listeners.forEach(l => l());
}

export function openSettings() { setOpen(true); }
export function closeSettings() { setOpen(false); }

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function useSettingsOverlayOpen(): boolean {
  return useSyncExternalStore(subscribe, () => open, () => open);
}
