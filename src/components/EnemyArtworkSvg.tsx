import type { BestiaryId } from '../game/types';

interface EnemyArtworkSvgProps {
  id: BestiaryId;
  locked?: boolean;
  className?: string;
}

/** Original vector enemy artwork for Threat Intelligence dossier & manual entries. */
export function EnemyArtworkSvg({
  id,
  locked = false,
  className = 'h-20 w-20',
}: EnemyArtworkSvgProps) {
  if (locked) {
    return (
      <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
        <rect x="6" y="6" width="84" height="84" rx="10" fill="#0A0C10" stroke="#242A35" strokeWidth="1.5" />
        <g opacity="0.34" fill="#171C24" stroke="#363E4D" strokeWidth="1.5">
          {id === 'stalker' && (
            <polygon points="70,48 50,24 22,30 16,48 22,66 50,72" />
          )}
          {id === 'rusher' && (
            <polygon points="78,48 48,20 18,32 32,48 18,64 48,76" />
          )}
          {id === 'brute' && (
            <rect x="20" y="20" width="56" height="56" rx="10" />
          )}
          {id === 'elite' && (
            <>
              <circle cx="48" cy="48" r="30" fill="none" strokeDasharray="6 4" />
              <polygon points="70,48 48,24 26,30 20,48 26,66 48,72" />
            </>
          )}
          {id === 'warden' && (
            <polygon points="48,14 72,24 82,48 72,72 48,82 24,72 14,48 24,24" />
          )}
        </g>
        <text
          x="48"
          y="53"
          textAnchor="middle"
          fill="#6B7687"
          fontFamily="monospace"
          fontSize="16"
          fontWeight="bold"
        >
          ?
        </text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`glow-${id}`} cx="50%" cy="50%" r="50%">
          <stop
            offset="0%"
            stopColor={
              id === 'elite'
                ? '#8B64C7'
                : id === 'warden' || id === 'brute'
                  ? '#C24B45'
                  : '#D98A2B'
            }
            stopOpacity="0.28"
          />
          <stop offset="100%" stopColor="#0A0C10" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect x="4" y="4" width="88" height="88" rx="10" fill="#0B0E13" stroke="#28303E" strokeWidth="1.2" />
      <circle cx="48" cy="48" r="38" fill={`url(#glow-${id})`} />

      {id === 'stalker' && (
        <g>
          <polygon points="52,24 76,34 65,42 52,35" fill="#252B36" stroke="#C24B45" strokeWidth="1.6" />
          <polygon points="52,72 76,62 65,54 52,61" fill="#252B36" stroke="#C24B45" strokeWidth="1.6" />
          <polygon points="62,48 48,24 22,31 17,48 22,65 48,72" fill="#232934" stroke="#737D8F" strokeWidth="1.8" />
          <rect x="26" y="41" width="16" height="14" rx="3" fill="#171C24" stroke="#4D5564" strokeWidth="1.2" />
          <rect x="47" y="40" width="6" height="16" rx="1.5" fill="#D98A2B" />
          <circle cx="34" cy="48" r="3" fill="#EDE8DC" opacity="0.7" />
        </g>
      )}

      {id === 'rusher' && (
        <g>
          <polygon
            points="78,48 50,20 20,28 34,42 18,48 34,54 20,68 50,76"
            fill="#202630"
            stroke="#D96B52"
            strokeWidth="1.8"
          />
          <line x1="28" y1="33" x2="58" y2="44" stroke="#E5AA56" strokeWidth="1.4" opacity="0.8" />
          <line x1="28" y1="63" x2="58" y2="52" stroke="#E5AA56" strokeWidth="1.4" opacity="0.8" />
          <circle cx="51" cy="48" r="6" fill="#F0BE74" />
          <circle cx="51" cy="48" r="2.6" fill="#0D0F13" />
        </g>
      )}

      {id === 'brute' && (
        <g>
          <rect x="18" y="18" width="46" height="60" rx="6" fill="#181D26" stroke="#5B6578" strokeWidth="1.8" />
          <rect x="23" y="25" width="38" height="46" rx="4" fill="#242B36" stroke="#7B8698" strokeWidth="1.4" />
          <polygon points="56,18 78,30 78,66 56,78" fill="#2B323E" stroke="#C24B45" strokeWidth="1.8" />
          <circle cx="43" cy="48" r="11" fill="#14181F" stroke="#D98A2B" strokeWidth="2" />
          <circle cx="43" cy="48" r="6" fill="#D98A2B" />
          <circle cx="43" cy="48" r="2.5" fill="#F4EFE4" />
        </g>
      )}

      {id === 'elite' && (
        <g>
          <circle cx="48" cy="48" r="34" fill="none" stroke="#D98A2B" strokeWidth="1.6" strokeDasharray="8 4" />
          <circle cx="48" cy="48" r="29" fill="none" stroke="#8B64C7" strokeWidth="1.4" />
          <polygon points="68,48 52,25 25,31 20,48 25,65 52,71" fill="#262033" stroke="#AD8AE4" strokeWidth="1.8" />
          <circle cx="44" cy="48" r="8" fill="#8B64C7" stroke="#EDE8DC" strokeWidth="1.2" />
          <circle cx="44" cy="48" r="3.5" fill="#E5AA56" />
        </g>
      )}

      {id === 'warden' && (
        <g>
          {/* Side treads / emitter pylons */}
          <rect x="20" y="13" width="48" height="12" rx="3" fill="#13171F" stroke="#6B7687" strokeWidth="1.4" />
          <rect x="20" y="71" width="48" height="12" rx="3" fill="#13171F" stroke="#6B7687" strokeWidth="1.4" />
          <rect x="40" y="16" width="22" height="5" rx="1" fill="#D98A2B" />
          <rect x="40" y="75" width="22" height="5" rx="1" fill="#D98A2B" />
          {/* Main octagonal bastion */}
          <polygon
            points="48,18 68,26 76,48 68,70 48,78 28,70 20,48 28,26"
            fill="#1D222C"
            stroke="#C24B45"
            strokeWidth="2.2"
          />
          {/* Forward rams */}
          <polygon points="62,33 84,41 80,46 62,43" fill="#2B3340" stroke="#EDE8DC" strokeWidth="1.2" />
          <polygon points="62,63 84,55 80,50 62,53" fill="#2B3340" stroke="#EDE8DC" strokeWidth="1.2" />
          {/* Reactor Core */}
          <circle cx="46" cy="48" r="14" fill="#13171F" stroke="#6B7687" strokeWidth="1.4" />
          <circle cx="46" cy="48" r="9" fill="#C24B45" />
          <circle cx="46" cy="48" r="5" fill="#D98A2B" />
          <circle cx="46" cy="48" r="2.2" fill="#F4EFE4" />
        </g>
      )}
    </svg>
  );
}
