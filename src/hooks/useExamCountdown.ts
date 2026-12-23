import { useEffect, useRef, useState } from 'react';

/**
 * Sınaq sayğacı. Başlanğıc dəyər backend-in verdiyi `remainingSeconds`-dir — cihaz saatından
 * hesablanmır (CHANGELOG_EXAMS §5). Server dəyəri hər dəfə gələndə (`syncedAt` dəyişəndə)
 * həmin anın monotonik vaxtına bağlanır; arada saniyələr `Date.now()` fərqi ilə sayılır ki,
 * JS taymerləri gecikəndə sayğac geri qalmasın. Sıfıra çatanda `onExpire` bir dəfə çağırılır.
 *
 * `syncedAt` — server cavabının alındığı an; tətbiq arxa plandan qayıdanda cəhd yenidən
 * çəkilir və yeni `syncedAt` sayğacı serverə görə düzəldir.
 */
export function useExamCountdown(
  remainingSeconds: number | null,
  syncedAt: number | null,
  onExpire: () => void,
) {
  const [seconds, setSeconds] = useState(remainingSeconds ?? 0);
  const expiredRef = useRef(false);
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  useEffect(() => {
    if (remainingSeconds === null || syncedAt === null) return;

    const deadline = syncedAt + remainingSeconds * 1000;
    const tick = () => {
      const left = Math.max(0, Math.round((deadline - Date.now()) / 1000));
      setSeconds(left);
      if (left <= 0 && !expiredRef.current) {
        expiredRef.current = true;
        onExpireRef.current();
      }
    };

    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [remainingSeconds, syncedAt]);

  return seconds;
}

/** 125 → "02:05", 3725 → "1:02:05" */
export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const pad = (value: number) => String(value).padStart(2, '0');

  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
}
