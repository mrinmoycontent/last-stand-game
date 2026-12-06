import type { UpgradeAccent, UpgradeId } from '../game/types';

export const UPGRADE_ACCENT_STYLES: Record<
  UpgradeAccent,
  {
    borderHover: string;
    topBar: string;
    iconBox: string;
    badge: string;
    statText: string;
    keyBg: string;
    pipFilled: string;
    glow: string;
  }
> = {
  cyan: {
    borderHover:
      'hover:border-[#4D9A9B]/75 hover:shadow-[0_14px_34px_-10px_rgba(77,154,155,0.28)] focus-visible:outline-[#72B9B8]',
    topBar: 'from-[#4D9A9B]/85 via-[#EDE8DC]/60 to-[#4D9A9B]/15',
    iconBox: 'border-[#4D9A9B]/40 bg-[#4D9A9B]/10 text-[#72B9B8]',
    badge: 'border-[#4D9A9B]/30 bg-[#4D9A9B]/10 text-[#72B9B8]',
    statText: 'text-[#72B9B8]',
    keyBg: 'border-[#4D9A9B]/35 bg-[#4D9A9B]/10 text-[#EDE8DC]',
    pipFilled: 'bg-[#72B9B8]',
    glow: 'group-hover:opacity-100 bg-radial from-[#4D9A9B]/12 via-transparent to-transparent',
  },
  violet: {
    borderHover:
      'hover:border-[#8B64C7]/75 hover:shadow-[0_14px_34px_-10px_rgba(139,100,199,0.28)] focus-visible:outline-[#AD8AE4]',
    topBar: 'from-[#8B64C7]/85 via-[#E9DDF8]/55 to-[#8B64C7]/15',
    iconBox: 'border-[#8B64C7]/40 bg-[#8B64C7]/12 text-[#AD8AE4]',
    badge: 'border-[#8B64C7]/30 bg-[#8B64C7]/10 text-[#AD8AE4]',
    statText: 'text-[#AD8AE4]',
    keyBg: 'border-[#8B64C7]/35 bg-[#8B64C7]/10 text-[#EDE8DC]',
    pipFilled: 'bg-[#AD8AE4]',
    glow: 'group-hover:opacity-100 bg-radial from-[#8B64C7]/14 via-transparent to-transparent',
  },
  red: {
    borderHover:
      'hover:border-[#D98A2B]/75 hover:shadow-[0_14px_34px_-10px_rgba(217,138,43,0.25)] focus-visible:outline-[#E5AA56]',
    topBar: 'from-[#D98A2B]/85 via-[#EDE8DC]/55 to-[#C24B45]/20',
    iconBox: 'border-[#D98A2B]/40 bg-[#D98A2B]/12 text-[#E5AA56]',
    badge: 'border-[#D98A2B]/30 bg-[#D98A2B]/10 text-[#E5AA56]',
    statText: 'text-[#E5AA56]',
    keyBg: 'border-[#D98A2B]/35 bg-[#D98A2B]/10 text-[#EDE8DC]',
    pipFilled: 'bg-[#E5AA56]',
    glow: 'group-hover:opacity-100 bg-radial from-[#D98A2B]/12 via-transparent to-transparent',
  },
};

interface UpgradeIconProps {
  id: UpgradeId;
  className?: string;
}

/**
 * Renders original mechanical equipment SVG schematics independently designed
 * for each Last Stand upgrade module.
 */
