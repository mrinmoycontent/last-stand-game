import type { RunRankBreakdown, RunRankGrade } from '../types';
import { formatDuration } from './format';

/**
 * Evaluates a completed run into a deterministic performance grade (D through S)
 * based on combat score, wave reached, enemies defeated, and survival duration.
 */
export function evaluateRunRank(params: {
  score: number;
  wave: number;
  kills: number;
  elapsedSeconds: number;
  elitesDefeated: number;
}): RunRankBreakdown {
  const { score, wave, kills, elapsedSeconds, elitesDefeated } = params;

  const scorePoints = Math.min(35, (score / 10000) * 35);
  const wavePoints = Math.min(25, ((wave - 1) / 8) * 25);
  const killPoints = Math.min(20, (kills / 120) * 20);
  const timePoints = Math.min(20, (elapsedSeconds / 240) * 20);
  const total = scorePoints + wavePoints + killPoints + timePoints;

  let grade: RunRankGrade = 'D';
  let title = 'Initial Contact';

  if (total >= 82 || (score >= 9000 && wave >= 6)) {
    grade = 'S';
    title = 'Apex Reactor Guardian';
  } else if (total >= 62 || (score >= 4500 && wave >= 4)) {
    grade = 'A';
    title = 'Veteran Perimeter Ace';
  } else if (total >= 40 || wave >= 3 || kills >= 45) {
    grade = 'B';
    title = 'Effective Defence';
  } else if (total >= 20 || kills >= 15 || elapsedSeconds >= 30) {
    grade = 'C';
    title = 'Field Operational';
  }

  const reasons: string[] = [
    `Combat score ${score.toLocaleString()} across Wave ${String(wave).padStart(2, '0')}`,
    `Survived ${formatDuration(elapsedSeconds)} with ${kills} hostiles neutralized${
      elitesDefeated > 0 ? ` (${elitesDefeated} Elite${elitesDefeated > 1 ? 's' : ''})` : ''
    }`,
  ];

  if (grade === 'S') {
    reasons.push('Sustained multi-wave dominance and elite containment');
  } else if (grade === 'A') {
    reasons.push('Strong wave endurance; push toward Wave 6+ & 9,000 score for Rank S');
  } else if (grade === 'B') {
    reasons.push('Solid combat output; extend survival past 02:30 for Rank A');
  } else if (grade === 'C') {
    reasons.push('Core fundamentals met; reach Wave 03 or 45 kills for Rank B');
  } else {
    reasons.push('Brief engagement; survive 30s or defeat 15 hostiles for Rank C');
  }

  return { grade, title, reasons };
}
