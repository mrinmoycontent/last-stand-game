export function formatDuration(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/** Deterministic tactical rating score derived from survival duration, kills, and level. */
export function calculateRunScore(elapsedSeconds: number, kills: number, level: number): number {
  return Math.max(0, Math.floor(elapsedSeconds) * 15 + kills * 40 + Math.max(0, level - 1) * 200);
}