export function UpgradeIcon({ id, className = 'h-6 w-6' }: UpgradeIconProps) {
  switch (id) {
    case 'rapid_fire':
      // Rotary feed drum & triple cycle chevrons
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="10" cy="12" r="6.5" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="10" cy="12" r="2" fill="currentColor" />
          <circle cx="10" cy="7.5" r="1" fill="currentColor" />
          <circle cx="14" cy="14" r="1" fill="currentColor" />
          <circle cx="6" cy="14" r="1" fill="currentColor" />
          <path d="M18 7l3 5-3 5" stroke="#EDE8DC" strokeWidth="1.6" strokeLinecap="square" />
        </svg>
      );

    case 'high_caliber':
      // Heavy tungsten penetrator shell inside caliper brackets
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 3l3.5 5v10h-7V8L12 3z" stroke="currentColor" strokeWidth="1.6" />
          <path d="M8.5 14h7" stroke="#EDE8DC" strokeWidth="1.4" />
          <path d="M4 6v12M20 6v12" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1.4" />
          <rect x="9.5" y="19.5" width="5" height="2" fill="currentColor" />
        </svg>
      );

    case 'split_shot':
      // Tri-barrel ordnance manifold
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="9" y="15" width="6" height="5.5" stroke="currentColor" strokeWidth="1.6" />
          <path d="M12 15V4M10 15L5.5 6.5M14 15l4.5-8.5" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="12" cy="4" r="1.3" fill="#EDE8DC" />
          <circle cx="5.5" cy="6.5" r="1.3" fill="#EDE8DC" />
          <circle cx="18.5" cy="6.5" r="1.3" fill="#EDE8DC" />
        </svg>
      );

    case 'piercing_rounds':
      // Sabot penetrator dart piercing an armour plate
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M13 3v7M13 14v7" stroke="currentColor" strokeOpacity="0.55" strokeWidth="2.4" />
          <path d="M3 12h16" stroke="#EDE8DC" strokeWidth="1.6" />
          <path d="M16 9l5 3-5 3" stroke="currentColor" strokeWidth="1.6" />
          <path d="M5 9l2.5 3L5 15" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      );

    case 'kinetic_velocity':
      // Electromagnetic rail accelerator coils & velocity vector
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M4 8h12M4 16h12" stroke="currentColor" strokeWidth="1.6" />
          <path d="M7 6v12M11 6v12" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.4" />
          <path d="M15 12h6M18 9l3 3-3 3" stroke="#EDE8DC" strokeWidth="1.7" />
        </svg>
      );

    case 'thruster_boost':
      // Vectoring turbine nozzle with twin exhaust stabilizer fins
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M8 5h8l2 7H6l2-7z" stroke="currentColor" strokeWidth="1.6" />
          <path d="M6 12l-2 5h4M18 12l2 5h-4" stroke="currentColor" strokeWidth="1.5" />
          <path d="M10 15v5M14 15v4M12 15v6" stroke="#EDE8DC" strokeWidth="1.5" />
        </svg>
      );

    case 'magnetic_field':
      // Induction solenoid coil with flux arcs
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M7 5v8a5 5 0 0 0 10 0V5"
            stroke="currentColor"
            strokeWidth="2"
          />
          <path d="M5.5 5h3M15.5 5h3" stroke="#EDE8DC" strokeWidth="1.8" />
          <path d="M4 17.5a9.5 9.5 0 0 0 16 0" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1.3" strokeDasharray="2 2" />
        </svg>
      );

    case 'hull_plating':
      // Riveted chamfered composite armour bulkhead
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M5 4h14l1 7-8 9-8-9 1-7z"
            stroke="currentColor"
            strokeWidth="1.7"
          />
          <path d="M8.5 8.5h7" stroke="#EDE8DC" strokeWidth="1.4" />
          <circle cx="8" cy="6.5" r="0.9" fill="currentColor" />
          <circle cx="16" cy="6.5" r="0.9" fill="currentColor" />
          <path d="M12 11v5" stroke="currentColor" strokeOpacity="0.65" strokeWidth="1.5" />
        </svg>
      );

    case 'nano_repair':
      // Automated weld & coolant cross-circuit
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="4" y="4" width="16" height="16" rx="2" stroke="currentColor" strokeWidth="1.6" />
          <path d="M12 7.5v9M7.5 12h9" stroke="#EDE8DC" strokeWidth="2" />
          <circle cx="7" cy="7" r="0.9" fill="currentColor" />
          <circle cx="17" cy="17" r="0.9" fill="currentColor" />
        </svg>
      );
  }
}
