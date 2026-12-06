import type { OperatorId } from '../game/types';

interface OperatorPreviewSvgProps {
  operatorId: OperatorId;
  accentHex?: string;
  chassisTintHex?: string;
  className?: string;
}

/** Original vector chassis silhouette preview matching each operator's Phaser artwork. */
export function OperatorPreviewSvg({
  operatorId,
  accentHex,
  chassisTintHex,
  className = 'h-14 w-14',
}: OperatorPreviewSvgProps) {
  if (operatorId === 'striker') {
    const accent = accentHex ?? '#D98A2B';
    const rim = chassisTintHex ?? '#8C96A6';
    return (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <rect x="8" y="15" width="14" height="7" rx="1.5" fill="#181C24" stroke={accent} strokeWidth="1.5" />
        <rect x="8" y="42" width="14" height="7" rx="1.5" fill="#181C24" stroke={accent} strokeWidth="1.5" />
        <polygon
          points="56,32 34,12 14,18 20,32 14,46 34,52"
          fill="#222833"
          stroke={rim}
          strokeWidth="1.8"
        />
        <path d="M49 27L34 17M49 37L34 47" stroke={accent} strokeWidth="2.2" />
        <rect x="36" y="29" width="22" height="6" rx="1" fill="#2B3340" stroke="#EDE8DC" strokeWidth="1.2" />
        <circle cx="30" cy="32" r="6.5" fill="#0A0C10" stroke={accent} strokeWidth="1.6" />
        <circle cx="30" cy="32" r="2.6" fill="#EDE8DC" />
      </svg>
    );
  }

  if (operatorId === 'engineer') {
    const accent = accentHex ?? '#8B64C7';
    const rim = chassisTintHex ?? '#7B8698';
    return (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        <rect x="17" y="7" width="26" height="8" rx="2" fill="#191D25" stroke={accent} strokeWidth="1.6" />
        <rect x="17" y="49" width="26" height="8" rx="2" fill="#191D25" stroke={accent} strokeWidth="1.6" />
        <rect x="11" y="13" width="38" height="38" rx="6" fill="#222834" stroke={rim} strokeWidth="2" />
        <path d="M17 21h26M17 43h26" stroke={accent} strokeWidth="2" />
        <rect x="36" y="27" width="22" height="10" rx="1" fill="#2D3544" stroke="#8C96A6" strokeWidth="1.4" />
        <rect x="38" y="30.5" width="16" height="3" fill="#AD8AE4" />
        <circle cx="29" cy="32" r="7.5" fill="#0A0C10" stroke="#AD8AE4" strokeWidth="1.6" />
        <circle cx="29" cy="32" r="3" fill="#EDE8DC" />
      </svg>
    );
  }

  const accent = accentHex ?? '#4D9A9B';
  const rim = chassisTintHex ?? '#6B7687';
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <polygon
        points="30,8 46,15 52,32 46,49 30,56 14,49 8,32 14,15"
        fill="#1E242E"
        stroke={rim}
        strokeWidth="1.8"
      />
      <polygon
        points="30,15 41,20 45,32 41,44 30,49 19,44 15,32 19,20"
        fill="#151920"
        stroke={accent}
        strokeWidth="1.6"
      />
      <rect x="35" y="25" width="22" height="4.5" fill="#2B3340" stroke="#8C96A6" strokeWidth="1.1" />
      <rect x="35" y="34.5" width="22" height="4.5" fill="#2B3340" stroke="#8C96A6" strokeWidth="1.1" />
      <rect x="35" y="30.8" width="19" height="2.4" fill="#72B9B8" />
      <circle cx="30" cy="32" r="7" fill="#0A0C10" stroke={accent} strokeWidth="1.5" />
      <circle cx="30" cy="32" r="2.8" fill="#EDE8DC" />
    </svg>
  );
}
