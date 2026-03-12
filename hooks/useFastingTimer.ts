import { useState, useEffect } from 'react';

interface FastingConfig {
  eating_window_start: string | null;
  eating_window_end: string | null;
}

function parseTimeToMinutes(time: string | null): number {
  if (!time) return 0;
  const parts = time.split(':').map(Number);
  return (parts[0] ?? 0) * 60 + (parts[1] ?? 0);
}

export function useFastingTimer(config: FastingConfig | null | undefined) {
  const [timeRemaining, setTimeRemaining] = useState('00:00:00');
  const [status, setStatus] = useState<'fasting' | 'eating'>('fasting');
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!config?.eating_window_start || !config?.eating_window_end) return;

    const eatingStart = parseTimeToMinutes(config.eating_window_start);
    const eatingEnd = parseTimeToMinutes(config.eating_window_end);

    const tick = () => {
      const now = new Date();
      const currentMinutes = now.getHours() * 60 + now.getMinutes();
      const currentSeconds = now.getSeconds();
      const totalCurrentSeconds = currentMinutes * 60 + currentSeconds;

      const isEating = currentMinutes >= eatingStart && currentMinutes < eatingEnd;
      setStatus(isEating ? 'eating' : 'fasting');

      let targetMinutes: number;
      let windowDuration: number;
      let elapsed: number;

      if (isEating) {
        targetMinutes = eatingEnd;
        windowDuration = eatingEnd - eatingStart;
        elapsed = currentMinutes - eatingStart;
      } else {
        if (currentMinutes >= eatingEnd) {
          targetMinutes = eatingStart + 24 * 60;
          windowDuration = 24 * 60 - eatingEnd + eatingStart;
          elapsed = currentMinutes - eatingEnd;
        } else {
          targetMinutes = eatingStart;
          windowDuration = 24 * 60 - eatingEnd + eatingStart;
          elapsed = 24 * 60 - eatingEnd + currentMinutes;
        }
      }

      let diffMinutes = targetMinutes - currentMinutes;
      if (diffMinutes < 0) diffMinutes += 24 * 60;

      const totalDiffSeconds = diffMinutes * 60 - currentSeconds;
      const hours = Math.floor(totalDiffSeconds / 3600);
      const mins = Math.floor((totalDiffSeconds % 3600) / 60);
      const secs = totalDiffSeconds % 60;

      setTimeRemaining(
        `${String(hours).padStart(2, '0')}:${String(Math.max(0, mins)).padStart(2, '0')}:${String(Math.max(0, secs)).padStart(2, '0')}`
      );

      if (windowDuration > 0) {
        setProgress(Math.min(1, elapsed / windowDuration));
      }
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [config?.eating_window_start, config?.eating_window_end]);

  return { timeRemaining, status, progress };
}

export function formatTimeLabel(time: string | null): string {
  if (!time) return '--:--';
  const parts = time.split(':').map(Number);
  const hours = parts[0] ?? 0;
  const minutes = parts[1] ?? 0;
  const period = hours >= 12 ? 'PM' : 'AM';
  const displayHours = hours % 12 || 12;
  return `${displayHours}:${String(minutes).padStart(2, '0')} ${period}`;
}
